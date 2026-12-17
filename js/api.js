// 서버와 주고받는 곳. config.js가 비어 있으면 이 기기 안에만 저장하는 미리보기 모드로 돌아가요.
(function () {
  const cfg = window.BD_CONFIG || {};
  const live = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const client = live ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;

  async function rpc(name, args) {
    const { data, error } = await client.rpc(name, args);
    if (error) return { error: 'network', detail: error.message };
    return data || { error: 'network' };
  }

  // ---------- 미리보기 모드 (localStorage) ----------
  const KEY = 'bd_preview_db';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { parties: [] }; } catch (e) { return { parties: [] }; } };
  const write = (db) => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { return false; } };
  const rid = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (b) => (b % 36).toString(36)).join(''); };
  const pub = (e) => ({ code: e.code, name: e.name, date: e.date, time: e.time, place: e.place });
  function auth(db, token, pin) {
    const p = db.parties.find((x) => x.editToken === token);
    if (!p) return { error: 'notfound' };
    if (p.pin && p.pin !== pin) return { error: 'pin' };
    return { p: p };
  }
  function mergeEvents(p, events) {
    const old = p.events || [];
    p.events = (events || []).slice(0, 3).map((e) => {
      const keep = e.code && old.find((o) => o.code === e.code);
      return { code: keep ? keep.code : rid(10), name: e.name || '', date: e.date || '', time: e.time || '', place: e.place || '', votes: keep ? keep.votes : {} };
    });
  }
  const mock = {
    async create(party) {
      const db = read();
      const p = { editToken: rid(32), pin: '', name: party.name, theme: party.theme, birth: party.birth, items: party.items, photos: party.photos || {}, events: [] };
      mergeEvents(p, party.events);
      db.parties.push(p);
      if (!write(db)) return { error: 'toobig' };
      return { edit_token: p.editToken, events: p.events.map(pub) };
    },
    async status(token) {
      const p = read().parties.find((x) => x.editToken === token);
      return p ? { exists: true, has_pin: !!p.pin, name: p.name } : { exists: false };
    },
    async setPin(token, oldPin, newPin) {
      const db = read();
      const a = auth(db, token, oldPin);
      if (a.error) return a;
      if (!/^[0-9]{4}$/.test(newPin)) return { error: 'badpin' };
      a.p.pin = newPin;
      write(db);
      return { ok: true };
    },
    async load(token, pin) {
      const a = auth(read(), token, pin);
      if (a.error) return a;
      const p = a.p;
      return { party: { name: p.name, theme: p.theme, birth: p.birth, items: p.items, photos: p.photos, events: p.events.map(pub) } };
    },
    async update(token, pin, party) {
      const db = read();
      const a = auth(db, token, pin);
      if (a.error) return a;
      Object.assign(a.p, { name: party.name, theme: party.theme, birth: party.birth, items: party.items, photos: party.photos || {} });
      mergeEvents(a.p, party.events);
      if (!write(db)) return { error: 'toobig' };
      return { events: a.p.events.map(pub) };
    },
    async guest(code) {
      for (const p of read().parties) {
        const e = (p.events || []).find((x) => x.code === code);
        if (e) return { name: p.name, theme: p.theme, birth: p.birth, items: (p.items || []).filter((i) => i.on), photos: { p1: p.photos.p1, p2: p.photos.p2, p3: p.photos.p3 }, event: pub(e) };
      }
      return { error: 'notfound' };
    },
    async vote(code, voterId, voterName, itemId) {
      const db = read();
      for (const p of db.parties) {
        const e = (p.events || []).find((x) => x.code === code);
        if (e) {
          if (!(p.items || []).some((i) => i.on && i.id === itemId)) return { error: 'baditem' };
          e.votes[voterId] = { name: voterName, item: itemId };
          write(db);
          return { ok: true };
        }
      }
      return { error: 'notfound' };
    }
  };

  const real = {
    create: (party) => rpc('bd_create', { p: party }),
    status: (token) => rpc('bd_status', { p_token: token }),
    setPin: (token, oldPin, newPin) => rpc('bd_set_pin', { p_token: token, p_old_pin: oldPin || '', p_new_pin: newPin }),
    load: (token, pin) => rpc('bd_load', { p_token: token, p_pin: pin || '' }),
    update: (token, pin, party) => rpc('bd_update', { p_token: token, p_pin: pin || '', p: party }),
    guest: (code) => rpc('bd_guest', { p_code: code }),
    vote: (code, voterId, voterName, itemId) => rpc('bd_vote', { p_code: code, p_voter_id: voterId, p_voter_name: voterName, p_item_id: itemId })
  };

  const ERR = {
    notfound: '주소를 다시 확인해 주세요. 찾을 수 없어요.',
    pin: '비밀번호가 달라요.',
    locked: '여러 번 틀려서 잠겼어요. 10분 뒤에 다시 해 주세요.',
    badpin: '비밀번호는 숫자 4자리로 정해 주세요.',
    toobig: '사진이 너무 커요. 사진 수를 줄이거나 다른 사진으로 해 주세요.',
    baditem: '이 물건은 지금 고를 수 없어요. 새로 고침해 주세요.',
    invalid: '입력한 내용을 다시 확인해 주세요.',
    network: '연결이 잘 안 돼요. 잠시 뒤에 다시 해 주세요.'
  };

  window.BDApi = Object.assign({ live: live, message: (e) => ERR[e] || ERR.network }, live ? real : mock);
})();
