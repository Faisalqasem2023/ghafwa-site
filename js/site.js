(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* nav background after scrolling */
  var nav = $(".nav");
  function onScrollNav() { nav.classList.toggle("scrolled", window.scrollY > 40); }
  window.addEventListener("scroll", onScrollNav, { passive: true }); onScrollNav();

  /* reveal on enter */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  $$(".reveal").forEach(function (el, i) { el.style.transitionDelay = (0.5 + i * 0.12) + "s"; io.observe(el); });

  /* words light up while scrolling */
  var lit = $("[data-lit]");
  if (lit) {
    var goldWords = ["قصة", "مطر", "الطائف،", "تنام.", "الفجر،", "بهدوء."];
    lit.innerHTML = lit.textContent.trim().split(/\s+/).map(function (w) {
      return '<span class="w' + (goldWords.indexOf(w) > -1 ? " gold" : "") + '">' + w + "</span>";
    }).join(" ");
    var words = $$(".w", lit);
    var litTick = function () {
      var r = lit.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
      words.forEach(function (w, i) { w.classList.toggle("on", reduce || i < n); });
    };
    window.addEventListener("scroll", litTick, { passive: true }); litTick();
  }

  /* sticky phone story */
  var shots = $$(".screen img"), dots = $$(".story-dots b"), steps = $$(".step");
  function setStep(i) {
    shots.forEach(function (s) { s.classList.toggle("on", +s.dataset.shot === i); });
    dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
    steps.forEach(function (s) { s.classList.toggle("on", +s.dataset.step === i); });
  }
  var mobile = window.matchMedia("(max-width:860px)").matches;
  // on phones each step carries its own screen instead of the sticky phone
  steps.forEach(function (st) {
    var src = shots[+st.dataset.step];
    if (!src) return;
    var wrap = document.createElement("div"); wrap.className = "step-shot reveal";
    var im = document.createElement("img"); im.src = src.getAttribute("src"); im.alt = src.alt; im.loading = "lazy"; im.width = 540; im.height = 960;
    wrap.appendChild(im); st.insertBefore(wrap, st.firstChild); io.observe(wrap);
  });
  var sio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) setStep(+e.target.dataset.step); });
  }, { rootMargin: mobile ? "-70% 0px -20% 0px" : "-45% 0px -45% 0px" });
  steps.forEach(function (s) { sio.observe(s); });
  setStep(0);

  /* phone tilt + cursor glow + hero parallax */
  var phone = $("[data-tilt]"), glow = $(".cursor-glow"), mega = $(".mega-word");
  if (!reduce && window.matchMedia("(pointer:fine)").matches) {
    document.body.classList.add("has-pointer");
    window.addEventListener("pointermove", function (e) {
      glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px";
      var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      if (mega) { mega.style.setProperty("--mx", (nx * -24) + "px"); mega.style.setProperty("--my", (ny * -16) + "px"); }
      if (phone) {
        var r = phone.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          var px = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
          var py = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
          phone.style.transform = "rotateY(" + (px * 22) + "deg) rotateX(" + (-py * 16) + "deg)";
        }
      }
    }, { passive: true });
  }

  /* ---------- tiny generative sound mixer (Web Audio) ---------- */
  var ctx = null, master = null, analyser = null, voices = {};
  function noiseBuffer(type) {
    var len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (type === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }
  function ensureCtx() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    analyser = ctx.createAnalyser(); analyser.fftSize = 512;
    master.connect(analyser); analyser.connect(ctx.destination);
    drawWave();
  }
  function lfo(freq, depth, target, offset) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; g.gain.value = depth; o.connect(g); g.connect(target);
    if (offset !== undefined) target.value = offset;
    o.start(); return o;
  }
  function build(kind) {
    var src = ctx.createBufferSource(); src.loop = true;
    var out = ctx.createGain(); out.gain.value = 0;
    var shape = ctx.createGain(); shape.gain.value = 1;
    var nodes = [];
    if (kind === "rain") {
      src.buffer = noiseBuffer("white");
      var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
      src.connect(hp); hp.connect(lp); lp.connect(shape); shape.gain.value = 0.35;
      nodes.push(lfo(0.13, 0.08, shape.gain, 0.35));
    } else if (kind === "sea") {
      src.buffer = noiseBuffer("brown");
      var lp2 = ctx.createBiquadFilter(); lp2.type = "lowpass"; lp2.frequency.value = 600;
      src.connect(lp2); lp2.connect(shape);
      nodes.push(lfo(0.09, 0.55, shape.gain, 0.6));
      nodes.push(lfo(0.09, 350, lp2.frequency, 650));
    } else if (kind === "wind") {
      src.buffer = noiseBuffer("white");
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 6; bp.frequency.value = 500;
      src.connect(bp); bp.connect(shape); shape.gain.value = 0.9;
      nodes.push(lfo(0.07, 260, bp.frequency, 520));
      nodes.push(lfo(0.17, 0.35, shape.gain, 0.8));
    } else {
      src.buffer = noiseBuffer("brown");
      var lp3 = ctx.createBiquadFilter(); lp3.type = "lowpass"; lp3.frequency.value = 900;
      src.connect(lp3); lp3.connect(shape); shape.gain.value = 0.8;
    }
    shape.connect(out); out.connect(master); src.start();
    return { out: out, src: src, nodes: nodes };
  }
  $$(".tile").forEach(function (tile) {
    var kind = tile.dataset.sound, btn = $("button", tile), range = $("input", tile);
    function vol() { return parseFloat(range.value); }
    btn.addEventListener("click", function () {
      ensureCtx(); if (ctx.state === "suspended") ctx.resume();
      var on = !tile.classList.contains("on");
      tile.classList.toggle("on", on); btn.setAttribute("aria-pressed", on);
      if (!voices[kind]) voices[kind] = build(kind);
      voices[kind].out.gain.setTargetAtTime(on ? vol() : 0, ctx.currentTime, 0.6);
      document.dispatchEvent(new CustomEvent("ghafwa:sound", { detail: { kind: kind, on: on } }));
    });
    range.addEventListener("input", function () {
      if (voices[kind] && tile.classList.contains("on")) voices[kind].out.gain.setTargetAtTime(vol(), ctx.currentTime, 0.2);
    });
  });
  var wave = $(".wave"), wctx = wave && wave.getContext("2d");
  function drawWave() {
    if (!wctx) return;
    var data = new Uint8Array(analyser.fftSize);
    (function loop() {
      requestAnimationFrame(loop);
      analyser.getByteTimeDomainData(data);
      var W = wave.width, H = wave.height; wctx.clearRect(0, 0, W, H);
      var g = wctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#6B4FBB"); g.addColorStop(.5, "#F3D98B"); g.addColorStop(1, "#6B4FBB");
      wctx.strokeStyle = g; wctx.lineWidth = 2.5; wctx.beginPath();
      for (var i = 0; i < data.length; i++) {
        var x = i / (data.length - 1) * W, y = H / 2 + (data[i] - 128) / 128 * H * 1.4;
        i ? wctx.lineTo(x, y) : wctx.moveTo(x, y);
      }
      wctx.stroke();
    })();
  }

  /* ---------- story shelf arrows (RTL aware) ---------- */
  var track = $(".shelf-track");
  if (track) {
    var step = function (dir) {
      var card = $(".cover", track), w = card ? card.getBoundingClientRect().width + 18 : 300;
      track.scrollBy({ left: (dir === "next" ? -w : w), behavior: reduce ? "auto" : "smooth" });
    };
    $$(".arrow").forEach(function (b) { b.addEventListener("click", function () { step(b.dataset.dir); }); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); step("next"); }
      if (e.key === "ArrowRight") { e.preventDefault(); step("prev"); }
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (!reduce && window.matchMedia("(pointer:fine)").matches) {
    $$(".btn, .pill").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .18) + "px," + ((e.clientY - r.top - r.height / 2) * .25) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- 4-7-8 breathing orb ---------- */
  var orb = $(".orb");
  if (orb) {
    var label = $(".orb-label", orb), count = $(".orb-count", orb), timer = null, running = false;
    var phases = [["شهيق", 4, 1], ["احبس", 7, 1], ["زفير", 8, .72]];
    var ar = function (n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
    function stop() { running = false; clearTimeout(timer); label.textContent = "ابدأ"; count.textContent = ""; orb.style.transitionDuration = "1s"; orb.style.transform = "scale(.72)"; }
    function run(pi) {
      var ph = phases[pi], left = ph[1];
      label.textContent = ph[0];
      orb.style.transitionDuration = ph[1] + "s"; orb.style.transitionTimingFunction = "ease-in-out";
      orb.style.transform = "scale(" + ph[2] + ")";
      (function tick() {
        if (!running) return;
        count.textContent = ar(left);
        if (left-- > 0) timer = setTimeout(tick, 1000); else run((pi + 1) % 3);
      })();
    }
    orb.addEventListener("click", function () { if (running) stop(); else { running = true; run(0); } });
  }

  /* ---------- Fajr clock counts up when visible ---------- */
  var clock = $("[data-clock]");
  if (clock) {
    var cio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; cio.disconnect();
      var start = 3 * 60 + 30, end = 4 * 60 + 52, t0 = performance.now(), dur = reduce ? 1 : 2200;
      var ar2 = function (s) { return s.replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
      (function f(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), m = Math.round(start + (end - start) * e);
        clock.textContent = ar2(("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2));
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    }, { threshold: 0.5 });
    cio.observe(clock);
  }
})();
