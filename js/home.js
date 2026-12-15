// سند home page: the silk ribbon, the scroll story, and the small things you can try.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const KNOT_D = 'M18 76 C18 44 38 42 38 62 C38 84 58 84 58 50 C58 18 80 16 80 50 C80 86 102 84 102 46';

  // Header gets a hairline once the page scrolls.
  const top = $('.top');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ——— Silk: the knot drawn as a ribbon of many fine threads ———
  const cv = $('#silk');
  if (cv) {
    const ctx = cv.getContext('2d');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', KNOT_D); svg.append(path); document.body.append(svg);
    const L = path.getTotalLength(), S = 150, pts = [];
    for (let i = 0; i <= S; i++) { const p = path.getPointAtLength((L * i) / S); pts.push([p.x, p.y]); }
    const nrm = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(S, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      return [-dy / m, dx / m];
    });
    let W, H, k, ox, oy, dpr, grad, visible = true;
    const fit = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      k = Math.min((W * 1.05) / 100, (H * 0.95) / 78);
      ox = W / 2 - 60 * k; oy = H * (W < 700 ? 0.3 : 0.5) - 53 * k;
      grad = ctx.createLinearGradient(ox + 14 * k, oy + 16 * k, ox + 106 * k, oy + 92 * k);
      grad.addColorStop(0, 'rgba(45,225,194,.55)'); grad.addColorStop(.55, 'rgba(11,165,233,.5)'); grad.addColorStop(1, 'rgba(11,92,255,.55)');
    };
    const N = 30;
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
            ctx.strokeStyle = grad; ctx.lineWidth = 1.5;
      for (let j = 0; j < N; j++) {
        const off = (j - N / 2) * 0.24;
        ctx.globalAlpha = 0.12 + 0.75 * Math.pow(1 - Math.abs(j - N / 2) / (N / 2), 1.5);
        ctx.beginPath();
        for (let i = 0; i <= S; i++) {
          const s = i / S;
          const pinch = Math.min(1, Math.sin(Math.PI * s) * 2.2); // threads gather to a point at both ends
          const w = pinch * (off + Math.sin(t * 0.0006 + s * 7 + j * 0.09) * 1.1 + Math.sin(t * 0.0004 - s * 3) * 0.6);
          const x = ox + (pts[i][0] + nrm[i][0] * w) * k, y = oy + (pts[i][1] + nrm[i][1] * w) * k;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      // the gold dot, breathing
      ctx.globalAlpha = 1;
      const r = 6 * k * (1 + Math.sin(t * 0.002) * 0.04), cx = ox + 102 * k, cy = oy + 26 * k;
      const g = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 2.2);
      g.addColorStop(0, 'rgba(242,183,5,.28)'); g.addColorStop(1, 'rgba(242,183,5,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F2B705'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    };
    fit(); addEventListener('resize', () => { fit(); if (still) draw(0); });
    if (still) draw(0);
    else {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
      // ~30 fps is plenty for a slow ribbon and halves the GPU work.
      let last = 0;
      const loop = (t) => { if (visible && !document.hidden && t - last > 33) { last = t; draw(t); } requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  // ——— Marquee of real questions ———
  const qs = [
    ['ودي أفتح كوفي، كم أحتاج ميزانية؟', 'نجدي'], ['لخّص لي هالعقد', 'ملف PDF'], ['أبغى خطة مذاكرة للقدرات', 'حجازي'],
    ['اكتب لي اعتذار لعميل تأخر طلبه', 'رسالة'], ['وش الفرق بين التمويل الشخصي والعقاري؟', 'سؤال'], ['ترجم لي هالإيميل للإنجليزي', 'ترجمة'],
    ['اشرح لي هالكود بمثال', 'برمجة'], ['أبي فكرة هدية لأمي', 'أفكار'], ['ارسم لي غروب في صحراء الربع الخالي', 'رسم'],
    ['ساعدني أرد على مديري بأدب', 'رسالة'], ['حلّل لي هالجدول', 'أرقام'], ['وش أطبخ اليوم من اللي في الثلاجة؟', 'يومي'],
  ];
  const fill = (row, list) => { if (!row) return; const html = list.map(([q, b]) => `<span class="q">${q}<b>${b}</b></span>`).join(''); row.innerHTML = html + html; };
  fill($('#row1'), qs.slice(0, 6)); fill($('#row2'), qs.slice(6));

  // ——— Scroll story: the phone follows the step you're reading ———
  const chat = $('#chat'), typed = $('#typed'), mini = $('#mini');
  const Q = 'ودي أفتح كوفي صغير، كم أحتاج ميزانية؟';
  const A = 'تقريبًا ١٢٠ ألف ريال:\n• ٤٥ ألف للديكور\n• ٣٥ ألف للمكينة والمعدات\n• ٢٠ ألف للتراخيص والبضاعة\n• والباقي احتياطي';
  const THINK = `<svg class="think" width="36" height="28" viewBox="10 14 100 78"><path pathLength="1" d="${KNOT_D}" fill="none" stroke="#0BA5E9" stroke-width="12" stroke-linecap="round"/><circle cx="102" cy="26" r="7.5" fill="#F2B705"/></svg>`;
  let run = 0, current = 0;
  async function show(step) {
    if (!chat || step === current) return;
    current = step; const id = ++run; const live = () => id === run;
    chat.textContent = ''; mini.classList.remove('on'); typed.textContent = 'اكتب لسند...';
    if (step === 1 && !still) {
      typed.textContent = ''; typed.classList.add('caret');
      for (const ch of Q) { if (!live()) return; typed.textContent += ch; await sleep(40); }
      await sleep(400); if (!live()) return;
      typed.classList.remove('caret'); typed.textContent = 'اكتب لسند...';
      chat.append(el('div', 'msg-me', Q));
      return;
    }
    typed.classList.remove('caret');
    chat.append(el('div', 'msg-me', Q));
    if (step === 1) return;
    if (step === 2) { chat.append(el('div', null, THINK)); return; }
    const ai = el('div', 'msg-ai'); chat.append(ai);
    if (step === 3 && !still) {
      for (const w of A.split(/(\s+)/)) { if (!live()) return; ai.textContent += w; await sleep(w.trim() ? 60 : 0); }
    } else ai.textContent = A;
    if (step === 4) {
      const line = el('div', 'isnad', '<i></i>متأكد نوعًا ما · استنتاج وحساب · تحقّق من ٢'); chat.append(line);
      await sleep(80); if (!live()) return; line.classList.add('on');
      await sleep(still ? 0 : 700); if (!live()) return; mini.classList.add('on');
    }
  }
  const steps = document.querySelectorAll('.h-step');
  if (steps.length) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      steps.forEach((s) => s.classList.toggle('on', s === e.target));
      show(+e.target.dataset.step);
    }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => io.observe(s));
    steps[0].classList.add('on'); show(1);
  }

  // ——— Isnad: open the line under the answer ———
  const answer = $('#answer');
  if (answer) {
    const btn = answer.querySelector('.chipbtn'), hint = $('#hint');
    btn.addEventListener('click', () => {
      const open = answer.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      hint.textContent = open ? 'هذا اللي ما يقوله لك أي مساعد ثاني.' : 'اضغط على السطر وشوف وش يطلع.';
    });
  }

  // ——— Dialects ———
  const lines = {
    najdi: 'قل له: ودّي آخذ إجازة أسبوع من الأحد الجاي، وخلّصت اللي عليّ وسلّمت الشغل لخالد. وش رايك؟',
    hijazi: 'قول له: أبغى آخد إجازة أسبوع من الأحد الجاي، وخلّصت اللي عليّا وسلّمت الشغل لخالد. إيش رأيك؟',
    gulf: 'قول له: أبي آخذ إجازة أسبوع من الأحد الياي، وخلّصت اللي علي وسلّمت الشغل حق خالد. شرايك؟',
    egy: 'قول له: عايز آخد إجازة أسبوع من الحد الجاي، وخلّصت اللي عليّا وسلّمت الشغل لخالد. إيه رأي حضرتك؟',
    msa: 'قل له: أودّ الحصول على إجازة لمدة أسبوع تبدأ من الأحد القادم، وقد أنجزت ما عليّ وسلّمت العمل إلى خالد. فما رأيك؟',
  };
  const voice = $('#voice');
  document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', async () => {
    document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    voice.classList.add('fade'); await sleep(still ? 0 : 230);
    voice.textContent = `«${lines[b.dataset.d]}»`; voice.classList.remove('fade');
  }));

  // ——— Second opinion ———
  const rb = $('#reviewBtn');
  if (rb) rb.addEventListener('click', () => {
    const c = $('#critique'); c.hidden = !c.hidden;
    rb.setAttribute('aria-expanded', !c.hidden);
    rb.textContent = c.hidden ? 'رأي ثاني' : 'خلاص، فهمت';
  });

  // ——— Writing tile types a short letter when it comes into view ———
  const tp = $('#typing');
  if (tp) {
    const text = 'سعادة المدير،\nأتقدّم بطلب إجازة لمدة أسبوع ابتداءً من الأحد القادم، وقد أنهيت المهام المطلوبة وسلّمتها للزميل خالد.\nوتقبّلوا خالص التحية.';
    if (still) tp.textContent = text;
    else new IntersectionObserver(async ([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      for (const ch of text) { tp.textContent += ch; await sleep(22); }
    }, { threshold: .5 }).observe(tp);
    tp.style.whiteSpace = 'pre-line';
  }

  // ——— Spotlight that follows the pointer on the tiles ———
  document.querySelectorAll('.tile').forEach((t) => t.addEventListener('pointermove', (e) => {
    const r = t.getBoundingClientRect();
    t.style.setProperty('--mx', `${e.clientX - r.left}px`); t.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // ——— Scroll reveal ———
  const srs = document.querySelectorAll('.sr');
  if (still) srs.forEach((s) => s.classList.add('in'));
  else {
    const ro = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: .15 });
    srs.forEach((s) => ro.observe(s));
  }
})();
