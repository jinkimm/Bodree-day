-- 보드리데이 데이터베이스 설정
-- Supabase > SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run 을 한 번 누르면 돼요.
-- 표는 밖에서 직접 읽거나 쓸 수 없고, 아래 bd_ 함수로만 드나들어요.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.bd_parties (
  id uuid primary key default gen_random_uuid(),
  edit_token text not null unique,
  pin_hash text,
  pin_fails int not null default 0,
  pin_locked_until timestamptz,
  name text not null,
  theme text not null default 'yellow',
  birth date,
  items jsonb not null default '[]'::jsonb,
  photos jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bd_events (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.bd_parties(id) on delete cascade,
  code text not null unique,
  pos int not null default 0,
  name text not null default '',
  date text not null default '',
  time text not null default '',
  place text not null default ''
);
create index if not exists bd_events_party on public.bd_events(party_id);

create table if not exists public.bd_votes (
  event_id uuid not null references public.bd_events(id) on delete cascade,
  voter_id text not null,
  voter_name text not null,
  item_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (event_id, voter_id)
);

alter table public.bd_parties add column if not exists quiz jsonb not null default '[]'::jsonb;

create table if not exists public.bd_quiz_scores (
  event_id uuid not null references public.bd_events(id) on delete cascade,
  voter_id text not null,
  voter_name text not null,
  score int not null,
  total int not null,
  created_at timestamptz not null default now(),
  primary key (event_id, voter_id)
);

create table if not exists public.bd_messages (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.bd_parties(id) on delete cascade,
  event_id uuid references public.bd_events(id) on delete set null,
  voter_id text not null,
  sender text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists bd_messages_party on public.bd_messages(party_id);

alter table public.bd_quiz_scores enable row level security;
alter table public.bd_messages enable row level security;
revoke all on public.bd_quiz_scores, public.bd_messages from anon, authenticated;
alter table public.bd_parties enable row level security;
alter table public.bd_events enable row level security;
alter table public.bd_votes enable row level security;
revoke all on public.bd_parties, public.bd_events, public.bd_votes from anon, authenticated;

-- 들어온 내용이 너무 크거나 이상하면 걸러요
create or replace function public.bd_check(p jsonb) returns boolean
language plpgsql immutable set search_path = public, extensions as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' then return false; end if;
  if octet_length(p::text) > 2500000 then return false; end if;
  if char_length(coalesce(p->>'name','')) not between 1 and 20 then return false; end if;
  if coalesce(p->>'theme','') not in ('blue','pink','yellow','green','dots') then return false; end if;
  if coalesce(p->>'birth','') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') not between 1 and 12 then return false; end if;
  if jsonb_typeof(p->'events') <> 'array' or jsonb_array_length(p->'events') not between 1 and 3 then return false; end if;
  if p ? 'photos' and jsonb_typeof(p->'photos') <> 'object' then return false; end if;
  if p ? 'quiz' and (jsonb_typeof(p->'quiz') <> 'array' or jsonb_array_length(p->'quiz') > 10) then return false; end if;
  return true;
end $$;

create or replace function public.bd_events_json(p_party uuid) returns jsonb
language sql stable set search_path = public, extensions as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'date', date, 'time', time, 'place', place) order by pos), '[]'::jsonb)
  from public.bd_events where party_id = p_party
$$;

-- 모임 목록 맞추기: code 가 같은 모임은 그대로 두고(투표 유지), 새 모임은 만들고, 빠진 모임은 지워요
create or replace function public.bd_sync_events(p_party uuid, p_events jsonb) returns void
language plpgsql set search_path = public, extensions as $$
declare e jsonb; i int := 0; v_code text; keep text[] := '{}';
begin
  for e in select * from jsonb_array_elements(p_events) loop
    v_code := null;
    if coalesce(e->>'code','') <> '' then
      select code into v_code from public.bd_events where party_id = p_party and code = e->>'code';
    end if;
    if v_code is null then
      v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
      insert into public.bd_events(party_id, code, pos, name, date, time, place)
      values (p_party, v_code, i, left(coalesce(e->>'name',''), 20), left(coalesce(e->>'date',''), 10), left(coalesce(e->>'time',''), 5), left(coalesce(e->>'place',''), 60));
    else
      update public.bd_events set pos = i, name = left(coalesce(e->>'name',''), 20), date = left(coalesce(e->>'date',''), 10), time = left(coalesce(e->>'time',''), 5), place = left(coalesce(e->>'place',''), 60)
      where party_id = p_party and code = v_code;
    end if;
    keep := keep || v_code;
    i := i + 1;
  end loop;
  delete from public.bd_events where party_id = p_party and not (code = any(keep));
end $$;

-- 수정 링크 + 비밀번호 확인. 5번 틀리면 10분 잠겨요. 결과: 돌잔치 id 또는 오류 이름
create or replace function public.bd_auth(p_token text, p_pin text, out party_id uuid, out err text)
language plpgsql set search_path = public, extensions as $$
declare r public.bd_parties%rowtype;
begin
  select * into r from public.bd_parties where edit_token = p_token for update;
  if not found then err := 'notfound'; return; end if;
  if r.pin_hash is null then party_id := r.id; return; end if;
  if r.pin_locked_until is not null and r.pin_locked_until > now() then err := 'locked'; return; end if;
  if r.pin_hash = crypt(coalesce(p_pin,''), r.pin_hash) then
    update public.bd_parties set pin_fails = 0, pin_locked_until = null where id = r.id;
    party_id := r.id; return;
  end if;
  if r.pin_fails + 1 >= 5 then
    update public.bd_parties set pin_fails = 0, pin_locked_until = now() + interval '10 minutes' where id = r.id;
    err := 'locked';
  else
    update public.bd_parties set pin_fails = r.pin_fails + 1 where id = r.id;
    err := 'pin';
  end if;
end $$;

create or replace function public.bd_create(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid; v_token text;
begin
  if not public.bd_check(p) then return jsonb_build_object('error', 'invalid'); end if;
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.bd_parties(edit_token, name, theme, birth, items, photos, quiz)
  values (v_token, p->>'name', p->>'theme', (p->>'birth')::date, p->'items', coalesce(p->'photos', '{}'::jsonb), coalesce(p->'quiz', '[]'::jsonb))
  returning id into v_id;
  perform public.bd_sync_events(v_id, p->'events');
  return jsonb_build_object('edit_token', v_token, 'events', public.bd_events_json(v_id));
end $$;

create or replace function public.bd_status(p_token text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(
    (select jsonb_build_object('exists', true, 'has_pin', pin_hash is not null, 'name', name) from public.bd_parties where edit_token = p_token),
    jsonb_build_object('exists', false))
$$;

create or replace function public.bd_set_pin(p_token text, p_old_pin text, p_new_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a record;
begin
  select * into a from public.bd_auth(p_token, p_old_pin);
  if a.err is not null then return jsonb_build_object('error', a.err); end if;
  if coalesce(p_new_pin,'') !~ '^[0-9]{4}$' then return jsonb_build_object('error', 'badpin'); end if;
  update public.bd_parties set pin_hash = crypt(p_new_pin, gen_salt('bf')), updated_at = now() where id = a.party_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.bd_load(p_token text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a record; r public.bd_parties%rowtype;
begin
  select * into a from public.bd_auth(p_token, p_pin);
  if a.err is not null then return jsonb_build_object('error', a.err); end if;
  select * into r from public.bd_parties where id = a.party_id;
  return jsonb_build_object('party', jsonb_build_object(
    'name', r.name, 'theme', r.theme, 'birth', to_char(r.birth, 'YYYY-MM-DD'),
    'items', r.items, 'photos', r.photos, 'quiz', r.quiz, 'events', public.bd_events_json(r.id)));
end $$;

create or replace function public.bd_update(p_token text, p_pin text, p jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a record;
begin
  select * into a from public.bd_auth(p_token, p_pin);
  if a.err is not null then return jsonb_build_object('error', a.err); end if;
  if not public.bd_check(p) then return jsonb_build_object('error', 'invalid'); end if;
  update public.bd_parties set name = p->>'name', theme = p->>'theme', birth = (p->>'birth')::date,
    items = p->'items', photos = coalesce(p->'photos', '{}'::jsonb), quiz = coalesce(p->'quiz', '[]'::jsonb), updated_at = now()
  where id = a.party_id;
  perform public.bd_sync_events(a.party_id, p->'events');
  return jsonb_build_object('events', public.bd_events_json(a.party_id));
end $$;

-- 손님 화면에 필요한 것만 내보내요 (수정 링크와 비밀번호는 빼요)
create or replace function public.bd_guest(p_code text) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select coalesce((
    select jsonb_build_object(
      'name', pt.name, 'theme', pt.theme, 'birth', to_char(pt.birth, 'YYYY-MM-DD'),
      'items', coalesce((select jsonb_agg(i) from jsonb_array_elements(pt.items) i where coalesce((i->>'on')::boolean, false)), '[]'::jsonb),
      'photos', jsonb_build_object('face', pt.photos->'face', 'p1', pt.photos->'p1', 'p2', pt.photos->'p2', 'p3', pt.photos->'p3'),
      'quiz', pt.quiz,
      'event', jsonb_build_object('code', e.code, 'name', e.name, 'date', e.date, 'time', e.time, 'place', e.place))
    from public.bd_events e join public.bd_parties pt on pt.id = e.party_id
    where e.code = p_code),
    jsonb_build_object('error', 'notfound'))
$$;

create or replace function public.bd_vote(p_code text, p_voter_id text, p_voter_name text, p_item_id text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_event uuid; v_items jsonb;
begin
  select e.id, pt.items into v_event, v_items
  from public.bd_events e join public.bd_parties pt on pt.id = e.party_id where e.code = p_code;
  if v_event is null then return jsonb_build_object('error', 'notfound'); end if;
  if char_length(coalesce(p_voter_id,'')) not between 8 and 64 or char_length(btrim(coalesce(p_voter_name,''))) not between 1 and 20 then
    return jsonb_build_object('error', 'invalid');
  end if;
  if not exists (select 1 from jsonb_array_elements(v_items) i where i->>'id' = p_item_id and coalesce((i->>'on')::boolean, false)) then
    return jsonb_build_object('error', 'baditem');
  end if;
  if (select count(*) from public.bd_votes where event_id = v_event) >= 500
     and not exists (select 1 from public.bd_votes where event_id = v_event and voter_id = p_voter_id) then
    return jsonb_build_object('error', 'invalid');
  end if;
  insert into public.bd_votes(event_id, voter_id, voter_name, item_id)
  values (v_event, p_voter_id, btrim(p_voter_name), p_item_id)
  on conflict (event_id, voter_id) do update set voter_name = excluded.voter_name, item_id = excluded.item_id, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;


-- 퀴즈 점수 올리기: 채점은 여기서 해요. 한 사람이 한 번만 올릴 수 있어요
create or replace function public.bd_quiz_submit(p_code text, p_voter_id text, p_voter_name text, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_event uuid; v_quiz jsonb; v_score int := 0; v_total int; i int; r record;
begin
  select e.id, pt.quiz into v_event, v_quiz
  from public.bd_events e join public.bd_parties pt on pt.id = e.party_id where e.code = p_code;
  if v_event is null then return jsonb_build_object('error', 'notfound'); end if;
  v_total := jsonb_array_length(v_quiz);
  if v_total = 0 or jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> v_total
     or char_length(coalesce(p_voter_id,'')) not between 8 and 64 or char_length(btrim(coalesce(p_voter_name,''))) not between 1 and 20 then
    return jsonb_build_object('error', 'invalid');
  end if;
  select score, total into r from public.bd_quiz_scores where event_id = v_event and voter_id = p_voter_id;
  if found then return jsonb_build_object('ok', true, 'score', r.score, 'total', r.total, 'already', true); end if;
  if (select count(*) from public.bd_quiz_scores where event_id = v_event) >= 500 then return jsonb_build_object('error', 'invalid'); end if;
  for i in 0 .. v_total - 1 loop
    if (p_answers->>i) is not null and (p_answers->>i) = (v_quiz->i->>'answer') then v_score := v_score + 1; end if;
  end loop;
  insert into public.bd_quiz_scores(event_id, voter_id, voter_name, score, total) values (v_event, p_voter_id, btrim(p_voter_name), v_score, v_total);
  return jsonb_build_object('ok', true, 'score', v_score, 'total', v_total);
end $$;

-- 축하 메세지 남기기: 한 사람이 5개까지, 돌잔치 하나에 500개까지
create or replace function public.bd_message(p_code text, p_voter_id text, p_sender text, p_body text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_event uuid; v_party uuid;
begin
  select e.id, e.party_id into v_event, v_party from public.bd_events e where e.code = p_code;
  if v_event is null then return jsonb_build_object('error', 'notfound'); end if;
  if char_length(coalesce(p_voter_id,'')) not between 8 and 64 or char_length(btrim(coalesce(p_sender,''))) not between 1 and 20
     or char_length(btrim(coalesce(p_body,''))) not between 1 and 300 then
    return jsonb_build_object('error', 'invalid');
  end if;
  if (select count(*) from public.bd_messages where party_id = v_party and voter_id = p_voter_id) >= 5
     or (select count(*) from public.bd_messages where party_id = v_party) >= 500 then
    return jsonb_build_object('error', 'toomany');
  end if;
  insert into public.bd_messages(party_id, event_id, voter_id, sender, body) values (v_party, v_event, p_voter_id, btrim(p_sender), btrim(p_body));
  return jsonb_build_object('ok', true);
end $$;

-- 엄마만 보는 결과: 모임별 투표와 퀴즈 순위, 축하 메세지
create or replace function public.bd_results(p_token text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a record;
begin
  select * into a from public.bd_auth(p_token, p_pin);
  if a.err is not null then return jsonb_build_object('error', a.err); end if;
  return jsonb_build_object(
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'code', e.code, 'name', e.name,
        'votes', coalesce((select jsonb_agg(jsonb_build_object('name', v.voter_name, 'item', v.item_id) order by v.updated_at) from public.bd_votes v where v.event_id = e.id), '[]'::jsonb),
        'scores', coalesce((select jsonb_agg(jsonb_build_object('name', q.voter_name, 'score', q.score, 'total', q.total) order by q.score desc, q.created_at) from public.bd_quiz_scores q where q.event_id = e.id), '[]'::jsonb)
      ) order by e.pos) from public.bd_events e where e.party_id = a.party_id), '[]'::jsonb),
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object('sender', m.sender, 'body', m.body, 'event', coalesce(e.name, ''), 'at', to_char(m.created_at at time zone 'Asia/Seoul', 'MM.DD HH24:MI')) order by m.created_at)
      from public.bd_messages m left join public.bd_events e on e.id = m.event_id where m.party_id = a.party_id), '[]'::jsonb));
end $$;

-- 밖에서는 아래 열 함수만 부를 수 있어요
revoke all on function public.bd_check(jsonb), public.bd_events_json(uuid), public.bd_sync_events(uuid, jsonb), public.bd_auth(text, text) from public, anon, authenticated;
revoke all on function public.bd_create(jsonb), public.bd_status(text), public.bd_set_pin(text, text, text), public.bd_load(text, text), public.bd_update(text, text, jsonb), public.bd_guest(text), public.bd_vote(text, text, text, text), public.bd_quiz_submit(text, text, text, jsonb), public.bd_message(text, text, text, text), public.bd_results(text, text) from public;
grant execute on function public.bd_create(jsonb), public.bd_status(text), public.bd_set_pin(text, text, text), public.bd_load(text, text), public.bd_update(text, text, jsonb), public.bd_guest(text), public.bd_vote(text, text, text, text), public.bd_quiz_submit(text, text, text, jsonb), public.bd_message(text, text, text, text), public.bd_results(text, text) to anon, authenticated;
