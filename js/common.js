// 보드리데이 공통: 색, 그림, 작은 도우미
(function () {
  const THEMES = {
    blue: { btn: '#A9C6EC', btnText: '#1F3350', strong: '#6F9BD6', tint: '#EEF3FA', border: '#B9CEEA', text: '#3F6FB5', hl: '#CFE0F7' },
    pink: { btn: '#F6A6BB', btnText: '#4A2030', strong: '#E0869F', tint: '#FBF1F2', border: '#F4BBC9', text: '#B24A68', hl: '#F7D1D8' },
    yellow: { btn: '#F9DC5C', btnText: '#3D3200', strong: '#E3BE2B', tint: '#FDF8E1', border: '#FAE588', text: '#8A6A00', hl: '#FCEFB4' },
    green: { btn: '#B5C99A', btnText: '#26331A', strong: '#87986A', tint: '#EEF6E4', border: '#CFE1B9', text: '#5C6E3F', hl: '#DDEBC9' },
    dots: { btn: '#2B2A28', btnText: '#FFFFFF', strong: '#B4B2AB', tint: '#FFFFFF', border: '#DDDBD5', text: '#4A4844', hl: '#FFF1B8' }
  };
  const THEME_NAMES = { blue: '파스텔 블루', pink: '파스텔 핑크', yellow: '파스텔 옐로', green: '파스텔 그린', dots: '폴카도트' };
  const SWATCH = { blue: '#A9C6EC', pink: '#F6A6BB', yellow: '#F9DC5C', green: '#B5C99A', dots: 'radial-gradient(circle at 30% 30%, #E8483F 0 17%, transparent 18%), radial-gradient(circle at 72% 36%, #2F6FD6 0 17%, transparent 18%), radial-gradient(circle at 46% 74%, #F6C453 0 17%, transparent 18%), #FFFFFF' };
  const CRAYON = { blue: '#6FA3E6', pink: '#F08CA8', yellow: '#F2C83A', green: '#8DAA6B', dots: '#2F6FD6' };
  const BASE = { cake: '#F7E3B5', cakeEdge: '#D9A21B', plate: '#8A6A52', sprk: '0' };
  const HATS = {
    blue: { fill: '#A9C6EC', stroke: '#6F9BD6', dot1: '#FFFFFF', dot2: '#F9DC5C', dot3: '#FFFFFF', pom: '#F9DC5C', icing: '#F4A77E', icing2: '#F4A77E', ...BASE },
    pink: { fill: '#F6A6BB', stroke: '#E0869F', dot1: '#FFFFFF', dot2: '#F9DC5C', dot3: '#FFFFFF', pom: '#F9DC5C', icing: '#8FCFB4', icing2: '#8FCFB4', ...BASE },
    yellow: { fill: '#F9DC5C', stroke: '#E3BE2B', dot1: '#FFFFFF', dot2: '#E8674A', dot3: '#FFFFFF', pom: '#E8674A', icing: '#A99BE0', icing2: '#A99BE0', ...BASE },
    green: { fill: '#B5C99A', stroke: '#87986A', dot1: '#FFFFFF', dot2: '#F9DC5C', dot3: '#FFFFFF', pom: '#F9DC5C', icing: '#F0919E', icing2: '#F0919E', ...BASE },
    dots: { fill: '#FFFFFF', stroke: '#F4BE3C', dot1: '#E8483F', dot2: '#2F6FD6', dot3: '#F6C453', pom: '#E8483F', icing: '#F4BE3C', icing2: '#FFFFFF', cake: '#FFFFFF', cakeEdge: '#F4BE3C', plate: '#F4BE3C', sprk: '1' }
  };
  const DOT_COLORS = ['#E8483F', '#2F6FD6', '#F6C453', '#4CAF6A', '#F28C28'];
  const DEFAULT_ITEMS = [
    { id: 'thread', label: '실타래', meaning: '오래오래 건강하게', on: true },
    { id: 'stetho', label: '청진기', meaning: '의사 선생님', on: true },
    { id: 'mic', label: '마이크', meaning: '무대 위의 스타', on: true },
    { id: 'gavel', label: '판사봉', meaning: '법조인', on: true },
    { id: 'money', label: '돈', meaning: '넉넉한 부자', on: true },
    { id: 'pencil', label: '연필', meaning: '공부 잘하는 학자', on: true },
    { id: 'ball', label: '축구공', meaning: '운동선수', on: false }
  ];
  const ICONS = {
    thread: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M6.5 9l9 9M9 6.5l9 9M5 13l6 6',
    stetho: 'M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2M18 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
    mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M6 11a6 6 0 0 0 12 0M12 17v4',
    gavel: 'M10 4l6 6M7 7l6 6M8.5 5.5l-3 3M14.5 11.5l-3 3M13 10l7 7M4 20h9',
    money: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
    pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
    ball: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8l4 3-1.5 4.5h-5L8 11zM12 3v5M20.5 9.5L16 11M17.5 19l-3-3.500M6.5 19l3-3.500M3.500 9.500L8 11',
    custom: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.500-4-6-3-4 0M12 7c1.500-4 6-3 4 0'
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const qs = (k) => new URLSearchParams(location.search).get(k) || '';

  // 이름 뒤에 '이'를 붙일지: 받침이 있으면 붙여요 (도원 -> 도원이, 지우 -> 지우)
  function nameI(name) {
    const n = (name || '').trim();
    if (!n) return '우리 아기';
    const code = n.charCodeAt(n.length - 1);
    if (code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0) return n + '이';
    return n;
  }

  function applyTheme(theme) {
    const t = THEMES[theme] ? theme : 'yellow';
    const c = THEMES[t];
    const st = document.documentElement.style;
    Object.keys(c).forEach((k) => st.setProperty('--' + k, c[k]));
    document.querySelectorAll('.dots-layer').forEach((el) => el.remove());
    if (t === 'dots') document.querySelectorAll('.page').forEach((p, i) => p.prepend(dotsLayer(p, 11 + i * 7)));
    return t;
  }

  // 흩뿌린 땡땡이: 칸마다 하나씩 두되 자리, 크기, 색을 조금씩 흔들어요
  function dotsLayer(page, seed) {
    let s = seed || 1;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const w = page.clientWidth || 390;
    const h = Math.max(page.scrollHeight, 844);
    const cell = 78;
    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    const el = document.createElement('div');
    el.className = 'dots-layer';
    el.setAttribute('aria-hidden', 'true');
    const grid = [];
    let html = '';
    for (let r = 0; r < rows; r++) {
      grid.push([]);
      for (let q = 0; q < cols; q++) {
        const left = q > 0 ? grid[r][q - 1] : null;
        const up = r > 0 ? grid[r - 1][q] : null;
        let ci = Math.floor(rnd() * 5);
        while ((left && left.ci === ci) || (up && up.ci === ci)) ci = (ci + 1) % 5;
        const sizes = [8, 10, 12, 14, 18, 22];
        let size = sizes[Math.floor(rnd() * sizes.length)];
        if (left && left.size === size) size = sizes[(sizes.indexOf(size) + 2) % sizes.length];
        grid[r].push({ ci: ci, size: size });
        const x = q * cell + (r % 2 ? cell * 0.5 : 0) + 8 + rnd() * (cell - 38);
        const y = r * cell + 8 + rnd() * (cell - 38);
        if (rnd() < 0.12) continue;
        html += '<i style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;width:' + size + 'px;height:' + size + 'px;background:' + DOT_COLORS[ci] + '"></i>';
      }
    }
    el.innerHTML = html;
    return el;
  }

  // 크레파스 필터와 땡땡이 숫자 무늬: 페이지에 한 번만 넣어요
  function injectDefs() {
    if (document.getElementById('bd-defs')) return;
    const d = document.createElement('div');
    d.innerHTML = `<svg id="bd-defs" aria-hidden="true" width="0" height="0" style="position:absolute"><defs><filter id="crayon" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="warp"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" result="wobbly"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="8" result="grain"></feTurbulence><feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.9 1.65" result="grainA"></feColorMatrix><feComposite in="wobbly" in2="grainA" operator="in"></feComposite></filter><pattern id="dotOne" patternUnits="userSpaceOnUse" x="0" y="0" width="342" height="410"><rect width="342" height="410" fill="#FFFFFF"></rect><circle cx="190" cy="60" r="8" fill="#E8483F"></circle><circle cx="216" cy="92" r="6" fill="#F6C453"></circle><circle cx="196" cy="128" r="7" fill="#F28C28"></circle><circle cx="218" cy="160" r="8" fill="#2F6FD6"></circle><circle cx="188" cy="186" r="6" fill="#4CAF6A"></circle><circle cx="212" cy="222" r="7" fill="#2F6FD6"></circle><circle cx="192" cy="258" r="8" fill="#4CAF6A"></circle><circle cx="218" cy="292" r="6" fill="#E8483F"></circle><circle cx="196" cy="326" r="7" fill="#F6C453"></circle><circle cx="214" cy="352" r="6" fill="#F28C28"></circle><circle cx="150" cy="92" r="7" fill="#F6C453"></circle><circle cx="172" cy="64" r="6" fill="#F28C28"></circle><circle cx="140" cy="388" r="7" fill="#2F6FD6"></circle><circle cx="172" cy="380" r="6" fill="#4CAF6A"></circle><circle cx="204" cy="394" r="6" fill="#E8483F"></circle><circle cx="238" cy="390" r="7" fill="#4CAF6A"></circle><circle cx="264" cy="379" r="6" fill="#E8483F"></circle><circle cx="288" cy="392" r="6" fill="#F6C453"></circle></pattern></defs></svg>`;
    document.body.prepend(d.firstChild);
  }

  // 큰 숫자 1 + (아기 얼굴 + 고깔) + 케이크
  function heroHTML(opts) {
    const t = THEMES[opts.theme] ? opts.theme : 'yellow';
    const h = HATS[t];
    const main = t === 'dots' ? 'url(#dotOne)' : CRAYON[t];
    const edge = t === 'dots' ? '#F4BE3C' : 'none';
    const candle = CRAYON[t];
    const w = opts.width || 250;
    const baby = opts.baby !== false;
    const face = !baby ? '' : opts.photo
      ? `<img src="${esc(opts.photo)}" alt="아기 사진" style="position:absolute;left:9%;top:45.5%;width:52%;height:54.5%;object-fit:cover;border-radius:48% 48% 38% 38%;display:block">`
      : `<div aria-hidden="true" style="position:absolute;left:9%;top:45.5%;width:52%;height:54.5%;border-radius:48% 48% 38% 38%;background:#F6EBDD;border:2px dashed #CDBFAE;display:flex;align-items:center;justify-content:center;font-size:12px;color:#8A7B68;padding-top:18%">아기 사진</div>`;
    const hat = !baby ? '' : `<g transform="translate(-10 12) rotate(-4 122 196)">
<path d="M122 92L172 196Q122 212 72 196Z" fill="${h.fill}" stroke="${h.stroke}" stroke-width="4"></path>
<circle cx="122" cy="130" r="7" fill="${h.dot1}"></circle><circle cx="104" cy="160" r="7" fill="${h.dot2}"></circle><circle cx="136" cy="162" r="7" fill="${h.dot3}"></circle><circle cx="92" cy="188" r="6" fill="${h.dot3}"></circle><circle cx="122" cy="192" r="6" fill="${h.dot1}"></circle><circle cx="152" cy="188" r="6" fill="${h.dot2}"></circle>
<circle cx="122" cy="84" r="14" fill="${h.pom}"></circle>
</g>`;
    const hatUnder = !baby ? '' : `<path d="M122 92L172 196Q122 212 72 196Z" transform="translate(-10 12) rotate(-4 122 196)"></path><circle cx="122" cy="84" r="14" transform="translate(-10 12) rotate(-4 122 196)"></circle>`;
    return `<div class="hero" style="width:${w}px;height:${Math.round(w * 1.2)}px">
<svg aria-hidden="true" viewBox="0 0 342 410" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible">
<g filter="url(#crayon)" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M132 104L204 34V382" stroke="${edge}" stroke-width="68"></path>
<path d="M122 386H292" stroke="${edge}" stroke-width="56"></path>
<path d="M132 104L204 34V382" stroke="${main}" stroke-width="58"></path>
<path d="M122 386H292" stroke="${main}" stroke-width="46"></path>
<path d="M30 60l10 10M40 60l-10 10M300 120l12 4M306 112l0 18M22 150q8-10 16 0t16 0" stroke="#F4C542" stroke-width="5"></path>
<path d="M286 40q8 10 16 0M60 20l4 12M278 200l10-8" stroke="#E8674A" stroke-width="5"></path>
</g>
</svg>
${face}
<svg aria-hidden="true" viewBox="0 0 342 410" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none">
<g fill="#FFFFFF">${hatUnder}<rect x="226" y="314" width="104" height="84" rx="8"></rect></g>
<g filter="url(#crayon)" stroke-linecap="round" stroke-linejoin="round">
${hat}
<path d="M214 400H338" fill="none" stroke="${h.plate}" stroke-width="7"></path>
<path d="M278 318V284" fill="none" stroke="${candle}" stroke-width="8"></path>
<path d="M278 272q-8-11 0-20q8 9 0 20z" fill="#F4A12E" stroke="#F4A12E" stroke-width="3"></path>
<path d="M251 304q1-9-5-16M305 304q-1-9 5-16" fill="none" stroke="#8C3B2E" stroke-width="2.2"></path>
<circle cx="251" cy="310" r="8" fill="#D9483F"></circle><circle cx="305" cy="310" r="8" fill="#D9483F"></circle>
<circle cx="248" cy="307" r="2" fill="#FFFFFF" opacity="0.85"></circle><circle cx="302" cy="307" r="2" fill="#FFFFFF" opacity="0.85"></circle>
<rect x="232" y="322" width="92" height="70" rx="6" fill="${h.cake}" stroke="${h.cakeEdge}" stroke-width="4"></rect>
<g opacity="${h.sprk}"><circle cx="249" cy="368" r="3.4" fill="#E8483F"></circle><circle cx="264" cy="373" r="3.4" fill="#F6C453"></circle><circle cx="278" cy="366" r="3.4" fill="#F28C28"></circle><circle cx="293" cy="373" r="3.4" fill="#2F6FD6"></circle><circle cx="308" cy="368" r="3.4" fill="#4CAF6A"></circle></g>
<path d="M233 338q15 22 30 0q15 22 30 0q15 22 30 0" fill="none" stroke="${h.icing}" stroke-width="8"></path>
<path d="M233 338q15 22 30 0q15 22 30 0q15 22 30 0" fill="none" stroke="${h.icing2}" stroke-width="3.5"></path>
<circle cx="263" cy="338" r="4" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2"></circle><circle cx="293" cy="338" r="4" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2"></circle>
<circle cx="234" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="245" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="256" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="267" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="278" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="289" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="300" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="311" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="322" cy="390" r="6.5" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle>
<circle cx="236" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="246.5" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="257" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="267.5" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="278" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="288.5" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="299" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="309.5" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle><circle cx="320" cy="322" r="6" fill="${h.icing2}" stroke="${h.icing}" stroke-width="2.5"></circle>
</g>
</svg>
</div>`;
  }

  function iconSVG(id, size) {
    const d = ICONS[id] || ICONS.custom;
    const z = size || 24;
    return `<svg aria-hidden="true" viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"></path></svg>`;
  }

  // 사진을 작게 줄여서 글자(data URL)로 바꿔요
  function resizeImage(file, max) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k);
        cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        resolve(cv.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  function topLine(birth) {
    const p = (birth || '').split('-');
    const y = parseInt(p[0], 10);
    const m = parseInt(p[1], 10);
    const ok = p.length === 3 && y > 1900 && m >= 1 && m <= 12;
    return { year: ok ? String(y + 1) : '', month: ok ? MONTHS[m - 1] : '' };
  }
  function whenWhere(ev) {
    const out = [];
    const p = ((ev && ev.date) || '').split('-').map((x) => parseInt(x, 10));
    if (p.length === 3 && p[0] > 1900) {
      const d = new Date(p[0], p[1] - 1, p[2]);
      let s = p[0] + '년 ' + p[1] + '월 ' + p[2] + '일 ' + ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일';
      const t = ((ev && ev.time) || '').split(':').map((x) => parseInt(x, 10));
      if (t.length >= 2 && !isNaN(t[0])) {
        const hh = t[0];
        const ampm = hh === 12 ? '낮' : hh < 12 ? '오전' : '오후';
        const h12 = hh % 12 === 0 ? 12 : hh % 12;
        s += ' ' + ampm + ' ' + h12 + '시' + (t[1] ? ' ' + t[1] + '분' : '');
      }
      out.push(s);
    }
    if (ev && ev.place) out.push(ev.place);
    return out.join(' · ');
  }

  // 손님 기기에 남겨 두는 것: 내 번호표와 이름
  const local = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function voterId() {
    let v = local.get('bd_voter');
    if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); local.set('bd_voter', v); }
    return v;
  }
  const backLink = (code) => `<a class="back" href="g.html?c=${esc(encodeURIComponent(code))}"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"></path></svg>처음으로</a>`;
  const notFound = (msg) => `<div class="stack center" style="margin-top:36vh;gap:10px"><h1 style="font-size:22px">초대장을 찾지 못했어요</h1><p class="sub">${esc(msg)}</p></div>`;

  window.BD = { local, voterId, backLink, notFound, THEMES, THEME_NAMES, SWATCH, DEFAULT_ITEMS, esc, $, qs, nameI, applyTheme, injectDefs, heroHTML, iconSVG, resizeImage, topLine, whenWhere };
})();
