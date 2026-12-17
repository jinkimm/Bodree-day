(function () {
  const { $, applyTheme, injectDefs, heroHTML, esc } = BD;
  injectDefs();
  let last = '';
  try { last = localStorage.getItem('bd_last_token') || ''; } catch (e) {}
  $('#app').innerHTML = `
<div class="row-between eyebrow"><span>BODREE DAY</span><span>엄마가 들어오는 곳</span></div>
${heroHTML({ theme: 'yellow', baby: false, width: 230 })}
<div class="stack center" style="gap:8px;margin-top:14px">
<h1 style="font-size:30px"><span class="hl">보드리데이</span></h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#44423E">돌잔치 날, 손님들이 QR로 들어와<br>돌잡이를 맞히고, 퀴즈를 풀고,<br>축하 메세지를 남겨요</p>
</div>
<div class="steps" style="margin-top:24px">
<p class="small" style="margin-bottom:2px">세 가지만 채우면 끝나요</p>
<div><span class="n">01</span><span class="t">주인공 꾸미기</span><span class="d">사진과 이름, 색 고르기</span></div>
<div><span class="n">02</span><span class="t">돌잡이 물건 고르기</span><span class="d">우리 집 돌상에 맞게</span></div>
<div><span class="n">03</span><span class="t">생일과 모임 정보</span><span class="d">시댁, 친정 따로도 돼요</span></div>
<div><span class="n">+</span><span class="t">퀴즈 만들기</span><span class="d">다 만든 뒤에 원하면</span></div>
</div>
<div class="grow stack" style="gap:10px;padding-top:24px">
<a class="btn" href="make.html">우리 아기 돌잔치 만들기</a>
${last ? `<a class="btn2" href="make.html?t=${esc(encodeURIComponent(last))}">이 기기에서 만든 돌잔치 고치기</a>` : ''}
<button type="button" class="btn2" id="already" aria-expanded="false">이미 만들었어요</button>
<p class="small center" id="already-note" role="status" hidden>만들 때 받은 엄마 전용 수정 링크로 들어오세요. 나에게 보낸 메시지에 있어요. 비밀번호 4자리를 넣으면 고칠 수 있어요.</p>
</div>`;
  applyTheme('yellow');
  $('#already').addEventListener('click', (e) => {
    const n = $('#already-note');
    n.hidden = !n.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!n.hidden));
  });
})();
