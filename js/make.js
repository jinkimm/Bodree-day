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
    photos: {},
    quiz: []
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
${S.faceSrc ? '<button type="button" class="btn-s" id="recrop" style="align-self:center;padding:0 16px">얼굴 다시 맞추기</button>' : ''}
<p class="small center" style="margin-top:-6px">올린 뒤 얼굴만 크게 맞출 수 있어요</p>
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
        if (inp.dataset.slot === 'face') {
          S.faceSrc = await resizeImage(f, 1200);
          S.crop = null;
          return go('crop');
        }
        p.photos[inp.dataset.slot] = await resizeImage(f, 640);
        S.msg = '';
      } catch (e) { S.msg = '이 사진은 열 수 없어요. 다른 사진으로 해 주세요.'; }
      render();
    }));
    const rc = $('#recrop');
    if (rc) rc.addEventListener('click', () => go('crop'));
    $('#next').addEventListener('click', () => {
      if (!p.name.trim()) { say('아기 이름을 적어 주세요.'); $('#baby-name').focus(); return; }
      go('items');
    });
  }

  // ---------- 얼굴 맞추기: 끌어서 옮기고, 두 손가락이나 막대로 키워요 ----------
  const VW = 240;
  const VH = 302;
  function viewCrop() {
    return `
<div class="stack"><p class="eyebrow">STEP 1 / 3 · 얼굴 맞추기</p><h1>얼굴만 크게 맞춰 주세요</h1>
<p class="sub">사진을 끌어서 옮기고, 아래 막대로 키워요. 달걀 모양 안에 얼굴이 꽉 차면 가장 예뻐요.</p></div>
<div class="crop-box" id="crop-box" style="width:${VW}px;height:${VH}px"><img id="crop-img" src="${esc(S.faceSrc)}" alt="맞추는 중인 아기 사진" draggable="false"></div>
<div class="stack">
<label class="lbl" for="zoom">크기</label>
<input id="zoom" type="range" min="1" max="5" step="0.01" value="1" style="width:100%;min-height:44px">
</div>
<div class="grow stack" style="gap:10px">
<button type="button" class="btn" id="use">이대로 쓰기</button>
<button type="button" class="btn2" id="cancel">돌아가기</button>
</div>`;
  }
  function bindCrop() {
    const box = $('#crop-box');
    const img = $('#crop-img');
    const zoom = $('#zoom');
    let base = 1;
    const c = S.crop || { z: 1, x: 0, y: 0, fresh: true };
    S.crop = c;
    const clamp = () => {
      const w = img.naturalWidth * base * c.z;
      const h = img.naturalHeight * base * c.z;
      c.x = Math.min(0, Math.max(VW - w, c.x));
      c.y = Math.min(0, Math.max(VH - h, c.y));
      img.style.width = w + 'px';
      img.style.height = h + 'px';
      img.style.transform = 'translate(' + c.x + 'px,' + c.y + 'px)';
    };
    const setZoom = (z, cx, cy) => {
      const nz = Math.min(5, Math.max(1, z));
      const k = nz / c.z;
      c.x = cx - (cx - c.x) * k;
      c.y = cy - (cy - c.y) * k;
      c.z = nz;
      zoom.value = String(nz);
      clamp();
    };
    const ready = () => {
      base = Math.max(VW / img.naturalWidth, VH / img.naturalHeight);
      if (c.fresh) {
        c.fresh = false;
        c.x = (VW - img.naturalWidth * base) / 2;
        c.y = (VH - img.naturalHeight * base) / 2;
      }
      zoom.value = String(c.z);
      clamp();
    };
    if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready);
    zoom.addEventListener('input', () => setZoom(+zoom.value, VW / 2, VH / 2));
    const pts = new Map();
    let pinch = 0;
    box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = 0; });
    box.addEventListener('pointermove', (e) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        c.x += e.clientX - prev.x;
        c.y += e.clientY - prev.y;
        clamp();
      } else if (pts.size === 2) {
        const [a, b] = Array.from(pts.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const r = box.getBoundingClientRect();
        if (pinch) setZoom(c.z * d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        pinch = d;
      }
    });
    const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    $('#cancel').addEventListener('click', () => go('maker'));
    $('#use').addEventListener('click', () => {
      const k = base * c.z;
      const cv = document.createElement('canvas');
      cv.width = 400;
      cv.height = Math.round(400 * VH / VW);
      cv.getContext('2d').drawImage(img, -c.x / k, -c.y / k, VW / k, VH / k, 0, 0, cv.width, cv.height);
      P().photos.face = cv.toDataURL('image/jpeg', 0.85);
      go('maker');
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
  const payload = () => { const p = P(); return { name: p.name.trim(), theme: p.theme, birth: p.birth, items: p.items, events: p.events, photos: p.photos, quiz: p.quiz || [] }; };
  async function save() {
    const p = P();
    if (S.busy) return;
    if (!topLine(p.birth).year) return say('아기 생일을 골라 주세요.');
    if (p.events.some((e) => !e.name.trim())) return say('모임 이름을 적어 주세요.');
    S.busy = true;
    say('저장하고 있어요');
    const r = S.created ? await BDApi.update(S.token, S.pin, payload()) : await BDApi.create(payload());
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
<div class="card line">
<div class="row-between"><p style="margin:0;font-size:16px;font-weight:600">${esc(nameI(p.name))} 퀴즈</p><p class="small">${(p.quiz || []).length ? (p.quiz.length + '문제 준비됐어요') : '아직 안 만들었어요'}</p></div>
<p class="small">퀴즈를 만들면 손님 첫 화면에 퀴즈 메뉴가 생겨요.</p>
<button type="button" class="btn-s" id="quiz">${(p.quiz || []).length ? '퀴즈 고치기' : '퀴즈 만들기'}</button>
</div>
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<div class="grow stack" style="gap:10px">
<button type="button" class="btn" id="results">결과 보기 (투표 · 퀴즈 · 메세지)</button>
<a class="btn2" href="${esc(guestUrl(p.events[0].code))}">손님 화면 미리 보기</a>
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
    $('#quiz').addEventListener('click', () => { p.quiz = p.quiz || []; go('quiz'); });
    $('#results').addEventListener('click', openResults);
  }

  // ---------- 퀴즈 만들기 ----------
  // 자주 쓰는 질문 모음. 보기는 누구에게나 같은 것만 미리 넣어 두고, 나머지는 엄마가 채워요.
  function quizBank() {
    const ni = nameI(P().name);
    return [
      [ni + '가 태어난 요일은?', ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일']],
      [ni + '의 태명은?', []],
      [ni + '가 태어난 시간은?', []],
      ['태어났을 때 몸무게는?', []],
      ['태어났을 때 키는?', []],
      [ni + ' 지금 몸무게는?', []],
      ['이가 몇 개 났을까요?', []],
      [ni + '의 혈액형은?', ['A형', 'B형', 'O형', 'AB형']],
      [ni + '는 누구를 더 닮았을까요?', ['엄마', '아빠', '반반']],
      [ni + '가 처음 간 여행지는?', []],
      [ni + '는 몇 시에 첫 낮잠을 잘까요?', []],
      [ni + '는 밤에 몇 시에 잘까요?', []],
      [ni + '가 가장 좋아하는 음식은?', []],
      [ni + '가 가장 좋아하는 장난감은?', []],
      [ni + '가 처음 한 말은?', ['엄마', '아빠', '맘마', '까까']],
      [ni + '가 처음 뒤집은 때는?', []],
      [ni + '의 특기는?', []]
    ];
  }
  const MAX_Q = 10;
  const MAX_OPT = 8;
  function viewQuiz() {
    const p = P();
    const used = p.quiz.map((q) => q.q);
    const bank = quizBank().filter((b) => !used.includes(b[0]));
    const full = p.quiz.length >= MAX_Q;
    const open = S.bankOpen || !p.quiz.length;
    return `
<div class="stack"><p class="eyebrow">퀴즈 만들기 · 엄마만 보는 화면</p><h1>${esc(nameI(p.name))} 퀴즈</h1>
<p class="sub">질문을 고르고, 보기를 채운 뒤, 정답 앞의 동그라미를 눌러 주세요. 모두 객관식이에요.</p></div>
${p.quiz.map((q, i) => `
<div class="q-card" data-i="${i}">
<div class="row-between" style="min-height:24px">
<p style="margin:0;font-size:12px;letter-spacing:1px;color:var(--text)">문제 ${i + 1}</p>
<button type="button" class="btn-s rm" style="min-height:32px">이 문제 빼기</button>
</div>
<input class="field white qq" type="text" maxlength="30" aria-label="문제 ${i + 1}" placeholder="문제를 적어 주세요" value="${esc(q.q)}" style="min-height:44px;font-size:15px;font-weight:600;padding:0 12px">
${q.options.map((o, k) => `<div class="q-opt"><input type="radio" name="ans${i}" value="${k}" ${q.answer === k ? 'checked' : ''} aria-label="보기 ${k + 1}을 정답으로"><input class="field white qo" data-k="${k}" type="text" maxlength="16" aria-label="보기 ${k + 1}" placeholder="보기 ${k + 1}" value="${esc(o)}">${q.options.length > 2 ? `<button type="button" class="icon-btn od" data-k="${k}" aria-label="보기 ${k + 1} 지우기"><svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>` : ''}</div>`).join('')}
${q.options.length < MAX_OPT ? '<button type="button" class="btn-s oa" style="align-self:flex-start;padding:0 14px">+ 보기 추가</button>' : ''}
<input class="field white qn" type="text" maxlength="40" aria-label="정답 뒤에 보여 줄 한마디" placeholder="정답 뒤에 보여 줄 한마디 (안 써도 돼요)" value="${esc(q.note || '')}" style="min-height:44px;font-size:14px;padding:0 12px">
</div>`).join('')}
${full ? `<p class="small">문제는 ${MAX_Q}개까지 넣을 수 있어요.</p>` : `
<div class="dash-box" style="gap:10px">
<button type="button" class="row-between" id="bank-toggle" aria-expanded="${open}" style="width:100%;min-height:44px;padding:0;border:0;background:transparent;font-size:15px;font-weight:600;text-align:left"><span>+ 질문 고르기</span><span class="small">${open ? '접기' : '펼치기'}</span></button>
${open ? `<div class="bank">${bank.map((b) => `<button type="button" class="bank-q" data-q="${esc(b[0])}">${esc(b[0])}</button>`).join('')}</div>
<button type="button" class="btn-s" id="add">+ 내가 직접 문제 쓰기</button>` : ''}
</div>`}
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<div class="grow stack" style="gap:10px">
<button type="button" class="btn" id="save-quiz">퀴즈 저장하기</button>
<button type="button" class="btn2" id="back">저장 안 하고 돌아가기</button>
</div>`;
  }
  function bindQuiz() {
    const p = P();
    app.querySelectorAll('.q-card').forEach((card) => {
      const i = +card.dataset.i;
      const q = p.quiz[i];
      card.querySelector('.qq').addEventListener('input', (e) => { q.q = e.target.value; });
      card.querySelector('.qn').addEventListener('input', (e) => { q.note = e.target.value; });
      card.querySelectorAll('.qo').forEach((inp) => inp.addEventListener('input', () => { q.options[+inp.dataset.k] = inp.value; }));
      card.querySelectorAll('input[type=radio]').forEach((r) => r.addEventListener('change', () => { q.answer = +r.value; }));
      card.querySelectorAll('.od').forEach((b) => b.addEventListener('click', () => {
        const k = +b.dataset.k;
        q.options.splice(k, 1);
        q.answer = q.answer === k ? -1 : q.answer > k ? q.answer - 1 : q.answer;
        S.msg = '';
        render();
      }));
      const oa = card.querySelector('.oa');
      if (oa) oa.addEventListener('click', () => { q.options.push(''); S.msg = ''; S.focus = [i, q.options.length - 1]; render(); });
      card.querySelector('.rm').addEventListener('click', () => { p.quiz.splice(i, 1); S.msg = ''; render(); });
    });
    const addQ = (text, options) => {
      const opts = options.length ? options.slice() : ['', '', '', ''];
      p.quiz.push({ q: text, options: opts, answer: -1, note: '' });
      S.msg = '';
      S.focus = text ? (options.length ? null : [p.quiz.length - 1, 0]) : [p.quiz.length - 1, -1];
      render();
    };
    const tg = $('#bank-toggle');
    if (tg) tg.addEventListener('click', () => { S.bankOpen = !(S.bankOpen || !p.quiz.length); if (!p.quiz.length) S.bankOpen = true; render(); });
    app.querySelectorAll('.bank-q').forEach((b) => b.addEventListener('click', () => {
      const hit = quizBank().find((x) => x[0] === b.dataset.q);
      S.bankOpen = true;
      addQ(hit[0], hit[1]);
    }));
    const add = $('#add');
    if (add) add.addEventListener('click', () => addQ('', []));
    if (S.focus) {
      const card = app.querySelector('.q-card[data-i="' + S.focus[0] + '"]');
      const el = card && (S.focus[1] < 0 ? card.querySelector('.qq') : card.querySelector('.qo[data-k="' + S.focus[1] + '"]'));
      S.focus = null;
      if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
    }
    $('#back').addEventListener('click', async () => {
      const r = await BDApi.load(S.token, S.pin);
      if (!r.error) p.quiz = r.party.quiz || [];
      S.bankOpen = false;
      go('done');
    });
    $('#save-quiz').addEventListener('click', async () => {
      if (S.busy) return;
      for (let i = 0; i < p.quiz.length; i++) {
        const q = p.quiz[i];
        const n = i + 1;
        if (!q.q.trim()) return say('문제 ' + n + ': 문제를 적어 주세요.');
        if (q.options.some((o) => !o.trim())) return say('문제 ' + n + ': 빈 보기가 있어요. 채우거나 지워 주세요.');
        if (!(q.answer >= 0)) return say('문제 ' + n + ': 정답 앞의 동그라미를 눌러 주세요.');
      }
      S.busy = true;
      say('저장하고 있어요');
      const r = await BDApi.update(S.token, S.pin, payload());
      S.busy = false;
      if (r.error) return say(BDApi.message(r.error));
      p.events = r.events;
      S.bankOpen = false;
      go('done', p.quiz.length ? '퀴즈 ' + p.quiz.length + '문제를 저장했어요. 손님 첫 화면에 퀴즈 메뉴가 생겼어요.' : '퀴즈를 비웠어요. 손님 화면에서 퀴즈 메뉴가 사라져요.');
    });
  }

  // ---------- 결과 보기 ----------
  async function openResults() {
    say('불러오고 있어요');
    const r = await BDApi.results(S.token, S.pin);
    if (r.error) return say(BDApi.message(r.error));
    S.res = r;
    S.resTab = Math.min(S.resTab || 0, r.events.length - 1);
    S.grab = S.grab || {};
    S.winner = S.winner || {};
    go('results');
  }
  function viewResults() {
    const p = P();
    const ni = nameI(p.name);
    const ev = S.res.events[S.resTab];
    const items = p.items.filter((x) => x.on);
    const count = (id) => ev.votes.filter((v) => v.item === id).length;
    const max = Math.max(1, ...items.map((x) => count(x.id)));
    const grab = S.grab[ev.code] || '';
    const right = ev.votes.filter((v) => v.item === grab);
    const win = S.winner[ev.code] || '';
    const tops = ev.scores.filter((x) => x.score === ev.scores[0].score);
    return `
<div class="stack"><p class="eyebrow">결과 보기 · 엄마만 보는 화면</p><h1><span class="hl">오늘의 결과</span></h1></div>
${S.res.events.length > 1 ? `<div class="tabs">${S.res.events.map((e, i) => `<button type="button" class="tab" data-i="${i}" aria-pressed="${i === S.resTab}">${esc(e.name)}</button>`).join('')}</div>` : ''}
<p class="sec">돌잡이 투표 · ${ev.votes.length}명</p>
<p class="small">${esc(ni)}가 잡은 물건을 누르면 맞힌 분이 나와요.</p>
<div class="stack" style="gap:2px">${items.map((x) => `
<button type="button" class="bar-row" data-id="${esc(x.id)}" aria-pressed="${grab === x.id}"><span>${esc(x.label)}</span><span class="bar"><i style="width:${Math.round(count(x.id) / max * 100)}%"></i></span><span style="text-align:right">${count(x.id)}명</span></button>`).join('')}</div>
${grab ? `<div class="dash-box">
<p style="margin:0;font-size:14px;font-weight:600">맞힌 분 ${right.length}명</p>
<p class="sub">${right.length ? esc(right.map((v) => v.name).join(', ')) : '아쉽게도 맞힌 분이 없어요.'}</p>
${right.length ? `<button type="button" class="btn-s" id="draw">${win ? '다시 추첨하기' : '추첨하기'}</button>` : ''}
</div>` : ''}
${win ? `<div class="winner"><p class="eyebrow">WINNER</p><p class="big">${esc(win)}</p><p class="sub" style="margin-top:6px">축하해요</p></div>` : ''}
<p class="sec">퀴즈 순위 · ${ev.scores.length}명</p>
${tops.length ? `<div class="winner"><p class="eyebrow">${tops.length > 1 ? '공동 1등 ' + tops.length + '명' : '1등'}</p><p class="big">${esc(tops.map((t) => t.name).join(', '))}</p><p class="sub" style="margin-top:6px">${tops[0].score} / ${tops[0].total}</p></div>` : ''}
${ev.scores.length ? `<div>${ev.scores.map((s, i) => `<div class="rank"><span class="no">${i + 1}</span><span>${esc(s.name)}</span><span class="sc">${s.score} / ${s.total}</span></div>`).join('')}</div>` : '<p class="small">아직 점수를 올린 분이 없어요.</p>'}
<p class="sec">축하 메세지 · ${S.res.messages.length}개</p>
${S.res.messages.length ? '<div class="btn-row"><button type="button" class="btn-s" id="print">A4로 뽑기</button><button type="button" class="btn-s" id="image">이미지로 저장</button></div><p class="small">A4로 뽑기에서 "PDF로 저장"을 고르면 파일로도 남길 수 있어요.</p>' : ''}
${S.res.messages.length ? S.res.messages.map((m) => `<div class="note-card"><div class="row-between"><p style="margin:0;font-weight:600">${esc(m.sender)}</p><p class="small">${esc(m.event)} · ${esc(m.at)}</p></div><p style="margin:0;white-space:pre-wrap">${esc(m.body)}</p></div>`).join('') : '<p class="small">아직 메세지가 없어요.</p>'}
<p class="status" id="status" role="status">${esc(S.msg)}</p>
<div class="grow stack" style="gap:10px;padding-top:10px">
<button type="button" class="btn" id="reload">새로 고침</button>
<button type="button" class="btn2" id="back">돌아가기</button>
</div>`;
  }
  function bindResults() {
    const ev = S.res.events[S.resTab];
    app.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { S.resTab = +b.dataset.i; render(); }));
    app.querySelectorAll('.bar-row').forEach((b) => b.addEventListener('click', () => {
      S.grab[ev.code] = S.grab[ev.code] === b.dataset.id ? '' : b.dataset.id;
      S.winner[ev.code] = '';
      render();
    }));
    const draw = $('#draw');
    if (draw) draw.addEventListener('click', () => {
      const right = ev.votes.filter((v) => v.item === S.grab[ev.code]);
      S.winner[ev.code] = right[Math.floor(Math.random() * right.length)].name;
      render();
    });
    const pr = $('#print');
    if (pr) pr.addEventListener('click', printMessages);
    const im = $('#image');
    if (im) im.addEventListener('click', saveMessageImages);
    $('#reload').addEventListener('click', openResults);
    $('#back').addEventListener('click', () => go('done'));
  }

  // ---------- 축하 메세지 뽑기: A4 인쇄와 이미지 ----------
  function printMessages() {
    const p = P();
    const old = document.getElementById('print-sheet');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'print-sheet';
    el.innerHTML = `<p class="p-eye">FIRST BIRTHDAY</p><h1>${esc(nameI(p.name))}에게 온 축하 메세지</h1>
<div class="p-grid">${S.res.messages.map((m) => `<div class="p-card"><p class="p-from">${esc(m.sender)}</p><p class="p-body">${esc(m.body)}</p><p class="p-meta">${esc(m.event)} · ${esc(m.at)}</p></div>`).join('')}</div>
<p class="p-foot">보드리데이</p>`;
    document.body.appendChild(el);
    window.print();
  }
  function wrapText(ctx, text, maxW) {
    const lines = [];
    String(text).split('\n').forEach((para) => {
      let line = '';
      para.split(' ').forEach((word) => {
        const tryLine = line ? line + ' ' + word : word;
        if (ctx.measureText(tryLine).width <= maxW) { line = tryLine; return; }
        if (line) lines.push(line);
        line = '';
        for (const ch of word) {
          if (ctx.measureText(line + ch).width > maxW) { lines.push(line); line = ch; } else line += ch;
        }
      });
      lines.push(line);
    });
    return lines;
  }
  async function saveMessageImages() {
    const p = P();
    say('이미지를 만들고 있어요');
    try { await Promise.all([document.fonts.load('600 40px MaruBuri'), document.fonts.load('400 30px MaruBuri')]); } catch (e) {}
    const W = 1240, H = 1754, M = 90, GAP = 28, PAD = 34, LH = 48;
    const font = (w, s) => w + ' ' + s + "px MaruBuri, 'Nanum Myeongjo', serif";
    const hl = getComputedStyle(document.documentElement).getPropertyValue('--hl').trim() || '#FCEFB4';
    const pages = [];
    let cv, ctx, y;
    const newPage = () => {
      cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      ctx = cv.getContext('2d');
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#8E8C86'; ctx.font = font(400, 22);
      ctx.fillText('보드리데이', M, H - M + 24);
      pages.push(cv);
      y = M;
    };
    newPage();
    ctx.fillStyle = '#66645F'; ctx.font = font(400, 22);
    ctx.fillText('F I R S T   B I R T H D A Y', M, y); y += 50;
    const title = nameI(p.name) + '에게 온 축하 메세지';
    ctx.font = font(600, 56);
    ctx.fillStyle = hl; ctx.fillRect(M - 4, y + 38, ctx.measureText(title).width + 8, 26);
    ctx.fillStyle = '#2B2A28'; ctx.fillText(title, M, y); y += 110;
    S.res.messages.forEach((m) => {
      ctx.font = font(400, 30);
      const lines = wrapText(ctx, m.body, W - M * 2 - PAD * 2);
      const h = PAD + 44 + 14 + lines.length * LH + 12 + 30 + PAD;
      if (y + h > H - M) { newPage(); }
      ctx.fillStyle = '#FBFAF6'; ctx.fillRect(M, y, W - M * 2, h);
      ctx.strokeStyle = '#E6E3DB'; ctx.lineWidth = 2; ctx.strokeRect(M + 1, y + 1, W - M * 2 - 2, h - 2);
      let ty = y + PAD;
      ctx.fillStyle = '#2B2A28'; ctx.font = font(600, 34); ctx.fillText(m.sender, M + PAD, ty); ty += 44 + 14;
      ctx.font = font(400, 30);
      lines.forEach((ln) => { ctx.fillText(ln, M + PAD, ty); ty += LH; });
      ty += 12;
      ctx.fillStyle = '#8E8C86'; ctx.font = font(400, 22); ctx.fillText(m.event + ' · ' + m.at, M + PAD, ty);
      y += h + GAP;
    });
    const blobs = await Promise.all(pages.map((c) => new Promise((res) => c.toBlob(res, 'image/png'))));
    const base = nameI(p.name) + ' 축하 메세지';
    const files = blobs.map((b, i) => new File([b], base + (blobs.length > 1 ? ' ' + (i + 1) : '') + '.png', { type: 'image/png' }));
    if (navigator.canShare && navigator.canShare({ files: files })) {
      try { await navigator.share({ files: files, title: base }); say('이미지 ' + files.length + '장을 내보냈어요. "이미지 저장"을 고르면 사진첩에 들어가요.'); return; } catch (e) { if (e && e.name === 'AbortError') return say(''); }
    }
    for (let i = 0; i < files.length; i++) {
      const a = document.createElement('a');
      a.download = files[i].name;
      a.href = URL.createObjectURL(files[i]);
      a.click();
      await new Promise((r) => setTimeout(r, 400));
      URL.revokeObjectURL(a.href);
    }
    say('이미지 ' + files.length + '장을 저장했어요.');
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
    S.party.quiz = r.party.quiz || [];
    S.created = true;
    if (pin) store.set(sessionStorage, 'bd_pin_' + S.token, pin);
    go('done');
  }

  const VIEWS = { maker: [viewMaker, bindMaker], items: [viewItems, bindItems], info: [viewInfo, bindInfo], letter: [viewLetter, bindLetter], done: [viewDone, bindDone], gate: [viewGate, bindGate], quiz: [viewQuiz, bindQuiz], crop: [viewCrop, bindCrop], results: [viewResults, bindResults] };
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
