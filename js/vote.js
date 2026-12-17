(async function () {
  const { $, qs, esc, applyTheme, nameI, iconSVG } = BD;
  const app = $('#app');
  const code = qs('c');
  const g = code ? await BDApi.guest(code) : { error: 'notfound' };
  if (g.error) {
    app.innerHTML = `<div class="stack center" style="margin-top:36vh;gap:10px"><h1 style="font-size:22px">초대장을 찾지 못했어요</h1><p class="sub">${esc(BDApi.message(g.error))}</p></div>`;
    return;
  }
  const ni = nameI(g.name);
  const items = g.items || [];
  const store = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  let voter = store.get('bd_voter');
  if (!voter) { voter = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('bd_voter', voter); }
  let saved = {};
  try { saved = JSON.parse(store.get('bd_vote_' + code)) || {}; } catch (e) {}
  const S = { picked: saved.item && items.some((i) => i.id === saved.item) ? saved.item : '', voted: false, guest: saved.name || BD.local.get('bd_name'), busy: false, msg: '' };
  S.voted = !!S.picked;
  const next = (g.quiz || []).length ? ['quiz', '다음: ' + ni + ' 퀴즈 풀기'] : ['msg', '다음: 축하 메세지 남기기'];
  const label = (id) => (items.find((i) => i.id === id) || {}).label || '';

  function render() {
    const head = `
<div class="row-between eyebrow">
<a class="back" href="g.html?c=${esc(encodeURIComponent(code))}"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"></path></svg>처음으로</a>
<span>${esc(g.event.name || '')}</span>
</div>
<div class="stack">
<p style="margin:0;font-size:12px;letter-spacing:1px;color:var(--text)">01 돌잡이 맞히기</p>
<h1><span class="hl">${esc(ni)}는 무엇을 잡을까요</span></h1>
<p class="sub">하나만 골라 주세요.</p>
</div>`;
    if (S.voted) {
      app.innerHTML = head + `
<div class="voted">
<p class="eyebrow">VOTED</p>
<p class="big">${esc(label(S.picked))}에 걸었어요</p>
<p style="margin:0;font-size:14px;line-height:1.6;color:var(--sub)">돌잡이가 끝나면<br>맞히신 분 중에서 추첨해요.</p>
</div>
<div class="grow stack" style="gap:10px">
<a class="btn" href="${next[0]}.html?c=${esc(encodeURIComponent(code))}">${next[1]}</a>
<button type="button" class="btn2" id="again" style="min-height:48px">다시 고르기</button>
</div>`;
      $('#again').addEventListener('click', () => { S.voted = false; render(); });
    } else {
      app.innerHTML = head + `
<div class="grid2">${items.map((i) => `
<button type="button" class="pick" data-id="${esc(i.id)}" aria-pressed="${S.picked === i.id}">
${iconSVG(i.id)}
<span><span class="t">${esc(i.label)}</span><span class="d">${esc(i.meaning)}</span></span>
</button>`).join('')}</div>
<div class="stack">
<label class="lbl" for="guest-name">내 이름 (추첨할 때 불러 드려요)</label>
<input class="field" id="guest-name" type="text" maxlength="10" placeholder="예: 큰이모" value="${esc(S.guest)}" style="min-height:48px">
</div>
<p class="status" role="status">${esc(S.msg)}</p>
<button type="button" class="btn grow" id="vote">${S.picked ? esc(label(S.picked)) + '에 투표하기' : '하나를 골라 주세요'}</button>`;
      app.querySelectorAll('.pick').forEach((b) => b.addEventListener('click', () => { S.picked = b.dataset.id; S.msg = ''; render(); }));
      $('#guest-name').addEventListener('input', (e) => { S.guest = e.target.value; });
      $('#vote').addEventListener('click', async () => {
        if (S.busy) return;
        if (!S.picked) { S.msg = '물건을 하나 골라 주세요.'; return render(); }
        if (!S.guest.trim()) { S.msg = '이름을 적어 주세요. 추첨할 때 불러 드려요.'; render(); $('#guest-name').focus(); return; }
        S.busy = true;
        const r = await BDApi.vote(code, voter, S.guest.trim(), S.picked);
        S.busy = false;
        if (r.error) { S.msg = BDApi.message(r.error); return render(); }
        store.set('bd_vote_' + code, JSON.stringify({ item: S.picked, name: S.guest.trim() }));
        store.set('bd_name', S.guest.trim());
        S.voted = true; S.msg = '';
        render();
      });
    }
    applyTheme(g.theme);
  }
  render();
})();
