(function () {
  const { $, qs, esc, applyTheme, injectDefs, heroHTML, nameI, topLine, resizeImage, THEME_NAMES, SWATCH, DEFAULT_ITEMS } = BD;
  const app = $('#app');
  injectDefs();

  const store = {
    get(s, k) { try { return s.getItem(k) || ''; } catch (e) { return ''; } },
    set(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  };
  const blank = () => ({
    name: '', theme: 'yellow', birth: '',
    items: DEFAULT_ITEMS.map((x) => ({ ...x })),
    events: [{ name: '돌잔치', date: '', time: '', place: '' }],
    photos: {}
  });
  const S = { step: 'loading', token: qs('t'), pin: '', hasPin: false, created: false, party: blank(), who: '', printN: 0, busy: false, msg: '', seq: 0 };
  const P = () => S.party;
  const go = (step, msg) => { S.step = step; S.msg = msg || ''; render(); window.scrollTo(0, 0); };
  const say = (m) => { S.msg = m; const el = $('#status'); if (el) el.textContent = m; };
  const banner = BDApi.live ? '' : '<p class="banner">미리보기 모드예요. 지금은 이 기기에서만 저장돼요.</p>';
  const guestUrl = (code) => new URL('g.html?c=' + encodeURIComponent(code), location.href).href;
  const editUrl = () => new URL('make.html?t=' + encodeURIComponent(S.token), location.href).href;

  // ---------- 1. 주인공 꾸미기 ----------
  function viewMaker() {
    const p = P();
    const slot = (k, n) => `<label class="slot">${p.photos[k] ? `<img src="${esc(p.photos[k])}" alt="${n}번 사진">` : `사진 ${n}`}<input type="file" accept="image/*" data-slot="${k}" aria-label="손님 첫 화면 사진 ${n} 올리기"></label>`;
    return `${banner}
<div class="stack"><p class="eyebrow">STEP 1 / 3</p><h1>오늘의 주인공</h1></div>
<div id="hero-box" style="align-self:center">${heroHTML({ theme: p.theme, photo: p.photos.face, width: 250 })}</div>
<p id="headline" style="margin:0;font-size:16px;font-weight:600;text-align:center">${esc(nameI(p.name))}의 첫 번째 생일</p>
<label class="upload">
<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5"></path><path d="M7 10l5-5 5 5"></path><path d="M5 19h14"></path></svg>
아기 사진 올리기
<input type="file" accept="image/*" data-slot="face">
</label>
<p class="small center" style="margin-top:-6px">아기 혼자, 얼굴이 크게 나온 사진이 가장 예뻐요</p>
<div class="stack">
<label class="lbl" for="baby-name">아기 이름</label>
<input class="field" id="baby-name" type="text" maxlength="8" placeholder="예: 도원" value="${esc(p.name)}">
</div>
<div class="stack">
<p class="lbl" style="margin:0">색 고르기 · ${THEME_NAMES[p.theme]}</p>
<div class="swatches">${Object.keys(SWATCH).map((k) => `<button type="button" class="swatch" data-theme="${k}" aria-pressed="${p.theme === k}" aria-label="${THEME_NAMES[k]}" style="background:${SWATCH[k]}"></button>`).join('')}</div>
</div>
<div class="stack" style="gap:10px">
<p class="lbl" style="margin:0">손님 첫 화면 사진 3장 (1번이 가운데)</p>
<div class="slots">${slot('p1', 1)}${slot('p2', 2)}${slot('p3', 3)}</div>
</div>
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<button type="button" class="btn grow" id="next">다음: 돌잡이 물건 고르기</button>`;
  }
  function bindMaker() {
    const p = P();
    $('#baby-name').addEventListener('input', (e) => { p.name = e.target.value; $('#headline').textContent = nameI(p.name) + '의 첫 번째 생일'; });
    app.querySelectorAll('.swatch').forEach((b) => b.addEventListener('click', () => { p.theme = b.dataset.theme; render(); }));
    app.querySelectorAll('input[type=file]').forEach((inp) => inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      try {
        p.photos[inp.dataset.slot] = await resizeImage(f, inp.dataset.slot === 'face' ? 480 : 640);
        S.msg = '';
      } catch (e) { S.msg = '이 사진은 열 수 없어요. 다른 사진으로 해 주세요.'; }
      render();
    }));
    $('#next').addEventListener('click', () => {
      if (!p.name.trim()) { say('아기 이름을 적어 주세요.'); $('#baby-name').focus(); return; }
      go('items');
    });
  }

  // ---------- 2. 돌잡이 물건 ----------
  function viewItems() {
    const p = P();
    const n = p.items.filter((x) => x.on).length;
    return `
<div class="stack"><p class="eyebrow">STEP 2 / 3 · 엄마만 보는 화면</p><h1>돌잡이 구성</h1>
<p class="sub" id="count">${n}개를 골랐어요. 이름과 뜻은 눌러서 바꿀 수 있어요.</p></div>
<div class="stack" style="gap:8px">${p.items.map((x, i) => `
<div class="item-row${x.on ? '' : ' off'}" data-i="${i}">
<input type="checkbox" ${x.on ? 'checked' : ''} aria-label="${esc(x.label || '새 물건')} 투표에 넣기">
<input class="field nm" type="text" maxlength="6" placeholder="물건" aria-label="물건 이름" value="${esc(x.label)}">
<input class="field mn" type="text" maxlength="12" placeholder="어떤 뜻인가요" aria-label="물건의 뜻" value="${esc(x.meaning)}">
${x.custom ? '<button type="button" class="icon-btn" aria-label="이 물건 지우기"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>' : ''}
</div>`).join('')}</div>
${p.items.length < 9 ? '<button type="button" class="btn2 btn-dash" id="add">+ 우리 집만의 물건 추가</button>' : ''}
<p class="small">체크한 물건만 손님 투표 화면에 나와요. 손님은 고칠 수 없어요.</p>
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<div class="grow stack" style="gap:10px">
<button type="button" class="btn" id="next">다음: 생일과 모임 정보</button>
<button type="button" class="btn2" id="prev">이전으로</button>
</div>`;
  }
  function bindItems() {
    const p = P();
    app.querySelectorAll('.item-row').forEach((row) => {
      const x = p.items[+row.dataset.i];
      const [chk, nm, mn] = row.querySelectorAll('input');
      chk.addEventListener('change', () => {
        x.on = chk.checked;
        row.classList.toggle('off', !x.on);
        $('#count').textContent = p.items.filter((y) => y.on).length + '개를 골랐어요. 이름과 뜻은 눌러서 바꿀 수 있어요.';
      });
      nm.addEventListener('input', () => { x.label = nm.value; });
      mn.addEventListener('input', () => { x.meaning = mn.value; });
      const del = row.querySelector('.icon-btn');
      if (del) del.addEventListener('click', () => { p.items.splice(+row.dataset.i, 1); render(); });
    });
    const add = $('#add');
    if (add) add.addEventListener('click', () => { S.seq += 1; p.items.push({ id: 'c' + Date.now().toString(36) + S.seq, label: '', meaning: '', on: true, custom: true }); render(); });
    $('#prev').addEventListener('click', () => go('maker'));
    $('#next').addEventListener('click', () => {
      const on = p.items.filter((x) => x.on);
      if (on.length < 2) return say('물건을 두 개 이상 골라 주세요.');
      if (on.some((x) => !x.label.trim())) return say('이름이 빈 물건이 있어요. 이름을 적거나 체크를 풀어 주세요.');
      go('info');
    });
  }

  // ---------- 3. 생일과 모임 ----------
  function viewInfo() {
    const p = P();
    const top = topLine(p.birth);
    return `
<div class="stack"><p class="eyebrow">STEP 3 / 3 · 엄마만 보는 화면</p><h1>아기 생일과 모임</h1></div>
<div class="stack">
<label class="lbl" for="baby-birth">아기 생일</label>
<input class="field" id="baby-birth" type="date" value="${esc(p.birth)}">
</div>
<div class="dash-box">
<p class="small">첫 화면 맨 위에 이렇게 들어가요</p>
<div class="topline"><span id="top-y">${top.year || '----'}</span><span>FIRST BIRTHDAY</span><span id="top-m">${top.month || '-----'}</span></div>
</div>
${p.events.map((ev, i) => `
<div class="card shadow" data-i="${i}">
<div class="row-between" style="min-height:24px">
<p style="margin:0;font-size:12px;letter-spacing:1px;color:var(--text)">모임 ${i + 1}</p>
${p.events.length > 1 ? '<button type="button" class="btn-s rm" style="min-height:32px">이 모임 빼기</button>' : ''}
</div>
<input class="field white" data-k="name" type="text" maxlength="10" aria-label="모임 이름" placeholder="모임 이름 (예: 친정 모임)" value="${esc(ev.name)}" style="min-height:44px;font-size:15px;font-weight:600;padding:0 12px">
<div class="two">
<input class="field white" data-k="date" type="date" aria-label="모임 날짜" value="${esc(ev.date)}">
<input class="field white" data-k="time" type="time" aria-label="모임 시간" value="${esc(ev.time)}">
</div>
<input class="field white" data-k="place" type="text" maxlength="30" aria-label="모임 장소" placeholder="장소" value="${esc(ev.place)}" style="min-height:44px;font-size:15px;padding:0 12px">
</div>`).join('')}
${p.events.length < 3 ? '<button type="button" class="btn2 btn-dash" id="add">+ 모임 하나 더 (시댁, 친정 따로 할 때)</button>' : ''}
<p class="small">모임마다 QR이 따로 나와요. 투표와 추첨은 모임별로 해요.</p>
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<div class="grow stack" style="gap:10px">
<button type="button" class="btn" id="save">${S.created ? '저장하기' : '다 만들었어요'}</button>
<button type="button" class="btn2" id="prev">이전으로</button>
</div>`;
  }
  function bindInfo() {
    const p = P();
    $('#baby-birth').addEventListener('input', (e) => {
      p.birth = e.target.value;
      say('');
      const top = topLine(p.birth);
      $('#top-y').textContent = top.year || '----';
      $('#top-m').textContent = top.month || '-----';
    });
    app.querySelectorAll('.card[data-i]').forEach((card) => {
      const ev = p.events[+card.dataset.i];
      card.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => { ev[inp.dataset.k] = inp.value; }));
      const rm = card.querySelector('.rm');
      if (rm) rm.addEventListener('click', () => { p.events.splice(+card.dataset.i, 1); render(); });
    });
    const add = $('#add');
    if (add) add.addEventListener('click', () => {
      if (p.events.length === 1 && p.events[0].name === '돌잔치') p.events[0].name = '친정 모임';
      p.events.push({ name: p.events.length === 1 ? '시댁 모임' : '모임 ' + (p.events.length + 1), date: '', time: '', place: '' });
      render();
    });
    $('#prev').addEventListener('click', () => go('items'));
    $('#save').addEventListener('click', save);
  }
  async function save() {
    const p = P();
    if (S.busy) return;
    if (!topLine(p.birth).year) return say('아기 생일을 골라 주세요.');
    if (p.events.some((e) => !e.name.trim())) return say('모임 이름을 적어 주세요.');
    S.busy = true;
    say('저장하고 있어요');
    const body = { name: p.name.trim(), theme: p.theme, birth: p.birth, items: p.items, events: p.events, photos: p.photos };
    const r = S.created ? await BDApi.update(S.token, S.pin, body) : await BDApi.create(body);
    S.busy = false;
    if (r.error) return say(BDApi.message(r.error));
    p.events = r.events;
    if (!S.created) {
      S.token = r.edit_token;
      S.created = true;
      store.set(localStorage, 'bd_last_token', S.token);
      history.replaceState(null, '', 'make.html?t=' + encodeURIComponent(S.token));
      return go('letter');
    }
    go('done', '저장했어요');
  }

  // ---------- 편지 ----------
  const WHO = {
    mom: { label: '엄마에게', to: '엄마에게', self: '엄마가 엄마로 산 지도 꼭 1년이네요.', word: '엄마' },
    dad: { label: '아빠에게', to: '아빠에게', self: '아빠가 아빠로 산 지도 꼭 1년이네요.', word: '아빠' },
    both: { label: '엄마 아빠에게', to: '엄마 아빠에게', self: '두 분이 엄마 아빠로 산 지도 꼭 1년이네요.', word: '엄마 아빠' }
  };
  function viewLetter() {
    const p = P();
    const ni = esc(nameI(p.name));
    const w = WHO[S.who];
    const pic = p.photos.p1 || p.photos.face || p.photos.p2 || p.photos.p3;
    return `
<div class="stack"><p class="eyebrow">A LETTER FOR YOU</p><h1 style="font-size:24px">편지가 도착했어요.</h1></div>
<div class="stack">
<p class="sub">우리 아기를 세상에서 가장 사랑하는</p>
<div class="whos">${Object.keys(WHO).map((k) => `<button type="button" class="who" data-who="${k}" aria-pressed="${S.who === k}">${WHO[k].label}</button>`).join('')}</div>
</div>
${w ? `<div>
<div class="slot-bar" aria-hidden="true"></div>
<div class="paper-wrap"><div class="paper${S.printN % 2 ? ' b' : ''}">
${pic ? `<div class="pol"><img src="${esc(pic)}" alt="아기 사진"></div>` : ''}
<p style="font-weight:600;font-size:16px">${ni} ${w.to}</p>
<p>${ni}가 태어난 지 365일이 됐어요. 그리고 ${w.self}</p>
<p>잠을 쪼개 자던 밤이 있었고, 밥은 늘 식어 있었죠. 처음 열이 나던 날 걱정되던 그 마음. 누가 알아주지 않아도 그렇게 하루하루가 지나서 오늘 우리 아기가 이렇게 컸어요.</p>
<p>${ni}의 눈 속에, 마음 속에 ${w.word}의 모습과 마음들이 차곡차곡 쌓이고 있을 거예요.</p>
<p>지난 1년 정말 고생 많았고 너무 잘했어요. ${ni}의 첫 생일과 ${w.word}의 첫 1년을 같이 축하해요.</p>
<p style="margin:0;text-align:right">보드리데이 드림</p>
</div></div>
</div>` : '<p class="letter-empty">A Letter for you</p>'}
<div class="grow stack" style="gap:10px;padding-top:10px">
<button type="button" class="btn" id="next">다음: QR 받기</button>
${w ? '<button type="button" class="btn2" id="replay">편지 다시 뽑기</button>' : ''}
</div>`;
  }
  function bindLetter() {
    app.querySelectorAll('.who').forEach((b) => b.addEventListener('click', () => { S.who = b.dataset.who; S.printN += 1; render(); }));
    const rp = $('#replay');
    if (rp) rp.addEventListener('click', () => { S.printN += 1; render(); });
    $('#next').addEventListener('click', () => go('done'));
  }

  // ---------- 완성: QR과 수정 링크 ----------
  function drawQR(canvas, text, scale) {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const m = 2;
    canvas.width = canvas.height = (n + m * 2) * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2B2A28';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect((c + m) * scale, (r + m) * scale, scale, scale);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }
  function viewDone() {
    const p = P();
    return `${banner}
<div class="stack"><p class="eyebrow">완성 · 엄마만 보는 화면</p><h1><span class="hl">손님 맞을 준비 끝</span></h1>
<p style="margin:0;font-size:14px;line-height:1.6;color:#44423E">모임마다 QR이 따로 있어요.<br>손님은 이 QR로만 들어와요.</p></div>
${p.events.map((ev, i) => `
<div class="qr-card" data-i="${i}">
<canvas role="img" aria-label="${esc(ev.name)} QR"></canvas>
<div class="info">
<p class="nm">${esc(ev.name)}</p>
<p class="link" style="color:var(--sub)">${esc(guestUrl(ev.code))}</p>
<div class="btn-row"><button type="button" class="btn-s cp">링크 복사</button><button type="button" class="btn-s dl">QR 저장</button></div>
</div>
</div>`).join('')}
<div class="dash-box">
<p style="margin:0;font-size:13px;font-weight:600">이렇게 써 보세요</p>
<p class="small">QR을 뽑아 돌상 옆이나 테이블에 세워 두세요.<br>링크는 단체방에 미리 보내도 좋아요.</p>
</div>
<div class="edit-card">
<div class="stack" style="gap:4px">
<p style="margin:0;font-size:16px;font-weight:600">엄마 전용 수정 링크</p>
<p class="small">나중에 내용을 고칠 때 이 링크로 들어와요. 손님에게는 보내지 마세요.</p>
<p class="link">${esc(editUrl())}</p>
</div>
<div class="pin-row">
<div class="stack" style="gap:4px">
<label class="small" for="edit-pin">${S.hasPin ? '비밀번호 바꾸기' : '비밀번호 숫자 4자리'}</label>
<input class="field pin" id="edit-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000" style="min-height:44px">
</div>
<button type="button" class="btn-s" id="set-pin" style="flex:none;padding:0 14px">${S.hasPin ? '바꾸기' : '정하기'}</button>
</div>
<p class="small" id="pin-note" style="color:var(--text)">${S.hasPin ? '비밀번호가 정해져 있어요. 수정 링크로 들어올 때 물어봐요.' : '비밀번호를 정해야 수정 링크가 잠겨요.'}</p>
<div class="btn-row"><button type="button" class="btn-s" id="send-me">나에게 보내기</button><button type="button" class="btn-s" id="copy-edit">링크 복사</button></div>
</div>
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<div class="grow stack" style="gap:10px">
<a class="btn" href="${esc(guestUrl(p.events[0].code))}">손님 화면 미리 보기</a>
<button type="button" class="btn2" id="fix">내용 고치기</button>
</div>`;
  }
  function bindDone() {
    const p = P();
    app.querySelectorAll('.qr-card').forEach((card) => {
      const ev = p.events[+card.dataset.i];
      const url = guestUrl(ev.code);
      drawQR(card.querySelector('canvas'), url, 8);
      card.querySelector('.cp').addEventListener('click', async () => say((await copy(url)) ? ev.name + ' 링크를 복사했어요' : '복사가 안 됐어요. 링크를 길게 눌러 복사해 주세요.'));
      card.querySelector('.dl').addEventListener('click', () => {
        const big = document.createElement('canvas');
        drawQR(big, url, 20);
        const a = document.createElement('a');
        a.download = '보드리데이 QR ' + ev.name + '.png';
        a.href = big.toDataURL('image/png');
        a.click();
        say(ev.name + ' QR을 저장했어요');
      });
    });
    $('#edit-pin').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4); });
    $('#set-pin').addEventListener('click', async () => {
      const v = $('#edit-pin').value;
      if (!/^[0-9]{4}$/.test(v)) return say('비밀번호는 숫자 4자리로 정해 주세요.');
      const r = await BDApi.setPin(S.token, S.pin, v);
      if (r.error) return say(BDApi.message(r.error));
      S.pin = v; S.hasPin = true;
      store.set(sessionStorage, 'bd_pin_' + S.token, v);
      go('done', '비밀번호를 정했어요. 이제 수정 링크를 나에게 보내 두세요.');
    });
    $('#copy-edit').addEventListener('click', async () => say((await copy(editUrl())) ? '수정 링크를 복사했어요' : '복사가 안 됐어요. 링크를 길게 눌러 복사해 주세요.'));
    $('#send-me').addEventListener('click', async () => {
      if (!S.hasPin) return say('먼저 비밀번호 숫자 4자리를 정해 주세요.');
      const data = { title: '보드리데이 수정 링크', text: nameI(p.name) + ' 돌잔치 수정 링크예요. 손님에게는 보내지 마세요.', url: editUrl() };
      if (navigator.share) {
        try { await navigator.share(data); say('보내기 창을 열었어요. 카톡 "나에게 보내기"를 골라 주세요.'); } catch (e) {}
      } else {
        say((await copy(editUrl())) ? '수정 링크를 복사했어요. 카톡 "나와의 채팅"에 붙여 두세요.' : '복사가 안 됐어요. 링크를 길게 눌러 복사해 주세요.');
      }
    });
    $('#fix').addEventListener('click', () => go('maker'));
  }

  // ---------- 수정 링크로 들어올 때 ----------
  function viewGate() {
    return `
<div class="stack" style="margin-top:22vh;gap:10px">
<p class="eyebrow">엄마만 들어오는 곳</p>
<h1><span class="hl">비밀번호를 넣어 주세요</span></h1>
<p class="sub">만들 때 정한 숫자 4자리예요.</p>
<input class="field pin" id="gate-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000" aria-label="비밀번호 숫자 4자리">
<p class="status" id="status" role="status" style="text-align:left">${esc(S.msg)}</p>
<button type="button" class="btn" id="enter">들어가기</button>
</div>`;
  }
  function bindGate() {
    const inp = $('#gate-pin');
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 4); });
    const enter = async () => {
      if (inp.value.length !== 4) return say('숫자 4자리를 넣어 주세요.');
      await open(inp.value);
    };
    $('#enter').addEventListener('click', enter);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') enter(); });
    inp.focus();
  }
  async function open(pin) {
    const r = await BDApi.load(S.token, pin);
    if (r.error) { S.step = 'gate'; S.msg = BDApi.message(r.error); return render(); }
    S.pin = pin;
    S.party = Object.assign(blank(), r.party);
    S.party.photos = r.party.photos || {};
    S.created = true;
    if (pin) store.set(sessionStorage, 'bd_pin_' + S.token, pin);
    go('done');
  }

  const VIEWS = { maker: [viewMaker, bindMaker], items: [viewItems, bindItems], info: [viewInfo, bindInfo], letter: [viewLetter, bindLetter], done: [viewDone, bindDone], gate: [viewGate, bindGate] };
  function render() {
    const v = VIEWS[S.step];
    if (!v) return;
    app.innerHTML = v[0]();
    v[1]();
    applyTheme(P().theme);
  }

  (async function start() {
    if (!S.token) return go('maker');
    const st = await BDApi.status(S.token);
    if (st.error || !st.exists) {
      app.innerHTML = `<div class="stack center" style="margin-top:36vh;gap:10px"><h1 style="font-size:22px">돌잔치를 찾지 못했어요</h1><p class="sub">${esc(BDApi.message(st.error || 'notfound'))}</p><a class="btn2" href="index.html" style="margin-top:10px">처음으로</a></div>`;
      return;
    }
    S.hasPin = !!st.has_pin;
    if (!S.hasPin) return open('');
    const kept = store.get(sessionStorage, 'bd_pin_' + S.token);
    if (kept) return open(kept);
    go('gate');
  })();
})();
