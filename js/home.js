// The home page works without this file; it adds the live answers,
// the light on the thread and the knot that fits any window.
document.documentElement.classList.add('js');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The knot's loose end always leaves from the left edge of the window. */
function fitKnots() {
  $$('.knot svg').forEach(svg => {
    const box = svg.getBoundingClientRect();
    if (!box.height) return;
    const left = Math.round(8 - box.left / (box.height / 112) - 14);
    const w = 8 - left;
    $('.run', svg).setAttribute('d', `M${left} 58C${left + w * .35} 40 ${left + w * .55} 100 6 98C16 97 18 88 18 76C18 44 38 42 38 62C38 84 58 84 58 50C58 18 80 16 80 50C80 86 102 84 102 46`);
    $('linearGradient', svg).setAttribute('x1', left);
  });
}
fitKnots();
addEventListener('resize', fitKnots);

/* Light on the thread follows the reader. */
const light = $('#light'), main = $('main');
if (!still) {
  let queued = false;
  const move = () => {
    queued = false;
    const start = $('.hero h1').getBoundingClientRect().top + scrollY - main.offsetTop + 30;
    const y = scrollY + innerHeight * .5 - main.offsetTop - 220;
    const end = main.offsetHeight - $('.end .knot').offsetHeight - 380;
    light.style.transform = `translateY(${Math.min(Math.max(y, start), end)}px)`;
    light.style.opacity = y > start ? 1 : 0;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
  move();
}

/* One pressed button in a group */
const press = (group, btn) => group.forEach(b => b.setAttribute('aria-pressed', b === btn));

/* Prepared exchanges, written the way the app answers */
const conf = { high: ['', 'واثق'], mid: ['mid', 'متأكد نوعًا ما'], low: ['low', 'غير متأكد'] };
const answers = [
  { a: $('#matn').innerHTML, c: 'mid', s: 'استنتاج وحساب، ومعرفة عامة', v: ['أسعار الإيجار في حيّك', 'رسوم التراخيص الحالية', 'سعر الكوب عند المنافسين'] },
  { a: '<p>ادخل بالحل قبل الطلب: قل له <b>متى</b>، و<b>كم يوم</b>، و<b>مين يغطي مكانك</b>. هذي رسالة جاهزة:</p><p>«مساء الخير أبو سعد. ودّي آخذ إجازة خمسة أيام من الأحد الجاي. خلّصت تقرير الشهر، وخالد بيغطي المتابعة وعنده كل التفاصيل. يناسبك؟»</p><p>إذا كان الوقت زحمة عندكم، اعرض عليه تاريخ ثاني من البداية.</p>', c: 'high', s: 'معرفة عامة', v: ['رصيد إجازاتك عند الموارد البشرية'] },
  { a: '<p>التضخم يعني إن <b>نفس الريال يشتري أقل</b> من قبل.</p><p>لو كانت سلة المقاضي بـ ١٠٠ ريال السنة الماضية وصارت بـ ١٠٣، فالتضخم ٣٪. ما تغيّرت السلة، تغيّرت قيمة الفلوس.</p><p>عشان كذا الفلوس اللي تجلس بدون ما تكبر تخسر من قيمتها شوي شوي، حتى لو رقمها ما نقص.</p>', c: 'high', s: 'معرفة عامة', v: [] },
  { a: '<p>ما أقدر أعرف، ولا أحد يقدر يجزم لك.</p><p>سعر الذهب يتحرك مع الفايدة والدولار والأخبار، ويتغيّر خلال اليوم نفسه. أي رقم أعطيك إياه لبكرة بيكون تخمين.</p><p>اللي أقدر أسويه: أشرح لك وش يحرّك السعر، أو أحسب لك كم تدفع بالمصنعية والضريبة على سعر اليوم.</p>', c: 'low', s: 'معرفة عامة، بدون أسعار مباشرة', v: ['السعر الحالي من مصدر مباشر'] },
];
const asks = $$('#asks button'), matn = $('#matn'), margin = $('#margin');
let timer;
function show(i) {
  const { a, c, s, v } = answers[i];
  clearInterval(timer);
  press(asks, asks[i]);
  $('#q').textContent = asks[i].textContent;
  matn.innerHTML = a;
  margin.innerHTML = `<p class="conf"><i class="bead ${conf[c][0]}" aria-hidden="true"></i><span>${conf[c][1]}</span></p><h4>من وين جاب الجواب</h4><p>${s}</p>` +
    (v.length ? `<h4>تحقّق من هذي قبل ما تعتمد عليها</h4><ol>${v.map(x => `<li>${x}</li>`).join('')}</ol>` : '');
  if (still) return;
  // Words arrive in order; the margin comes once the answer is done.
  const walk = document.createTreeWalker(matn, NodeFilter.SHOW_TEXT), texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  texts.forEach(t => t.replaceWith(...t.textContent.split(/(?<= )/).map(w => Object.assign(document.createElement('span'), { className: 'w', textContent: w }))));
  const words = $$('.w', matn);
  margin.classList.add('wait');
  let n = 0;
  timer = setInterval(() => {
    words[n++]?.classList.add('on');
    if (n >= words.length) { clearInterval(timer); margin.classList.remove('wait'); }
  }, 38);
}
asks.forEach((b, i) => b.addEventListener('click', () => show(i)));

/* The same request in five dialects */
const voices = {
  najdi: '«قل له: ودّي آخذ إجازة أسبوع من الأحد الجاي، وخلّصت اللي عليّ وسلّمت الشغل لخالد. وش رايك؟»',
  hijazi: '«قوله: أبغى آخذ إجازة أسبوع من الأحد الجاي، وخلّصت كل اللي عليّا وسلّمت الشغل لخالد. إيش رأيك؟»',
  gulf: '«قول له: أبي آخذ إجازة أسبوع من الأحد الياي، وخلّصت كل اللي عليّ وسلّمت الشغل حق خالد. شرايك؟»',
  egy: '«قول له: عايز آخد أجازة أسبوع من الحد الجاي، وخلّصت كل اللي عليّا وسلّمت الشغل لخالد. إيه رأيك؟»',
  msa: '«قل له: أرغب في إجازة لمدة أسبوع تبدأ يوم الأحد القادم، وقد أنهيت مهامي وسلّمت العمل إلى خالد. ما رأيك؟»',
};
const seg = $$('.seg button');
seg.forEach(b => b.addEventListener('click', () => { press(seg, b); $('#voice').textContent = voices[b.dataset.d]; }));

/* Second opinion */
const rev = $('#rev'), revBtn = $('#reviewBtn');
revBtn.hidden = false;
revBtn.addEventListener('click', () => {
  const on = rev.classList.toggle('reviewed');
  revBtn.setAttribute('aria-expanded', on);
  revBtn.classList.toggle('quiet', on);
  revBtn.textContent = on ? 'ارجع للجواب الأول' : 'اطلب رأي ثاني';
});

/* Verbs beside the app */
const verbs = $$('#verbs button');
verbs.forEach(b => b.addEventListener('click', () => {
  press(verbs, b);
  $$('#phone img').forEach(i => i.classList.toggle('on', i.dataset.s === b.dataset.shot));
  // On phones the screen sits under the list: bring it up.
  const phone = $('#phone');
  if (phone.getBoundingClientRect().top > innerHeight * .55) phone.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
}));

/* The last knot ties itself when it is reached. */
new IntersectionObserver((e, o) => e.forEach(x => {
  if (x.isIntersecting) { x.target.closest('.end').classList.add('seen'); o.disconnect(); }
}), { threshold: .3 }).observe($('.end .knot'));
