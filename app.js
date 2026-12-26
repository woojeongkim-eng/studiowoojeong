(() => {
  const $ = s => document.querySelector(s), W = window.WORKS;
  const LABEL = { model: 'Model', photo: 'Photo', video: 'Video', ai: 'AI' }, PER = { model: 2, photo: 3, ai: 3, video: 1 };
  const src = (n, s) => `media/${n}-${s}.webp`, mod = (a, n) => ((a % n) + n) % n;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const stage = $('#stage'), world = $('#world'), lines = $('#lines'), list = $('#list'), work = $('#work');
  let filter = 'all', tiles = [], step = 1;

  // Spread each work's pictures out so neighbours on the canvas come from different shoots.
  function build() {
    const q = W.filter(w => filter === 'all' || w.type === filter).map(w => {
      const cover = w.media.find(m => m[0] === w.cover) || w.media[0];
      const rest = w.media.filter(m => m !== cover), k = (filter === 'all' ? PER[w.type] : PER[w.type] * 2) - 1;
      const pick = Array.from({ length: Math.min(k, rest.length) }, (_, i) => rest[Math.floor(i * rest.length / k)] || rest[i]);
      return [cover, ...pick].map(m => ({ w, m }));
    });
    // Per type: list every pick (covers first), then merge the types evenly so no row is all one kind.
    const all = [];
    ['photo', 'model', 'video', 'ai'].forEach((t, ti) => {
      const g = q.filter(a => a[0].w.type === t), flat = [];
      for (let r = 0; g.some(a => a[r]); r++) g.forEach(a => a[r] && flat.push(a[r]));
      flat.forEach((o, i) => all.push({ o, at: (i + .2 + ti * .2) / flat.length }));
    });
    tiles = all.sort((a, b) => a.at - b.at).map(e => e.o);
    // Row offset that keeps repeats of the same tile as far apart as possible.
    const n = tiles.length; let best = 0;
    for (let s = 2; s < n; s++) {
      let d = n; for (let y = 1; y < 16; y++) { const x = mod(s * y, n); d = Math.min(d, Math.hypot(Math.min(x, n - x), y)); }
      if (d > best) { best = d; step = s; }
    }
  }

  // ---------- canvas ----------
  let S = 240, x = 0, y = 0, vx = 0, vy = 0, range = '', live = new Map(), raf = 0;
  const size = () => { S = innerWidth < 700 ? 168 : Math.max(220, Math.min(300, innerWidth / 6)); lines.style.backgroundSize = `${S}px ${S}px`; clear(); draw(); };
  const clear = () => { world.textContent = ''; live.clear(); range = ''; };

  function cell(cx, cy) {
    const { w, m } = tiles[mod(cx + cy * step, tiles.length)], [n, iw, ih, vid] = m;
    const el = document.createElement('div'); el.className = 'cell';
    el.style.cssText = `left:${cx * S}px;top:${cy * S}px;width:${S}px;height:${S}px`;
    const box = S * (.6 + .12 * mod(cx * 7 + cy * 3, 3) / 2), k = Math.min(box / ih, box / iw);
    const a = document.createElement('a'); a.className = 'tile'; a.href = '#/' + w.id; a.draggable = false; a.tabIndex = -1;
    a.innerHTML = `<span class="pic" style="width:${iw * k}px;height:${ih * k}px"><img alt="" draggable="false" src="${src(n, 's')}"></span><span class="cap"></span>`;
    a.lastChild.textContent = w.title; a.lastChild.style.width = (S + iw * k) / 2 - 12 + 'px'; a.setAttribute('aria-label', w.title);
    if (vid && matchMedia('(hover:hover)').matches) {
      a.onmouseenter = () => { const v = Object.assign(document.createElement('video'), { src: `media/${n}.mp4`, muted: true, loop: true, playsInline: true }); a.firstChild.append(v); v.play().catch(() => {}); };
      a.onmouseleave = () => a.querySelector('video')?.remove();
    }
    el.append(a); return el;
  }
  function draw() {
    world.style.transform = `translate3d(${-x}px,${-y}px,0)`; lines.style.backgroundPosition = `${-x}px ${-y}px`;
    const x0 = Math.floor(x / S), y0 = Math.floor(y / S), x1 = Math.floor((x + stage.clientWidth) / S), y1 = Math.floor((y + stage.clientHeight) / S);
    const r = [x0, y0, x1, y1].join(); if (r === range) return; range = r;
    const keep = new Set();
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const k = cx + ',' + cy; keep.add(k);
      if (!live.has(k)) { const c = cell(cx, cy); live.set(k, c); world.append(c); }
    }
    live.forEach((c, k) => { if (!keep.has(k)) { c.remove(); live.delete(k); } });
  }
  const move = (dx, dy) => { x += dx; y += dy; if (Math.hypot(x - sx0, y - sy0) > 160) $('#hint').classList.add('off'); draw(); };
  let sx0 = 0, sy0 = 0;
  function glide() { cancelAnimationFrame(raf); let t = performance.now(); (function f(now) {
    const dt = Math.min(40, Math.max(1, now - t)); t = now; move(vx * dt, vy * dt); const d = Math.pow(.9955, dt); vx *= d; vy *= d;
    if (Math.hypot(vx, vy) > .012) raf = requestAnimationFrame(f); })(t); }

  let p = null, dragged = false;
  stage.addEventListener('pointerdown', e => { if (e.button) return; cancelAnimationFrame(raf); vx = vy = 0; dragged = false; p = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, t: e.timeStamp }; });
  addEventListener('pointermove', e => {
    if (!p || e.pointerId !== p.id) return;
    if (!dragged) { if (Math.hypot(e.clientX - p.ox, e.clientY - p.oy) < 6) return; dragged = true; stage.setPointerCapture(p.id); stage.classList.add('drag'); }
    const dx = p.x - e.clientX, dy = p.y - e.clientY, dt = Math.max(1, e.timeStamp - p.t);
    vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4; p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp; move(dx, dy);
  });
  const up = e => { if (!p || e.pointerId !== p.id) return; if (e.timeStamp - p.t > 90 || calm) vx = vy = 0; const v = Math.hypot(vx, vy), m = Math.min(1, 2.4 / (v || 1)); vx *= m; vy *= m; p = null; stage.classList.remove('drag'); if (dragged) glide(); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  stage.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(raf); const k = e.deltaMode ? 24 : 1; e.shiftKey && !e.deltaX ? move(e.deltaY * k, 0) : move(e.deltaX * k, e.deltaY * k); }, { passive: false });
  stage.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); vx = d[0] * 1.1; vy = d[1] * 1.1; calm ? move(d[0] * S, d[1] * S) : glide(); });
  addEventListener('resize', size);

  // ---------- list ----------
  function drawList() {
    list.innerHTML = ''; ['ai', 'model', 'photo', 'video'].forEach(t => {
      const a = W.filter(w => w.type === t && (filter === 'all' || filter === t)); if (!a.length) return;
      const h = document.createElement('h2'); h.textContent = LABEL[t]; list.append(h);
      a.forEach(w => { const r = document.createElement('a'); r.className = 'row'; r.href = '#/' + w.id;
        r.innerHTML = `<img alt="" loading="lazy" src="${src(w.cover, 's')}"><b></b><span class="r"></span><span></span>`;
        r.children[1].textContent = w.title; r.children[2].textContent = w.role; r.children[3].textContent = w.media.length > 1 ? w.media.length : ''; list.append(r); });
    });
  }
  let listing = false;
  $('#view').onclick = e => { listing = !listing; e.target.textContent = listing ? 'Canvas' : 'List'; e.target.setAttribute('aria-pressed', listing); if (location.hash.length > 2) location.hash = '#/'; show(); };
  document.querySelectorAll('.filters button').forEach(b => b.onclick = () => {
    filter = b.dataset.f; document.querySelectorAll('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b));
    cancelAnimationFrame(raf); build(); clear(); draw(); drawList(); list.scrollTop = 0; if (location.hash.length > 2) location.hash = '#/';
  });

  // ---------- one work ----------
  let io, from = null;
  function open(w) {
    const same = W.filter(o => o.type === w.type), next = same[(same.indexOf(w) + 1) % same.length];
    work.innerHTML = `<div class="back"><a href="#/">← Archive</a><span>${LABEL[w.type]}</span></div>
      <header class="whead"><h1></h1><p></p></header><div class="rows"></div><a class="wnav" style="display:block" href="#/${next.id}"><small>Next</small></a>`;
    work.querySelector('h1').textContent = w.title; work.querySelector('.whead p').textContent = w.desc; work.querySelector('.wnav').append(next.title);
    const box = work.querySelector('.rows'); if (w.media.length === 1) box.classList.add('single');
    const H = innerWidth < 700 ? 210 : Math.min(460, innerWidth * .3);
    w.media.forEach(([n, iw, ih, vid], i) => {
      const f = document.createElement('figure'), r = iw / ih; f.style.cssText = `flex:${r} 1 ${r * H}px;aspect-ratio:${iw}/${ih};max-width:${r * H * 1.6}px`;
      if (vid) { const v = Object.assign(document.createElement('video'), { poster: src(n, 'l'), muted: true, loop: true, playsInline: true, controls: true, preload: 'none' }); v.dataset.src = `media/${n}.mp4`; f.append(v); }
      else { const im = new Image(iw, ih); im.loading = i < 4 ? 'eager' : 'lazy'; im.decoding = 'async'; im.alt = `${w.title} ${i + 1}`; im.src = src(n, 'l'); f.append(im); }
      box.append(f);
    });
    io?.disconnect(); io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (on) { if (!v.src) v.src = v.dataset.src; if (!calm) v.play().catch(() => {}); } else v.pause(); }), { root: work, threshold: .35 });
    work.querySelectorAll('video').forEach(v => io.observe(v));
    work.scrollTop = 0; document.title = w.title + ' · Studio Woojeong';
  }
  function show() {
    const w = W.find(o => o.id === location.hash.slice(2)), was = !work.hidden;
    if (w) { if (!was) from = document.activeElement; open(w); }
    work.hidden = !w; list.hidden = !!w || !listing; stage.inert = !!w || listing;
    if (w) work.focus({ preventScroll: true }); else { io?.disconnect(); if (was) { work.innerHTML = ''; from?.isConnected && from.focus?.({ preventScroll: true }); } document.title = 'Studio Woojeong'; }
    panel('archive');
  }
  addEventListener('hashchange', show);

  // ---------- dock ----------
  const sheet = $('#sheet'); let openP = 'archive';
  function panel(k) {
    openP = k; const on = k !== 'archive'; sheet.classList.toggle('open', on); sheet.inert = !on;
    if (on) ['about', 'contact'].forEach(i => $('#' + i).hidden = i !== k);
    document.querySelectorAll('.dock nav button').forEach(b => { const c = b.dataset.p === k; b.setAttribute('aria-current', c); if (b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', c); });
  }
  document.querySelectorAll('.dock nav button').forEach(b => b.onclick = () => { const k = b.dataset.p; if (k === 'archive') { location.hash.length > 2 ? location.hash = '#/' : panel(k); } else panel(openP === k ? 'archive' : k); });
  addEventListener('pointerdown', e => { if (openP !== 'archive' && !e.target.closest('.dock')) panel('archive'); });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (openP !== 'archive') panel('archive'); else if (!work.hidden) location.hash = '#/'; });
  $('#copy').onclick = async e => { try { await navigator.clipboard.writeText('cocoship__@naver.com'); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Select to copy'; } setTimeout(() => e.target.textContent = 'Copy', 1800); };
  const tick = () => $('#time').textContent = 'Seoul ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' }); tick(); setInterval(tick, 10000);

  build(); size(); x = sx0 = S * .5; y = sy0 = 0; draw(); drawList(); show();

  // ---------- loading ----------
  const root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms));
  if (root.classList.contains('intro')) (async () => {
    const loader = $('#loader'), deck = $('#deck'), N = 40; let skip = false;
    const stop = () => skip = true; loader.onclick = stop; addEventListener('keydown', stop, { once: true });
    // Canvas order, so the pile previews what is about to be dealt; the front tiles land on top.
    const pics = [...new Set(tiles.map(t => t.m[0]))].slice(0, N).reverse();
    const ready = im => im.decode().catch(() => {}), cards = pics.map(n => Object.assign(new Image(), { alt: '', src: src(n, 's') }));
    const near = [...world.querySelectorAll('img')], all = [...cards, ...near]; let done = 0; all.forEach(i => ready(i).then(() => done++));
    const t0 = performance.now(), MIN = 2300, MAX = 7000; let shown = 0, dealt = 0;
    while (!skip && shown < 100) {
      const e = performance.now() - t0; shown = e > MAX ? 100 : Math.floor(Math.min(e / MIN, done / all.length) * 100);
      $('#count').textContent = shown;
      while (dealt < cards.length && Math.pow(shown / 97, 1.7) >= (dealt + .5) / cards.length) { // starts slow, ends in a flurry
        const im = cards[dealt], a = (dealt * 47 % 29) - 14, dx = (dealt * 29 % 57) - 28, dy = (dealt * 37 % 47) - 23; deck.append(im); dealt++;
        im.style.transform = `translate(${dx}px,${dy}px) rotate(${a}deg)`;
        im.animate([{ transform: `translate(${dx + a * 9}px,${dy + 110}px) rotate(${a * 2.2}deg) scale(.9)`, opacity: 0 }, { opacity: 1, offset: .18 }, { transform: im.style.transform }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
      }
      await wait(16);
    }
    if (!skip) await wait(380);
    root.classList.add('deal');
    const box = stage.getBoundingClientRect(), mx = innerWidth / 2, my = innerHeight / 2, W0 = innerWidth < 700 ? 158 : 210;
    const ts = [...world.querySelectorAll('.tile')].map(t => { const b = t.firstChild.getBoundingClientRect(); return { t, b, d: Math.hypot(b.x + b.width / 2 - mx, b.y + b.height / 2 - my) }; }).sort((p, q) => p.d - q.d);
    if (!skip) ts.forEach(({ t, b }, i) => {
      const r = (i * 47 % 29) - 14, ox = (i * 29 % 57) - 28, oy = (i * 37 % 47) - 23, k = W0 / b.width, o = { duration: 1050, delay: i * 26, easing: 'cubic-bezier(.6,0,.12,1)', fill: 'backwards' };
      t.style.zIndex = 99 - i; t.firstChild.animate([{ transform: `translate(${mx - b.x - b.width / 2 + ox}px,${my - b.y - b.height / 2 + oy}px) rotate(${r}deg) scale(${k})` }, { transform: 'none' }], o);
      t.lastChild.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], o);
    });
    loader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: skip ? 1 : 260, fill: 'forwards' });
    await wait(skip ? 0 : 520); root.classList.remove('intro', 'deal'); loader.remove();
  })();
})();
