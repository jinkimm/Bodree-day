(async function () {
  const { $, qs, esc, applyTheme, nameI, topLine, whenWhere } = BD;
  const app = $('#app');
  const code = qs('c');
  const g = code ? await BDApi.guest(code) : { error: 'notfound' };
  if (g.error) {
    app.innerHTML = `<div class="stack center" style="margin-top:36vh;gap:10px"><h1 style="font-size:22px">초대장을 찾지 못했어요</h1><p class="sub">${esc(BDApi.message(g.error))}</p></div>`;
    return;
  }
  const ni = nameI(g.name);
  document.title = ni + '의 첫 번째 생일';
  const top = topLine(g.birth);
  const ph = g.photos || {};
  const pic = (src, alt) => (src ? `<img src="${esc(src)}" alt="${alt}">` : `<div class="ph" role="img" aria-label="${alt}"></div>`);
  const spark = (style, z) => `<svg class="spark" aria-hidden="true" viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="#B4B2AB" stroke-width="1.2" stroke-linecap="round" style="${style}"><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"></path></svg>`;
  const ww = whenWhere(g.event);
  const menu = [['vote', '돌잡이 맞히기', ni + '는 무엇을 잡을까요']];
  if ((g.quiz || []).length) menu.push(['quiz', ni + ' 퀴즈', ni + '를 얼마나 알고 있나요']);
  menu.push(['msg', '축하 메세지 남기기', '생일이 된 ' + ni + '에게 한마디']);
  app.style.gap = '18px';
  app.innerHTML = `
<div class="row-between eyebrow"><span>${esc(top.year)}</span><span>FIRST BIRTHDAY</span><span>${esc(top.month)}</span></div>
<div class="pols">
${spark('left:26px;top:70px', 26)}${spark('right:30px;top:38px', 18)}${spark('left:34px;top:240px', 22)}
<div class="pol-s" style="left:2px;top:150px;transform:rotate(-5deg)">${pic(ph.p2, '아기 사진')}</div>
<div class="pol-s" style="right:2px;top:158px;transform:rotate(5deg)">${pic(ph.p3, '아기 사진')}</div>
<div class="pol-c">${pic(ph.p1, '아기 사진')}</div>
<p class="script" aria-hidden="true">first birthday</p>
</div>
<div class="stack center" style="gap:8px;align-items:center">
<h1 style="font-size:28px">${esc(ni)}의 첫 번째 생일</h1>
${ww ? `<p style="margin:0;font-size:14px;color:var(--sub)">${esc(ww)}</p>` : ''}
</div>
<div class="menu">${menu.map((m, i) => `
<a href="${m[0]}.html?c=${esc(encodeURIComponent(code))}">
<span class="n">0${i + 1}</span>
<span class="tx"><span class="t">${esc(m[1])}</span><span class="d">${esc(m[2])}</span></span>
<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>
</a>`).join('')}
</div>
<p class="small center">맞히신 분 중 추첨으로 선물을 드려요</p>`;
  applyTheme(g.theme);
})();
