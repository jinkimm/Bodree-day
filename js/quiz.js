(async function () {
  const { $, qs, esc, applyTheme, nameI, local, voterId, backLink, notFound } = BD;
  const app = $('#app');
  const code = qs('c');
  const g = code ? await BDApi.guest(code) : { error: 'notfound' };
  if (g.error) { app.innerHTML = notFound(BDApi.message(g.error)); return; }
  const ni = nameI(g.name);
  const quiz = g.quiz || [];
  const total = quiz.length;
  document.title = ni + ' 퀴즈';
  let done = null;
  try { done = JSON.parse(local.get('bd_quiz_' + code)); } catch (e) {}
  const S = { i: 0, answers: [], picked: null, name: local.get('bd_name'), busy: false, msg: '', done: done };
  const head = (right) => `
<div class="row-between eyebrow">${backLink(code)}<span>${esc(g.event.name || '')}</span></div>
<div class="row-between" style="padding-bottom:6px;border-bottom:1px solid var(--border)">
<p style="margin:0;font-size:12px;letter-spacing:1px;color:var(--text)">${esc(ni)} 퀴즈</p>
<p style="margin:0;font-size:12px;letter-spacing:1px;color:var(--sub)">${right}</p>
</div>`;
  const grade = (s) => (s === total ? ni + ' 박사' : s >= Math.ceil(total / 2) ? ni + ' 팬클럽' : '오늘부터 알아가요');

  function render() {
    if (!total) {
      app.innerHTML = head('') + `<p class="letter-empty" style="margin-top:20px">퀴즈가 아직 준비되지 않았어요</p>`;
    } else if (S.done) {
      app.innerHTML = head('끝') + `
<div class="voted" style="margin-top:24px">
<p class="eyebrow">SCORE</p>
<p class="big">${S.done.score} / ${S.done.total}</p>
<p style="margin:0;font-size:16px;font-weight:600">${esc(grade(S.done.score))}</p>
<p style="margin:0;font-size:14px;line-height:1.6;color:var(--sub)">${esc(S.done.name)} 님 점수를 올렸어요.<br>순위는 돌잡이가 끝난 뒤 다 같이 발표해요.</p>
</div>
<a class="btn grow" href="msg.html?c=${esc(encodeURIComponent(code))}">다음: 축하 메세지 남기기</a>`;
    } else if (S.i >= total) {
      const score = quiz.filter((q, k) => S.answers[k] === q.answer).length;
      app.innerHTML = head('끝') + `
<div class="voted" style="margin-top:24px">
<p class="eyebrow">SCORE</p>
<p class="big">${score} / ${total}</p>
<p style="margin:0;font-size:16px;font-weight:600">${esc(grade(score))}</p>
</div>
<div class="stack">
<label class="lbl" for="quiz-name">내 이름 (순위 발표할 때 불러 드려요)</label>
<input class="field" id="quiz-name" type="text" maxlength="10" placeholder="예: 큰이모" value="${esc(S.name)}" style="min-height:48px">
</div>
<p class="status" role="status">${esc(S.msg)}</p>
<button type="button" class="btn grow" id="send">점수 올리기</button>`;
      $('#quiz-name').addEventListener('input', (e) => { S.name = e.target.value; });
      $('#send').addEventListener('click', async () => {
        if (S.busy) return;
        const nm = S.name.trim();
        if (!nm) { S.msg = '이름을 적어 주세요.'; render(); $('#quiz-name').focus(); return; }
        S.busy = true;
        const r = await BDApi.quizSubmit(code, voterId(), nm, S.answers);
        S.busy = false;
        if (r.error) { S.msg = BDApi.message(r.error); return render(); }
        S.done = { score: r.score, total: r.total, name: nm };
        local.set('bd_quiz_' + code, JSON.stringify(S.done));
        local.set('bd_name', nm);
        render();
      });
    } else {
      const q = quiz[S.i];
      const answered = S.picked !== null;
      app.innerHTML = head((S.i + 1) + ' / ' + total) + `
<h1 style="margin-top:14px"><span class="hl">${esc(q.q)}</span></h1>
<div class="stack" style="gap:10px">${(q.options || []).map((o, k) => {
        const isAns = answered && k === q.answer;
        const isMine = answered && k === S.picked;
        const tag = isAns ? '<span class="tag ok">정답</span>' : isMine ? '<span class="tag">내가 고른 답</span>' : '';
        return `<button type="button" class="opt${isAns ? ' ans' : ''}${isMine && !isAns ? ' mine' : ''}" data-k="${k}" ${answered ? 'disabled' : ''}><span>${esc(o)}</span>${tag}</button>`;
      }).join('')}</div>
${answered ? `<div class="dash-box"><p style="margin:0;font-size:15px;font-weight:600">${S.picked === q.answer ? '맞았어요' : '아쉬워요'}</p>${q.note ? `<p class="sub">${esc(q.note)}</p>` : ''}</div>
<button type="button" class="btn grow" id="next">${S.i + 1 === total ? '점수 보기' : '다음 문제'}</button>` : ''}`;
      app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => { S.picked = +b.dataset.k; S.answers[S.i] = S.picked; render(); }));
      const nx = $('#next');
      if (nx) nx.addEventListener('click', () => { S.i += 1; S.picked = null; render(); window.scrollTo(0, 0); });
    }
    applyTheme(g.theme);
  }
  render();
})();
