(async function () {
  const { $, qs, esc, applyTheme, injectDefs, heroHTML, nameI, local, voterId, backLink, notFound } = BD;
  const app = $('#app');
  const code = qs('c');
  const g = code ? await BDApi.guest(code) : { error: 'notfound' };
  if (g.error) { app.innerHTML = notFound(BDApi.message(g.error)); return; }
  injectDefs();
  const ni = nameI(g.name);
  document.title = ni + '에게 한마디';
  const S = { sender: local.get('bd_name'), body: '', sent: false, busy: false, msg: '' };
  const MAX = 200;
  function render() {
    const head = `
<div class="row-between eyebrow">${backLink(code)}<span>${esc(g.event.name || '')}</span></div>
<div class="stack">
<p style="margin:0;font-size:12px;letter-spacing:1px;color:var(--text)">축하 메세지 남기기</p>
<h1><span class="hl">${esc(ni)}에게 한마디</span></h1>
<p class="sub">엄마 아빠가 모아서 ${esc(ni)}에게 전해 줄게요.</p>
</div>
<div style="align-self:center">${heroHTML({ theme: g.theme, photo: (g.photos || {}).face, width: 150 })}</div>`;
    if (S.sent) {
      app.innerHTML = head + `
<div class="note-card"><p style="margin:0;font-weight:600">${esc(S.sender)}</p><p style="margin:0;white-space:pre-wrap">${esc(S.body)}</p></div>
<p style="margin:0;font-size:16px;font-weight:600;text-align:center">잘 받았어요. 고맙습니다.</p>
<div class="grow stack" style="gap:10px">
<a class="btn" href="g.html?c=${esc(encodeURIComponent(code))}">처음으로</a>
<button type="button" class="btn2" id="more">하나 더 쓰기</button>
</div>`;
      $('#more').addEventListener('click', () => { S.sent = false; S.body = ''; S.msg = ''; render(); });
    } else {
      app.innerHTML = head + `
<div class="stack">
<label class="lbl" for="msg-from">보내는 사람</label>
<input class="field" id="msg-from" type="text" maxlength="10" placeholder="예: 큰이모" value="${esc(S.sender)}">
</div>
<div class="stack">
<label class="lbl" for="msg-body">메세지</label>
<textarea class="ruled" id="msg-body" rows="5" maxlength="${MAX}" placeholder="${esc(g.name + (ni !== g.name ? '아' : '야'))}, 첫 생일 축하해.">${esc(S.body)}</textarea>
<p class="small" id="count" style="text-align:right">${S.body.length} / ${MAX}</p>
</div>
<p class="small">메세지는 ${esc(ni)} 엄마 아빠만 볼 수 있어요.</p>
<p class="status" role="status">${esc(S.msg)}</p>
<button type="button" class="btn grow" id="send">메세지 보내기</button>`;
      $('#msg-from').addEventListener('input', (e) => { S.sender = e.target.value; });
      $('#msg-body').addEventListener('input', (e) => { S.body = e.target.value; S.msg = ''; app.querySelector('.status').textContent = ''; $('#count').textContent = S.body.length + ' / ' + MAX; });
      $('#send').addEventListener('click', async () => {
        if (S.busy) return;
        if (!S.sender.trim()) { S.msg = '보내는 사람을 적어 주세요.'; render(); $('#msg-from').focus(); return; }
        if (!S.body.trim()) { S.msg = '메세지를 적어 주세요.'; render(); $('#msg-body').focus(); return; }
        S.busy = true;
        const r = await BDApi.message(code, voterId(), S.sender.trim(), S.body.trim());
        S.busy = false;
        if (r.error) { S.msg = BDApi.message(r.error); return render(); }
        local.set('bd_name', S.sender.trim());
        S.sent = true;
        render();
        window.scrollTo(0, 0);
      });
    }
    applyTheme(g.theme);
  }
  render();
})();
