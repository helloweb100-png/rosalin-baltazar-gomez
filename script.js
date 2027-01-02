/* =====================================================================
   Lic. Rosalin Baltazar Gómez · Abogada — «El expediente que se equilibra»
   JS vanilla + canvas 2D. anime.js (CDN) solo como mejora opcional.
   Principio: el contenido es visible por defecto; todo estado oculto
   vive bajo la clase `js` y siempre tiene respaldo.
   ===================================================================== */

// ÚNICA constante de WhatsApp (código de país + número, solo dígitos)
const WHATSAPP_NUMERO = '526646784254';

(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(pointer: fine)').matches;
  const easeInOut = (k) => (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  const loader = $('#cargador');
  let loaderDone = false;
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (loader) loader.classList.add('abre', 'hecho');
    document.body.classList.add('listo');
  }

  try {
    root.classList.add('js');
    init();
  } catch (err) {
    // Si algo falla, la página queda en su versión estática y visible
    root.classList.remove('js');
    finishLoader();
    if (window.console) console.error(err);
  }

  function init() {
    /* ---------------------------- WhatsApp ---------------------------- */
    const DEFAULT_MSG = 'Hola Lic. Rosalin, vi su página web y quiero platicar mi caso.';
    const waURL = (msg) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
    $$('a[data-wa]').forEach((a) => {
      if (!WHATSAPP_NUMERO) {
        if (a.id === 'wa-float' || a.closest('.menu') || a.classList.contains('btn')) a.classList.add('wa-off');
        return;
      }
      a.href = waURL(a.dataset.wa || DEFAULT_MSG);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const waBubble = $('#wa-bubble');
    if (WHATSAPP_NUMERO && waBubble) {
      setTimeout(() => { waBubble.classList.add('show'); setTimeout(() => waBubble.classList.remove('show'), 5000); }, 6000);
    } else if (waBubble) waBubble.classList.add('wa-off');

    /* ----------------------------- Cargador --------------------------- */
    (function runLoader() {
      if (!loader) { document.body.classList.add('listo'); return; }
      const pct = $('#cargador-pct');
      const ring = $('#cargador-ring');
      const D = RM ? 250 : 1250;
      let opened = false;
      const render = (v) => {
        if (pct) pct.textContent = String(Math.round(v * 100)).padStart(3, '0');
        if (ring) ring.style.strokeDashoffset = String(100 - v * 100);
      };
      const open = () => {
        if (opened) return;
        opened = true;
        render(1);
        loader.classList.add('abre');
        setTimeout(() => document.body.classList.add('listo'), 120);
        setTimeout(finishLoader, RM ? 60 : 850);
      };
      if (window.anime && !RM) {
        const o = { v: 0 };
        window.anime({ targets: o, v: 1, duration: D, easing: 'easeInOutCubic', update: () => render(o.v), complete: open });
      } else {
        const t0 = performance.now();
        const step = (now) => {
          const k = clamp((now - t0) / D);
          render(easeInOut(k));
          if (k < 1) requestAnimationFrame(step); else open();
        };
        requestAnimationFrame(step);
      }
      setTimeout(finishLoader, 2200); // tope duro
    })();

    /* ------------------------ Menú móvil y encabezado ------------------ */
    const hdr = $('#hdr');
    const burger = $('#burger');
    const menu = $('#menu');
    if (menu) menu.removeAttribute('hidden');
    const setMenu = (open) => {
      if (!burger || !menu) return;
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    if (burger) burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    if (menu) $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (innerWidth >= 1024) setMenu(false); });

    /* ------------------------- Revelados ------------------------------- */
    const revealEls = Array.from(new Set($$('[data-reveal],.img-reveal')));
    revealEls.forEach((el) => el.style.setProperty('--dl', (el.dataset.delay || 0) + 'ms'));
    const show = (el) => el.classList.add('is-in');
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach((el) => io.observe(el));
    } else revealEls.forEach(show);
    // Respaldo por geometría: nada se queda oculto
    function sweep() {
      const vh = window.innerHeight;
      revealEls.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) show(el);
      });
    }

    /* ---------------- Preparación de textos (manifiesto, pie) ---------- */
    const words = [];
    const mtxt = $('#mtxt');
    if (mtxt) {
      const wrap = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((tok) => {
              if (!tok) return;
              if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
              const s = document.createElement('span');
              s.className = 'w'; s.textContent = tok; words.push(s); frag.appendChild(s);
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1) wrap(n);
        });
      };
      wrap(mtxt);
    }
    const footName = $('#foot-name');
    if (footName) {
      const inner = footName.firstElementChild;
      const txt = inner ? inner.textContent : footName.textContent;
      if (inner) {
        inner.classList.add('split');
        inner.textContent = '';
        Array.from(txt).forEach((c, i) => {
          const s = document.createElement('span');
          s.className = 'ch'; s.style.setProperty('--ci', i); s.textContent = c; s.setAttribute('aria-hidden', 'true');
          inner.appendChild(s);
        });
      }
    }

    /* -------------------------- Elementos clave ------------------------ */
    const sec = {
      hero: $('#inicio'), manifiesto: $('#manifiesto'), servicios: $('#servicios'),
      balanza: $('#balanza'), despacho: $('#despacho')
    };
    const mend = $('#mend');
    const rail = $('#svc-rail');
    const dots = $$('#svc-dots li');
    const bz = {
      stage: $('#bz-stage'), beam: $('#bz-beam'), l: $('#bz-pl-l'), r: $('#bz-pl-r'), ruby: $('#bz-ruby'),
      pesa: $$('#bz-pesa li'), gana: $$('#bz-gana li'), wrap: $('.bz-svgw'), p: RM ? 1 : 0, vis: false, burst: false
    };
    const pasos = $('#pasos');
    const pasoEls = $$('.paso');
    const parImgs = $$('.par-img');
    const navLinks = $$('.nav a');
    const navSecs = navLinks.map((a) => $(a.getAttribute('href')));
    const progreso = $('#progreso');

    /* ----------------------------- Riel servicios ---------------------- */
    const railMQ = window.matchMedia('(min-width:1024px) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    function layoutRail() {
      const s = sec.servicios;
      if (!s || !rail) return;
      if (!railMQ.matches) { s.style.height = ''; s.style.removeProperty('--max'); return; }
      const max = Math.max(0, rail.scrollWidth - window.innerWidth);
      s.style.setProperty('--max', String(max));
      s.style.height = (window.innerHeight + max) + 'px';
    }

    /* ------------------------------- Balanza --------------------------- */
    const PESA_AT = [.20, .35, .50, .65], GANA_AT = [.30, .45, .60, .75];
    function renderBalanza(t) {
      if (!bz.beam) return;
      const p = bz.p;
      const k = clamp((p - .15) / .67);
      const ang = RM ? 0 : -14 * (1 - easeOutBack(k)) + Math.sin(t / 900) * .5;
      const th = ang * Math.PI / 180, L = 300;
      const lx = 400 - L * Math.cos(th), ly = 90 - L * Math.sin(th);
      const rx = 400 + L * Math.cos(th), ry = 90 + L * Math.sin(th);
      bz.beam.setAttribute('transform', `rotate(${ang.toFixed(3)} 400 90)`);
      bz.l.setAttribute('transform', `translate(${lx.toFixed(2)} ${ly.toFixed(2)})`);
      bz.r.setAttribute('transform', `translate(${rx.toFixed(2)} ${ry.toFixed(2)})`);
      if (bz.ruby) bz.ruby.style.opacity = String(clamp(1 - k * 1.1));
    }
    function updateBalanzaLists(p) {
      bz.pesa.forEach((li, i) => li.classList.toggle('off', p >= PESA_AT[i]));
      bz.gana.forEach((li, i) => li.classList.toggle('on', p >= GANA_AT[i]));
      const balanced = p >= .85;
      if (bz.stage) bz.stage.classList.toggle('is-balanced', balanced);
      if (balanced && !bz.burst) { bz.burst = true; sparkBurst(); }
    }
    function sparkBurst() {
      if (!window.anime || RM || !bz.wrap) return;
      for (let i = 0; i < 14; i++) {
        const d = document.createElement('i');
        d.setAttribute('aria-hidden', 'true');
        d.style.cssText = 'position:absolute;left:50%;top:17.3%;width:8px;height:8px;margin:-4px;border-radius:50%;background:#E8CF8E;box-shadow:0 0 10px #C9A24A;pointer-events:none;opacity:0';
        bz.wrap.appendChild(d);
        const a = (Math.PI * 2 * i) / 14, dist = 90 + Math.random() * 110;
        window.anime({ targets: d, translateX: Math.cos(a) * dist, translateY: Math.sin(a) * dist, opacity: [{ value: 1, duration: 80 }, { value: 0, duration: 900 }], scale: [1, .2], duration: 1000, easing: 'easeOutCubic', complete: () => d.remove() });
      }
    }
    if (RM) { updateBalanzaLists(1); renderBalanza(0); }
    if ('IntersectionObserver' in window && sec.balanza) {
      new IntersectionObserver((e) => { bz.vis = e[0].isIntersecting; }, { threshold: 0 }).observe(sec.balanza);
    } else bz.vis = true;

    /* ------------------------ Scrub por scroll (rAF) ------------------- */
    const state = { dirty: true, y: window.scrollY, lastY: window.scrollY, vel: 0, hdrLast: window.scrollY };
    const lastP = new Map();
    const doneRM = () => {
      if (mend || sec.manifiesto) sec.manifiesto && sec.manifiesto.classList.add('done');
      words.forEach((w) => w.style.setProperty('--t', '1'));
      pasoEls.forEach((p) => p.classList.add('on'));
      dots.forEach((d, i) => d.classList.toggle('on', i === 0));
    };
    if (RM) doneRM();

    function readPin(el) {
      const r = el.getBoundingClientRect();
      const h = r.height - window.innerHeight;
      return { r, p: h > 1 ? clamp(-r.top / h) : (r.top < window.innerHeight * .5 ? 1 : 0) };
    }

    function onScroll() {
      const vh = window.innerHeight;
      const y = window.scrollY;
      const maxY = document.documentElement.scrollHeight - vh;

      // ----- lecturas en lote -----
      const reads = {};
      ['manifiesto', 'servicios', 'balanza', 'despacho'].forEach((k) => { if (sec[k]) reads[k] = readPin(sec[k]); });
      const heroR = sec.hero ? sec.hero.getBoundingClientRect() : null;
      const pasosR = pasos ? pasos.getBoundingClientRect() : null;
      const pasoRects = pasoEls.map((el) => el.getBoundingClientRect());
      const parRects = parImgs.map((img) => (img.closest('.img-reveal') || img.parentElement).getBoundingClientRect());
      const navTops = navSecs.map((s) => (s ? s.getBoundingClientRect().top : 9999));

      // ----- escrituras -----
      if (progreso) progreso.style.setProperty('--scroll', maxY > 0 ? (y / maxY).toFixed(4) : '0');
      if (hdr) {
        hdr.classList.toggle('solid', y > 40);
        const goingDown = y > state.hdrLast + 4, goingUp = y < state.hdrLast - 4;
        const menuOpen = menu && menu.classList.contains('open');
        if (goingDown && y > 300 && !menuOpen) hdr.classList.add('hide');
        else if (goingUp || y < 300) hdr.classList.remove('hide');
        if (goingDown || goingUp) state.hdrLast = y;
      }
      if (heroR && sec.hero) {
        const hs = clamp(-heroR.top / (heroR.height * .8));
        sec.hero.style.setProperty('--hs', hs.toFixed(3));
        heroState.vis = heroR.bottom > 0 && heroR.top < vh;
      }

      if (RM) {
        // sin movimiento: todo en su estado final
      } else {
        // Manifiesto
        const m = reads.manifiesto;
        if (m && words.length) {
          const L = (m.p / .85) * (words.length + 4);
          words.forEach((w, i) => w.style.setProperty('--t', clamp((L - i) / 4).toFixed(3)));
          sec.manifiesto.classList.toggle('done', m.p > .9);
        }
        // Servicios
        const s = reads.servicios;
        if (s) {
          sec.servicios.style.setProperty('--p', s.p.toFixed(4));
          const idx = Math.round(s.p * Math.max(dots.length - 1, 1));
          dots.forEach((d, i) => d.classList.toggle('on', i === idx));
        }
        // Balanza
        const b = reads.balanza;
        if (b) { bz.p = b.p; updateBalanzaLists(b.p); if (!bz.vis) renderBalanza(performance.now()); }
        // Retrato que se abre
        const d = reads.despacho;
        if (d) sec.despacho.style.setProperty('--e', easeInOut(clamp(d.p / .7)).toFixed(4));
        // Proceso: hilo y pasos
        if (pasosR) {
          pasos.style.setProperty('--p', clamp((vh * .6 - pasosR.top) / pasosR.height).toFixed(4));
          pasoEls.forEach((el, i) => el.classList.toggle('on', pasoRects[i].top < vh * .62));
        }
        // Parallax interno de imágenes
        parImgs.forEach((img, i) => {
          const r = parRects[i];
          const off = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
          img.style.setProperty('--py', (off * -6).toFixed(2) + '%');
        });
      }

      // Sección activa en la navegación
      let act = -1;
      navTops.forEach((t, i) => { if (t < vh * .4) act = i; });
      navLinks.forEach((a, i) => a.classList.toggle('act', i === act));

      sweep();
    }

    let ticking = false;
    const schedule = () => { state.dirty = true; if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => { layoutRail(); resizeDust(); resizeGlobe(); schedule(); });
    window.addEventListener('load', () => { layoutRail(); schedule(); setTimeout(() => { sweep(); schedule(); }, 2000); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutRail(); marqMeasure(); schedule(); });

    /* ----------------------------- Acordeón lemas ---------------------- */
    const lemas = $$('.lema');
    const setLema = (el, open) => {
      el.classList.toggle('is-open', open);
      const b = $('button', el); if (b) b.setAttribute('aria-expanded', String(open));
    };
    lemas.forEach((el) => {
      const b = $('button', el);
      b.addEventListener('click', () => { const was = el.classList.contains('is-open'); lemas.forEach((o) => setLema(o, false)); setLema(el, !was); });
      if (FINE) el.addEventListener('mouseenter', () => { lemas.forEach((o) => setLema(o, false)); setLema(el, true); });
    });

    /* ------------------------------ Formulario ------------------------- */
    const form = $('#form');
    if (form) {
      const nombre = $('#f-nombre');
      const field = nombre.closest('.field');
      const send = $('#f-send');
      const ok = $('#f-ok');
      if (!WHATSAPP_NUMERO && send) send.classList.add('wa-off');
      nombre.addEventListener('input', () => { if (nombre.value.trim()) field.classList.remove('err'); });
      nombre.addEventListener('blur', () => { if (!nombre.value.trim() && nombre.dataset.touched) field.classList.add('err'); nombre.dataset.touched = '1'; });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!nombre.value.trim()) { field.classList.add('err'); nombre.focus(); return; }
        if (!WHATSAPP_NUMERO) return;
        const tramite = $('#f-tramite').value;
        const detalle = $('#f-msg').value.trim();
        const msg = `Hola Lic. Rosalin, soy ${nombre.value.trim()}. Me interesa: ${tramite}. ${detalle ? detalle + ' ' : ''}— Vi su página web y quiero platicar mi caso.`;
        if (ok) { ok.hidden = false; }
        const w = window.open(waURL(msg), '_blank', 'noopener');
        if (!w) window.location.href = waURL(msg);
      });
    }

    /* ----------------------- Inclinación, imán, cursor ----------------- */
    if (FINE) {
      $$('[data-tilt]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          el.style.transition = 'transform .2s ease-out';
          el.style.setProperty('--ry', ((px - .5) * 12).toFixed(2) + 'deg');
          el.style.setProperty('--rx', ((.5 - py) * 12).toFixed(2) + 'deg');
          el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
          el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        });
        el.addEventListener('pointerleave', () => {
          el.style.transition = 'transform .8s cubic-bezier(.16,1,.3,1)';
          el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg');
        });
      });
      $$('[data-mag]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty('--bx', clamp((e.clientX - r.left - r.width / 2) * .2, -8, 8).toFixed(1) + 'px');
          el.style.setProperty('--by', clamp((e.clientY - r.top - r.height / 2) * .3, -8, 8).toFixed(1) + 'px');
        });
        el.addEventListener('pointerleave', () => { el.style.setProperty('--bx', '0px'); el.style.setProperty('--by', '0px'); });
      });
    }
    const cursor = $('.cursor');
    const cur = { x: -100, y: -100, tx: -100, ty: -100 };
    if (FINE && cursor && !RM) {
      root.classList.add('has-cursor');
      window.addEventListener('pointermove', (e) => { cur.tx = e.clientX; cur.ty = e.clientY; });
      document.addEventListener('pointerover', (e) => { cursor.classList.toggle('big', !!(e.target.closest && e.target.closest('a,button,summary,[data-tilt]'))); });
    }

    /* ------------------------ Parallax de puntero (hero) --------------- */
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    if (FINE && !RM && sec.hero) {
      sec.hero.addEventListener('pointermove', (e) => {
        const r = sec.hero.getBoundingClientRect();
        mouse.tx = ((e.clientX - r.left) / r.width - .5) * 2;
        mouse.ty = ((e.clientY - r.top) / r.height - .5) * 2;
      });
      sec.hero.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; });
    }

    /* ----------------------------- Polvo (hero) ------------------------ */
    const heroState = { vis: true };
    const dust = { cv: $('#polvo'), ctx: null, w: 0, h: 0, dpr: 1, pts: [], mx: -999, my: -999 };
    function resizeDust() {
      const d = dust; if (!d.cv) return;
      d.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = d.cv.getBoundingClientRect();
      d.w = r.width; d.h = r.height;
      d.cv.width = Math.round(d.w * d.dpr); d.cv.height = Math.round(d.h * d.dpr);
      if (d.ctx) d.ctx.setTransform(d.dpr, 0, 0, d.dpr, 0, 0);
      const n = window.innerWidth < 768 ? 45 : 70;
      d.pts = Array.from({ length: n }, () => ({
        x: Math.random() * d.w, y: Math.random() * d.h, r: .6 + Math.random() * 1.8,
        vy: 6 + Math.random() * 16, ph: Math.random() * 6.28, gold: Math.random() > .35, ox: 0, oy: 0
      }));
      if (RM) drawDust(0);
    }
    function drawDust(dt) {
      const d = dust; if (!d.ctx) return;
      const c = d.ctx;
      c.clearRect(0, 0, d.w, d.h);
      const t = performance.now() / 1000;
      d.pts.forEach((p) => {
        if (!RM) {
          p.y -= p.vy * dt;
          if (p.y < -10) { p.y = d.h + 10; p.x = Math.random() * d.w; }
          const dx = p.x + p.ox - d.mx, dy = p.y + p.oy - d.my, dist = Math.hypot(dx, dy);
          if (dist < 120 && dist > 0.1) { const f = (1 - dist / 120) * 2.2; p.ox += (dx / dist) * f; p.oy += (dy / dist) * f; }
          p.ox *= .96; p.oy *= .96;
        }
        const a = .25 + .55 * Math.abs(Math.sin(t * .9 + p.ph));
        c.beginPath();
        c.fillStyle = p.gold ? `rgba(232,207,142,${a})` : `rgba(201,207,217,${a * .8})`;
        c.arc(p.x + p.ox, p.y + p.oy, p.r, 0, 6.2832);
        c.fill();
      });
    }
    if (dust.cv) {
      dust.ctx = dust.cv.getContext('2d');
      resizeDust();
      if (FINE && sec.hero) sec.hero.addEventListener('pointermove', (e) => { const r = dust.cv.getBoundingClientRect(); dust.mx = e.clientX - r.left; dust.my = e.clientY - r.top; });
    }

    /* -------------------------------- Globo ---------------------------- */
    const gl = { cv: $('#globo'), ctx: null, w: 0, h: 0, dpr: 1, vis: false, rot: (117 - 50) * Math.PI / 180, pts: [], grat: [], boost: 0 };
    const deg = Math.PI / 180;
    const geo = (lat, lon) => [Math.cos(lat * deg) * Math.sin(lon * deg), Math.sin(lat * deg), Math.cos(lat * deg) * Math.cos(lon * deg)];
    const CIUDADES = { tj: geo(32.53, -117.04), mx: geo(19.43, -99.13), dc: geo(38.9, -77.04) };
    function resizeGlobe() {
      const g = gl; if (!g.cv) return;
      g.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = g.cv.getBoundingClientRect();
      g.w = r.width; g.h = r.height;
      g.cv.width = Math.round(g.w * g.dpr); g.cv.height = Math.round(g.h * g.dpr);
      if (g.ctx) g.ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      if (RM) drawGlobe(0, 0);
    }
    function initGlobe() {
      const g = gl; if (!g.cv) return;
      g.ctx = g.cv.getContext('2d');
      const N = 900, ga = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i; g.pts.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
      for (let lon = 0; lon < 360; lon += 30) { const line = []; for (let lat = -90; lat <= 90; lat += 6) line.push(geo(lat, lon)); g.grat.push(line); }
      for (let lat = -60; lat <= 60; lat += 30) { const line = []; for (let lon = 0; lon <= 360; lon += 6) line.push(geo(lat, lon)); g.grat.push(line); }
      resizeGlobe();
      if ('IntersectionObserver' in window) new IntersectionObserver((e) => { g.vis = e[0].isIntersecting; }, { threshold: 0 }).observe(g.cv);
      else g.vis = true;
    }
    const TILT = .32;
    function rot3(v, rot) {
      const x = v[0] * Math.cos(rot) + v[2] * Math.sin(rot);
      const z0 = -v[0] * Math.sin(rot) + v[2] * Math.cos(rot);
      const y = v[1] * Math.cos(TILT) - z0 * Math.sin(TILT);
      const z = v[1] * Math.sin(TILT) + z0 * Math.cos(TILT);
      return [x, y, z];
    }
    function drawGlobe(dt, time) {
      const g = gl; if (!g.ctx) return;
      const c = g.ctx, w = g.w, h = g.h, R = Math.min(w, h) * .4, cx = w / 2, cy = h / 2;
      if (!RM) g.rot += (.15 + g.boost * .6) * dt;
      c.clearRect(0, 0, w, h);
      const P = (v) => { const q = rot3(v, g.rot); return [cx + q[0] * R, cy - q[1] * R, q[2]]; };
      // resplandor
      const grd = c.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.25);
      grd.addColorStop(0, 'rgba(201,162,74,0)'); grd.addColorStop(.85, 'rgba(201,162,74,.10)'); grd.addColorStop(1, 'rgba(201,162,74,0)');
      c.fillStyle = grd; c.beginPath(); c.arc(cx, cy, R * 1.25, 0, 6.2832); c.fill();
      // retícula
      c.lineWidth = .7;
      g.grat.forEach((line) => {
        let prev = null;
        line.forEach((v) => {
          const q = P(v);
          if (prev && q[2] > 0 && prev[2] > 0) { c.strokeStyle = `rgba(201,207,217,${.06 + .16 * Math.min(q[2], prev[2])})`; c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(q[0], q[1]); c.stroke(); }
          prev = q;
        });
      });
      // puntos
      g.pts.forEach((v) => {
        const q = P(v);
        if (q[2] < -.05) return;
        const a = .12 + .7 * Math.max(0, q[2]);
        c.fillStyle = `rgba(214,220,232,${a})`;
        c.fillRect(q[0] - .8, q[1] - .8, 1.6, 1.6);
      });
      // arcos de círculo máximo
      const arc = (a, b, phase) => {
        const om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), so = Math.sin(om);
        const prog = ((time / 3.2) + phase) % 1.4;
        const lim = clamp(prog, 0, 1);
        let prev = null, last = null;
        c.lineWidth = 1.8; c.lineCap = 'round';
        for (let i = 0; i <= 60; i++) {
          const t = i / 60; if (t > lim) break;
          const k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so, lift = 1 + .18 * Math.sin(Math.PI * t);
          const v = [(a[0] * k1 + b[0] * k2) * lift, (a[1] * k1 + b[1] * k2) * lift, (a[2] * k1 + b[2] * k2) * lift];
          const q = P(v);
          if (prev && q[2] > 0 && prev[2] > 0) { c.strokeStyle = `rgba(232,207,142,${.35 + .6 * (1 - Math.abs(t - .5))})`; c.beginPath(); c.moveTo(prev[0], prev[1]); c.lineTo(q[0], q[1]); c.stroke(); }
          prev = q; last = q;
        }
        if (last && last[2] > 0 && lim < 1) { c.fillStyle = '#F6E7B8'; c.beginPath(); c.arc(last[0], last[1], 3, 0, 6.2832); c.fill(); }
      };
      arc(CIUDADES.tj, CIUDADES.mx, 0); arc(CIUDADES.tj, CIUDADES.dc, .35);
      // marcadores
      const marca = (v, label, main) => {
        const q = P(v); if (q[2] < .05) return;
        const pulse = (time * 1.2) % 1;
        if (main) { c.strokeStyle = `rgba(232,207,142,${1 - pulse})`; c.lineWidth = 1.5; c.beginPath(); c.arc(q[0], q[1], 5 + pulse * 18, 0, 6.2832); c.stroke(); }
        c.fillStyle = main ? '#E8CF8E' : '#C9CFD9'; c.beginPath(); c.arc(q[0], q[1], main ? 4.5 : 3, 0, 6.2832); c.fill();
        c.font = `500 ${Math.max(9, w / 44)}px Cinzel, serif`; c.fillStyle = main ? '#F6E7B8' : 'rgba(238,241,246,.9)';
        c.textAlign = 'left'; c.fillText(label, q[0] + 9, q[1] - 8);
      };
      marca(CIUDADES.mx, 'MÉXICO', false); marca(CIUDADES.dc, 'EE. UU.', false); marca(CIUDADES.tj, 'TIJUANA', true);
    }
    initGlobe();

    /* ------------------------------ Marquesina ------------------------- */
    const marqs = $$('[data-marq]').map((el) => ({ el, dir: Number(el.dataset.marq) || 1, w: 0, x: 0 }));
    function marqMeasure() { marqs.forEach((m) => { const s = m.el.children[0]; m.w = s ? s.getBoundingClientRect().width : 0; if (m.dir < 0 && m.x === 0) m.x = -m.w; }); }
    marqMeasure();
    if (!RM) marqs.forEach((m) => m.el.parentElement.style.cssText += '');
    const marqRows = $('#marq-rows');
    const marqSec = $('.marquee');
    let marqVis = true;
    if ('IntersectionObserver' in window && marqSec) new IntersectionObserver((e) => { marqVis = e[0].isIntersecting; }).observe(marqSec);

    /* -------------------------------- Bucle ---------------------------- */
    let last = performance.now();
    let skew = 0;
    function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      // velocidad de scroll (suavizada)
      const y = window.scrollY;
      const raw = y - state.lastY; state.lastY = y;
      state.vel = lerp(state.vel, raw, .12);

      if (!RM) {
        // marquesina
        if (marqVis) {
          const sp = 55 + Math.min(900, Math.abs(state.vel) * 28);
          marqs.forEach((m) => {
            if (!m.w) return;
            m.x -= m.dir * sp * dt;
            if (m.dir > 0 && m.x <= -m.w) m.x += m.w;
            if (m.dir < 0 && m.x >= 0) m.x -= m.w;
            m.el.style.transform = `translate3d(${m.x.toFixed(1)}px,0,0)`;
          });
          skew = lerp(skew, clamp(state.vel * .35, -4, 4), .12);
          if (marqRows) marqRows.style.setProperty('--sk', skew.toFixed(2) + 'deg');
        }
        // parallax puntero
        if (sec.hero && FINE) {
          mouse.x = lerp(mouse.x, mouse.tx, .06); mouse.y = lerp(mouse.y, mouse.ty, .06);
          sec.hero.style.setProperty('--mx', mouse.x.toFixed(3)); sec.hero.style.setProperty('--my', mouse.y.toFixed(3));
        }
        // balanza: vaivén constante
        if (bz.vis) renderBalanza(now);
        // polvo
        if (heroState.vis && dust.ctx) drawDust(dt);
        // globo
        if (gl.vis && gl.ctx) { gl.boost = lerp(gl.boost, clamp(Math.abs(state.vel) / 40), .08); drawGlobe(dt, now / 1000); }
        // cursor
        if (cursor && FINE) {
          cur.x = lerp(cur.x, cur.tx, .18); cur.y = lerp(cur.y, cur.ty, .18);
          cursor.style.transform = `translate3d(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px,0)`;
        }
      }
      requestAnimationFrame(loop);
    }
    layoutRail();
    onScroll();
    if (RM) { drawGlobe(0, 0); }
    requestAnimationFrame(loop);
  }
})();
