/* Hormonapedia · interactivos (sin dependencias, sin guardar datos) */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var lang = document.documentElement.lang === "en" ? "en" : "es";
  var TX = {
    es: { next: "Siguiente pregunta →", end: "Ver resultado", again: "Volver a jugar", ok: "¡Correcto!", ko: "No exactamente.", score: function (a, n) { return "Has acertado " + a + " de " + n + "."; }, q: function (i, n) { return "Pregunta " + i + " de " + n; }, none: "Sin resultados" },
    en: { next: "Next question →", end: "See result", again: "Play again", ok: "Correct!", ko: "Not quite.", score: function (a, n) { return "You got " + a + " out of " + n + "."; }, q: function (i, n) { return "Question " + i + " of " + n; }, none: "No results" },
  }[lang];

  // menú móvil
  var b = $(".burger"), m = $("#menu");
  if (b && m) b.addEventListener("click", function () { var o = m.classList.toggle("open"); b.setAttribute("aria-expanded", o); });

  // desplegable Explorar
  var mb = $(".mbtn"), mg = $("#mega");
  if (mb && mg) {
    var setM = function (o) { mg.classList.toggle("open", o); mb.setAttribute("aria-expanded", o); };
    mb.addEventListener("click", function (e) { e.stopPropagation(); setM(!mg.classList.contains("open")); });
    document.addEventListener("click", function (e) { if (!mg.contains(e.target)) setM(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mg.classList.contains("open")) { setM(false); mb.focus(); } });
  }
  // marca la sección actual en el menú
  if (m) {
    var cut = function (p) { return p.slice(-10) === "index.html" ? p.slice(0, -10) : p; };
    var here = cut(location.pathname);
    $$("a", m).forEach(function (a) {
      var p = cut(a.pathname);
      if (p.length > 4 && here.indexOf(p) === 0) {
        a.classList.add("on"); a.setAttribute("aria-current", here === p ? "page" : "true");
        if (mg && mg.contains(a) && mb) mb.classList.add("on");
      }
    });
  }

  // filtros de áreas y figuras
  $$('[data-filter="areas"]').forEach(function (f) {
    var grid = f.nextElementSibling;
    f.addEventListener("click", function (e) {
      var g = e.target.getAttribute("data-g"); if (!g) return;
      $$("button", f).forEach(function (x) { x.classList.toggle("on", x === e.target); });
      $$("[data-g]", grid).forEach(function (c) { c.hidden = g !== "*" && c.getAttribute("data-g") !== g; });
    });
  });
  var ff = $('[data-filter="figs"]');
  if (ff) {
    var ep = "*", ar = "*", sel = $("#fig-area");
    var apply = function () { $$("#figs [data-e]").forEach(function (c) { c.hidden = (ep !== "*" && c.getAttribute("data-e") !== ep) || (ar !== "*" && c.getAttribute("data-a") !== ar); }); };
    ff.addEventListener("click", function (e) { var v = e.target.getAttribute("data-e"); if (!v) return; ep = v; $$("button", ff).forEach(function (x) { x.classList.toggle("on", x === e.target); }); apply(); });
    sel.addEventListener("change", function () { ar = sel.value; apply(); });
  }

  // buscador de la portada
  var q = $("#q"), res = $("#results");
  if (q && res) {
    var root = $('link[rel="stylesheet"][href*="assets/site.css"]').getAttribute("href").replace(/assets\/site\.css.*$/, "");
    var siteRoot = root;
    var idx = null, pre = location.protocol === "file:" || /index\.html$/.test(location.pathname) ? "index.html" : "";
    var norm = function (s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
    var load = function (cb) { if (idx) return cb(); fetch(root + "assets/search-" + lang + ".json").then(function (r) { return r.json(); }).then(function (j) { idx = j; cb(); }).catch(function () { idx = []; cb(); }); };
    var run = function () {
      var v = norm(q.value.trim());
      if (v.length < 2) { res.hidden = true; return; }
      load(function () {
        var words = v.split(/\s+/);
        var hits = idx.map(function (p) { var t = norm(p.t), h = norm(p.t + " " + p.d + " " + (p.k || "") + " " + (p.n || "")); if (!words.every(function (w) { return h.indexOf(w) >= 0; })) return null; var sc = 0; words.forEach(function (w) { if (t.indexOf(w) >= 0) sc += 3; else if (norm(p.d).indexOf(w) >= 0) sc += 2; else sc += 1; }); return { p: p, s: sc }; }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 10).map(function (x) { return x.p; });
        res.innerHTML = hits.length ? hits.map(function (p) { return '<a href="' + (/^https?:/.test(p.u) ? p.u + '" rel="noopener' : siteRoot + p.u + pre) + '">' + p.t + "<small>" + (p.k ? p.k + " · " : "") + p.d + "</small></a>"; }).join("") : '<a aria-disabled="true">' + TX.none + "</a>";
        res.hidden = false;
      });
    };
    q.addEventListener("input", run);
    q.form.addEventListener("submit", function () { run(); var a = $("a[href]", res); if (a) location.href = a.href; });
    document.addEventListener("click", function (e) { if (!q.form.contains(e.target)) res.hidden = true; });
  }

  // motor de quiz
  function quiz(box, data) {
    var i = 0, ok = 0;
    function show() {
      if (i >= data.length) {
        box.innerHTML = '<div class="q">' + TX.score(ok, data.length) + '</div><div class="row"><button class="btn primary" type="button">' + TX.again + "</button></div>";
        $("button", box).onclick = function () { i = 0; ok = 0; show(); };
        return;
      }
      var d = data[i];
      box.innerHTML = '<div class="bar"><i style="width:' + (i / data.length * 100) + '%"></i></div><p class="tag">' + (d.t ? d.t + " · " : "") + TX.q(i + 1, data.length) + '</p><div class="q">' + d.q + '</div><div class="opts">' +
        d.o.map(function (o, k) { return '<button type="button" data-k="' + k + '">' + o + "</button>"; }).join("") + '</div><div class="fb" aria-live="polite"></div><div class="row"></div>';
      $$(".opts button", box).forEach(function (bt) {
        bt.onclick = function () {
          var k = +bt.getAttribute("data-k"), right = k === d.a;
          if (right) ok++;
          $$(".opts button", box).forEach(function (x, j) { x.disabled = true; if (j === d.a) x.classList.add("ok"); else if (j === k) x.classList.add("ko"); });
          $(".fb", box).innerHTML = "<b>" + (right ? TX.ok : TX.ko) + "</b> " + (d.x || "");
          var nx = document.createElement("button"); nx.type = "button"; nx.className = "btn primary"; nx.textContent = i + 1 < data.length ? TX.next : TX.end;
          nx.onclick = function () { i++; show(); };
          $(".row", box).appendChild(nx); nx.focus();
        };
      });
    }
    show();
  }
  $$(".quiz[data-quiz]").forEach(function (box) { quiz(box, JSON.parse(box.getAttribute("data-quiz"))); });

  // quiz grande con modos
  var big = $("#bigquiz");
  if (big) {
    var all = JSON.parse(big.getAttribute("data-all"));
    var seeded = function (arr, seed) { var a = arr.slice(), s = seed; for (var k = a.length - 1; k > 0; k--) { s = (s * 9301 + 49297) % 233280; var r = Math.floor(s / 233280 * (k + 1)); var t = a[k]; a[k] = a[r]; a[r] = t; } return a; };
    var d = new Date(), seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    var start = function (mode) {
      var set = mode === "diario" ? seeded(all, seed).slice(0, 10) : mode === "*" ? seeded(all, seed) : all.filter(function (x) { return mode.indexOf("n:") === 0 ? x.nivel === mode.slice(2) : x.tema === mode; });
      quiz(big, set);
    };
    $("#quiz-modes").addEventListener("click", function (e) { var mo = e.target.getAttribute("data-m"); if (!mo) return; $$("#quiz-modes button").forEach(function (x) { x.classList.toggle("on", x === e.target); }); start(mo); });
    start("diario");
  }

  // reflexión de personalidad
  var pf = $("#pers");
  if (pf) {
    var P = JSON.parse(pf.getAttribute("data-pers"));
    pf.addEventListener("submit", function (e) {
      e.preventDefault();
      var sum = {}, n = {};
      P.items.forEach(function (it, i) { var v = +pf["i" + i].value; if (it.r) v = 6 - v; sum[it.k] = (sum[it.k] || 0) + v; n[it.k] = (n[it.k] || 0) + 1; });
      var out = P.dims.map(function (d) {
        var m = sum[d.k] / n[d.k], pct = Math.round((m - 1) / 4 * 100);
        var txt = pct >= 60 ? d.alto : pct <= 40 ? d.bajo : (lang === "es" ? "Te sitúas en una zona intermedia: según el momento, te reconoces en ambos polos." : "You are in the middle range: depending on the moment, you recognise yourself in both ends.");
        return '<div class="box" style="margin-bottom:10px"><h4>' + d.t + '</h4><div class="quiz" style="padding:0;border:0;background:none"><div class="bar"><i style="width:' + pct + '%"></i></div></div><p style="margin:0">' + txt + "</p></div>";
      }).join("");
      var r = $("#pers-res");
      r.innerHTML = "<h2>" + (lang === "es" ? "Tu reflexión" : "Your reflection") + "</h2>" + out + '<p class="note">' + (lang === "es" ? "Estas barras solo resumen tus respuestas a diez frases. No son una medida validada ni un diagnóstico, y pueden cambiar según el momento y el contexto." : "These bars only summarise your answers to ten sentences. They are not a validated measure or a diagnosis, and they may change with time and context.") + "</p>";
      r.scrollIntoView({ behavior: "smooth" });
    });
  }


  // tests de libre uso: puntuación en el navegador
  var lt = $("#ltest");
  if (lt) {
    var D = JSON.parse(lt.getAttribute("data-test"));
    lt.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = $("#ltest-res"), raw = 0, miss = [], alert = false, fsets = $$("fieldset.lq", lt);
      D.items.forEach(function (it, i) {
        var c = $('input[name="i' + i + '"]:checked', lt);
        fsets[i].classList.toggle("miss", !c);
        if (!c) { miss.push(i); return; }
        raw += +c.value;
        if (D.alerta.indexOf(i) >= 0 && +c.value > 0) alert = true;
      });
      if (miss.length) { r.innerHTML = '<p class="note warn">' + D.tx.falta + "</p>"; fsets[miss[0]].scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      var sc = raw * D.mult, band = "";
      D.bandas.forEach(function (b) { if (sc >= b[0] && sc <= b[1]) band = b[2]; });
      var adv = D.consejo != null && (D.bajo ? sc < D.consejo : sc >= D.consejo);
      r.innerHTML = (alert ? '<div class="note crisis">' + D.tx.alerta + "</div>" : "") +
        '<div class="box lres"><h4>' + D.tx.res + '</h4><p class="lsc"><b>' + sc + "</b> " + D.tx.pts + " " + D.max + '</p><div class="quiz" style="padding:0;border:0;background:none"><div class="bar"><i style="width:' + Math.round(sc / D.max * 100) + '%"></i></div></div><p style="margin:0;font-size:17px"><b>' + band + "</b></p>" +
        (adv ? '<p style="margin:8px 0 0">' + D.tx.consejo + "</p>" : "") + '<p style="margin:8px 0 0;color:var(--mute)">' + D.tx.orient + "</p></div>";
      r.scrollIntoView({ behavior: "smooth" });
    });
  }

  // efecto Stroop
  var st = $("#stroop");
  if (st) {
    var C = lang === "es" ? [["ROJO", "#c0392b"], ["AZUL", "#2563eb"], ["VERDE", "#15803d"], ["AMARILLO", "#ca8a04"]] : [["RED", "#c0392b"], ["BLUE", "#2563eb"], ["GREEN", "#15803d"], ["YELLOW", "#ca8a04"]];
    var grid = $(".stroop", st), out = $(".res", st), stop = $('[data-s="stop"]', st), t0 = 0, cur = "", times = {};
    var mk = function (congr) {
      var h = ""; for (var k = 0; k < 12; k++) { var w = C[Math.floor(Math.random() * 4)], ink = w; if (!congr) { do { ink = C[Math.floor(Math.random() * 4)]; } while (ink === w); } else { w = ink; }
        h += congr ? '<span style="color:' + ink[1] + '">■■■■</span>' : '<span style="color:' + ink[1] + '">' + w[0] + "</span>"; }
      return h;
    };
    st.addEventListener("click", function (e) {
      var s = e.target.getAttribute("data-s"); if (!s) return;
      if (s === "stop") { if (!cur) return; times[cur] = (performance.now() - t0) / 1000; stop.disabled = true;
        out.innerHTML = (lang === "es" ? "Lista " : "List ") + cur + ": <b>" + times[cur].toFixed(1) + " s</b>" + (times.A && times.B ? (lang === "es" ? ". Diferencia: " : ". Difference: ") + "<b>" + (times.B - times.A).toFixed(1) + " s</b>" + (lang === "es" ? " más con las palabras que nombran otro color." : " more with words naming another colour.") : ""); cur = ""; return; }
      cur = s; grid.innerHTML = mk(s === "A"); t0 = performance.now(); stop.disabled = false; stop.focus(); out.textContent = "";
    });
  }
})();

/* ===== Portada: una sola animación discreta (las fotos cambian de una en una, con pausa) y apariciones al bajar ===== */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var box = document.querySelector(".heroimgs");
  var btn = document.querySelector(".mpause");
  if (box && !reduce) {
    var slots = [].slice.call(box.querySelectorAll(".visual"));
    var pool = [];
    try { pool = JSON.parse(box.getAttribute("data-pool") || "[]"); } catch (e) {}
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var showing = {}, cursor = 0, turn = 0, paused = false, timer = null;
    slots.forEach(function (s) { var im = s.querySelector("img"); if (im) showing[im.getAttribute("src")] = 1; });
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var next = function () {
      for (var pass = 0; pass < 2; pass++) for (var k = 0; k < pool.length; k++) {
        var p = pool[(cursor + k) % pool.length];
        if (showing[p.i] || (pass === 0 && p.a < 1.2)) continue;
        cursor = (cursor + k + 1) % pool.length; return p;
      }
      return null;
    };
    var swap = function (slot, idx) {
      var p = next(); if (!p) return;
      var pre = new Image();
      pre.onload = function () {
        swap.err = 0;
        var old = slot.querySelector("img"); if (old) delete showing[old.getAttribute("src")];
        showing[p.i] = 1;
        var L = document.createElement("div");
        L.className = "layer";
        var pos = p.a < 1 ? "center 22%" : (p.a < 1.25 ? "center 32%" : "center");
        L.innerHTML = '<img src="' + esc(p.i) + '" alt="' + esc(p.t) + '" style="object-position:' + pos + '"><span><small>' + esc(p.k) + "</small>" + esc(p.t) + (p.c ? '<em class="vc">' + esc(p.c) + "</em>" : "") + "</span>";
        [].forEach.call(slot.querySelectorAll(":scope > span, .layer > span"), function (s) { s.style.transition = "opacity .3s"; s.style.opacity = 0; });
        slot.appendChild(L); slot.href = p.u;
        if (idx === 0) { var hc = document.querySelector(".hcred"); if (hc) { hc.style.transition = "opacity .5s"; hc.style.opacity = 0; hc.style.visibility = "hidden"; } }
        setTimeout(function () { [].forEach.call(slot.children, function (c) { if (c !== L) c.remove(); }); }, 1200);
      };
      pre.onerror = function () { if ((swap.err = (swap.err || 0) + 1) < 6) swap(slot, idx); };
      pre.src = p.i;
    };
    var tick = function () { if (!paused && !document.hidden) { swap(slots[turn % slots.length], turn % slots.length); turn++; } };
    if (pool.length > slots.length) {
      timer = setInterval(tick, 8000);
      if (btn) {
        btn.hidden = false;
        btn.addEventListener("click", function () {
          paused = !paused;
          btn.setAttribute("aria-pressed", paused ? "true" : "false");
          btn.textContent = paused ? btn.getAttribute("data-play") : btn.getAttribute("data-pause");
        });
      }
    }
  }
  if (reduce || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("rv-on");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; el.classList.add("in"); io.unobserve(el);
      setTimeout(function () { el.classList.remove("rv", "in"); el.style.transitionDelay = ""; }, 1200);
    });
  }, { rootMargin: "0px 0px -6% 0px" });
  [].forEach.call(document.querySelectorAll("main .card, main .door, main .era, main .shead, main .dark2, main .fam, .prose .fig"), function (el, n) {
    var r = el.getBoundingClientRect(); if (r.top < innerHeight * 0.9) return;
    el.classList.add("rv"); el.style.transitionDelay = (n % 4) * 70 + "ms"; io.observe(el);
  });
})();

/* ejemplos de búsqueda de la portada */
(function () {
  var q = document.getElementById("q"); if (!q) return;
  [].forEach.call(document.querySelectorAll(".qchip"), function (b) {
    b.addEventListener("click", function () { q.value = b.getAttribute("data-q"); q.dispatchEvent(new Event("input", { bubbles: true })); q.focus(); });
  });
})();

/* ampliar fotos al pulsarlas */
(function () {
  var es = (document.documentElement.lang || "es").slice(0, 2) === "es";
  var imgs = [].slice.call(document.querySelectorAll(".prose figure img, .prose p > img, .ficha img, .tlimg img")).filter(function (im) { return !im.closest("a"); });
  if (!imgs.length) return;
  var box = document.createElement("div");
  box.className = "lbox"; box.hidden = true;
  box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", es ? "Imagen ampliada" : "Enlarged image");
  box.innerHTML = '<button type="button" class="lbx" aria-label="' + (es ? "Cerrar" : "Close") + '">×</button><figure><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(box);
  var bi = box.querySelector("img"), bc = box.querySelector("figcaption"), bx = box.querySelector(".lbx"), last = null;
  var close = function () { box.hidden = true; document.documentElement.classList.remove("lbox-on"); if (last) last.focus(); };
  var open = function (im) {
    last = im; bi.src = im.currentSrc || im.src; bi.alt = im.alt;
    var fc = (im.closest("figure") && im.closest("figure").querySelector("figcaption")) || (im.closest(".ficha") && im.closest(".ficha").querySelector(".fcred"));
    var nm = im.closest(".ficha") && im.closest(".ficha").querySelector("h4");
    bc.innerHTML = (nm ? "<strong>" + nm.textContent + "</strong><br>" : "") + (fc ? fc.innerHTML : (im.alt || "")); bc.hidden = !bc.innerHTML;
    box.hidden = false; document.documentElement.classList.add("lbox-on"); bx.focus();
  };
  imgs.forEach(function (im) {
    im.classList.add("zoomable"); im.tabIndex = 0; im.setAttribute("role", "button");
    im.setAttribute("aria-label", (es ? "Ampliar imagen: " : "Enlarge image: ") + (im.alt || ""));
    im.addEventListener("click", function () { open(im); });
    im.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(im); } });
  });
  box.addEventListener("click", function (e) { if (e.target === box || e.target === bx || e.target === bi) close(); });
  document.addEventListener("keydown", function (e) { if (!box.hidden && (e.key === "Escape" || e.key === "Tab")) { if (e.key === "Escape") close(); else { e.preventDefault(); bx.focus(); } } });
})();

/* organo-portada v1: detener animación y ampliar el órgano de la portada */
(function () {
  "use strict";
  var K = "organ-rm", mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  function still() { try { if (localStorage.getItem(K) === "1") return true; } catch (e) {} return !!(mq && mq.matches); }
  function apply() {
    var s = still();
    [].slice.call(document.querySelectorAll("img[data-still]")).forEach(function (im) {
      if (!im.dataset.anim) im.dataset.anim = im.getAttribute("src");
      var w = s ? im.dataset.still : im.dataset.anim; if (im.getAttribute("src") !== w) im.setAttribute("src", w);
    });
    [].slice.call(document.querySelectorAll("[data-organ-rm]")).forEach(function (b) {
      b.setAttribute("aria-pressed", String(s)); b.textContent = s ? b.dataset.on : b.dataset.off;
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-organ-rm]") : null;
    if (b) { try { localStorage.setItem(K, still() ? "0" : "1"); } catch (x) {} apply(); return; }
    var z = e.target.closest ? e.target.closest("[data-organ-zoom]") : null, dz = document.getElementById("organ-zoom");
    if (z) {
      var src = still() ? z.dataset.zoomStill : z.dataset.zoom;
      if (!dz || !dz.showModal) { window.open(src, "_blank", "noopener"); return; }
      dz.querySelector("img").src = src; dz.showModal(); return;
    }
    if (dz && (e.target === dz || (e.target.closest && e.target.closest("[data-organ-close]")))) dz.close();
  });
  if (mq && mq.addEventListener) mq.addEventListener("change", apply);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
})();
