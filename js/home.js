// The home page's small interactions: a live chat in the hero phone,
// the isnad line that opens, the dialect switcher and the second opinion.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ——— Hero: a conversation that types itself ———
  const chat = document.getElementById('chat');
  const KNOT = '<svg class="think" width="34" height="27" viewBox="10 14 100 78"><path pathLength="1" d="M18 76 C18 44 38 42 38 62 C38 84 58 84 58 50 C58 18 80 16 80 50 C80 86 102 84 102 46" fill="none" stroke="#0BA5E9" stroke-width="12" stroke-linecap="round"/><circle cx="102" cy="26" r="7.5" fill="#F2B705"/></svg>';
  const PDF = '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>';
  const talks = [
    { q: 'ودي أبدأ مشروع قهوة صغير، من وين أبدأ؟',
      a: 'ابدأ بثلاث خطوات:\n١. زُر ٥ محلات قريبة وشوف أسعارهم وزحمتهم.\n٢. احسب تكلفة الكوب، وخلّها أقل من ثلث سعر البيع.\n٣. جرّب بعربة أو بسطة قبل ما تستأجر محل.',
      isnad: ['', 'متأكد نوعًا ما · استنتاج وحساب · تحقّق من ٢'] },
    { q: 'لخّص لي هذا العقد', file: 'عقد-إيجار.pdf',
      a: 'العقد سنة وحدة ويتجدد تلقائيًا، والإيجار على دفعتين.\nانتبه للبند ٧: لو طلعت قبل نهاية المدة تدفع إيجار شهرين.',
      isnad: ['high', 'واثق · من ملفك · تحقّق من ١'] },
    { q: 'اكتب لي اعتذار لعميل تأخر طلبه',
      a: 'أهلًا أستاذ محمد، نعتذر لك عن تأخر طلبك بسبب تأخر الشحنة من المورد. طلبك يوصلك بكرة بإذن الله، وأضفنا لك خصم ١٥٪ على طلبك الجاي.',
      isnad: ['high', 'واثق · كتابة · تحقّق من الموعد'] },
  ];

  async function play(t) {
    chat.textContent = '';
    if (t.file) chat.append(el('div', 'file', PDF + t.file));
    const me = el('div', 'msg-me caret'); chat.append(me);
    for (const ch of t.q) { me.textContent += ch; await sleep(45); }
    me.classList.remove('caret');
    await sleep(350);
    const think = el('div', null, KNOT); chat.append(think);
    await sleep(1500);
    think.remove();
    const ai = el('div', 'msg-ai'); chat.append(ai);
    for (const w of t.a.split(/(\s+)/)) { ai.textContent += w; await sleep(w.trim() ? 55 : 0); }
    const line = el('div', 'isnad', `<i class="${t.isnad[0]}"></i>${t.isnad[1]}`); chat.append(line);
    await sleep(60); line.classList.add('on');
    await sleep(3600);
  }

  if (chat) {
    if (still) {
      const t = talks[0];
      chat.append(el('div', 'msg-me', t.q), el('div', 'msg-ai', t.a), el('div', 'isnad on', `<i></i>${t.isnad[1]}`));
    } else {
      (async () => { await sleep(900); for (let i = 0; ; i = (i + 1) % talks.length) await play(talks[i]); })();
    }
  }

  // ——— Isnad: open the line under the answer ———
  const answer = document.getElementById('answer');
  if (answer) {
    const btn = answer.querySelector('.chipbtn');
    const hint = document.getElementById('hint');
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
  const bubble = document.getElementById('bubble');
  document.querySelectorAll('.dialects button').forEach((b) => b.addEventListener('click', async () => {
    document.querySelectorAll('.dialects button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    bubble.classList.add('fade'); await sleep(still ? 0 : 220);
    bubble.textContent = lines[b.dataset.d]; bubble.classList.remove('fade');
  }));

  // ——— Second opinion ———
  const rb = document.getElementById('reviewBtn');
  if (rb) rb.addEventListener('click', () => {
    const c = document.getElementById('critique');
    c.hidden = !c.hidden;
    rb.setAttribute('aria-expanded', !c.hidden);
    rb.textContent = c.hidden ? 'رأي ثاني' : 'خلاص، فهمت';
  });
})();
