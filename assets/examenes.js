/* Exámenes tipo test · motor reutilizable para las webs «pedia».
   Lee los datos de <script type="application/json" id="ex-data"> y pinta el examen en #ex-app.
   Sin dependencias y sin guardar datos del usuario. */
(function () {
  "use strict";
  var app = document.getElementById("ex-app"), src = document.getElementById("ex-data");
  if (!app || !src) return;
  var D = JSON.parse(src.textContent), T = window.EX_TX || D.tx, QS = D.qs;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var L = ["A", "B", "C", "D", "E", "F"];
  var SMALL = QS.length <= 10; // versión gratuita reducida (p. ej. 5 preguntas): sin filtros
  var cfg = { c: "*", l: "*", n: SMALL ? 0 : 20, m: "practica" };
  var run = null;

  function pool() { return QS.filter(function (q) { return (cfg.c === "*" || q.c === cfg.c) && (cfg.l === "*" || q.l === cfg.l); }); }

  function chips(name, items, val) {
    return '<div class="filters ex-chips" role="group" data-k="' + name + '">' + items.map(function (it) {
      return '<button type="button" data-v="' + esc(it[0]) + '"' + (String(it[0]) === String(val) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + ">" + esc(it[1]) + "</button>";
    }).join("") + "</div>";
  }

  function setup() {
    run = null;
    var cats = [["*", T.allCats]].concat(Object.keys(D.cats).map(function (k) { return [k, D.cats[k]]; }));
    var lv = [["*", T.allLevels]].concat(Object.keys(D.levels).map(function (k) { return [k, D.levels[k]]; }));
    var ns = D.qs.length <= 10 ? [[0, T.all]] : [[10, "10"], [20, "20"], [40, "40"], [0, T.all]];
    var ms = [["practica", T.practice], ["examen", T.exam]];
    app.innerHTML =
      '<div class="ex-setup">' +
      "<h2>" + esc(T.setupTitle) + "</h2>" +
      (SMALL ? "" : '<p class="ex-lab">' + esc(T.block) + "</p>" + chips("c", cats, cfg.c) +
      '<p class="ex-lab">' + esc(T.level) + "</p>" + chips("l", lv, cfg.l) +
      '<p class="ex-lab">' + esc(T.howMany) + "</p>" + chips("n", ns, cfg.n)) +
      '<p class="ex-lab">' + esc(T.mode) + "</p>" + chips("m", ms, cfg.m) +
      '<p class="ex-hint" id="ex-hint"></p>' +
      '<p class="actions"><button type="button" class="btn primary" id="ex-go">' + esc(T.start) + "</button></p>" +
      "</div>";
    var hint = function () {
      var p = pool().length, n = cfg.n && cfg.n < p ? cfg.n : p;
      $("#ex-hint").textContent = T.available(p, n) + " " + (cfg.m === "practica" ? T.practiceHint : T.examHint);
      $("#ex-go").disabled = !p;
    };
    $$(".ex-chips", app).forEach(function (g) {
      g.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        var k = g.getAttribute("data-k"), v = b.getAttribute("data-v");
        cfg[k] = k === "n" ? parseInt(v, 10) : v;
        $$("button", g).forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
        hint();
      });
    });
    $("#ex-go").addEventListener("click", function () { start(pool()); });
    hint();
  }

  function start(list) {
    var qs = shuffle(list);
    if (cfg.n && cfg.n < qs.length) qs = qs.slice(0, cfg.n);
    run = { qs: qs.map(function (q) { return { q: q, ord: shuffle(q.o.map(function (_, i) { return i; })), pick: null }; }), i: 0, t0: Date.now(), mode: cfg.m };
    show();
    app.scrollIntoView({ block: "start" });
  }

  function show() {
    var r = run, it = r.qs[r.i], q = it.q, n = r.qs.length, done = it.pick !== null, prac = r.mode === "practica";
    var opts = it.ord.map(function (oi, k) {
      var cls = "";
      if (done && prac) cls = oi === 0 ? "ok" : (oi === it.pick ? "ko" : "");
      else if (done && oi === it.pick) cls = "sel";
      return '<button type="button" data-o="' + oi + '" class="' + cls + '"' + (done && prac ? " disabled" : "") + '><b class="ex-l">' + L[k] + "</b> " + esc(q.o[oi]) + "</button>";
    }).join("");
    var fb = "";
    if (done && prac) {
      fb = '<div class="ex-fb ' + (it.pick === 0 ? "good" : "bad") + '" role="status"><b>' + esc(it.pick === 0 ? T.ok : T.ko) + "</b> " +
        (it.pick === 0 ? "" : esc(T.rightWas) + " <b>" + L[it.ord.indexOf(0)] + "</b>. ") + esc(q.x) + review(q) + "</div>";
    }
    var last = r.i === n - 1;
    app.innerHTML =
      '<div class="quiz ex-run">' +
      '<div class="bar"><i style="width:' + Math.round((r.i + (done ? 1 : 0)) / n * 100) + '%"></i></div>' +
      '<p class="ex-meta"><span>' + esc(T.qn(r.i + 1, n)) + '</span><span class="tag">' + esc(D.cats[q.c]) + '</span><span class="pill">' + esc(D.levels[q.l]) + "</span></p>" +
      '<p class="q" id="ex-q">' + esc(q.q) + "</p>" +
      '<div class="opts" role="group" aria-labelledby="ex-q">' + opts + "</div>" + fb +
      '<div class="ex-nav">' +
      (r.i > 0 && !prac ? '<button type="button" class="btn" id="ex-prev">' + esc(T.prev) + "</button>" : "") +
      '<button type="button" class="btn primary" id="ex-next"' + (done ? "" : " disabled") + ">" + esc(last ? T.finish : T.next) + "</button>" +
      '<button type="button" class="btn ex-quit" id="ex-quit">' + esc(T.quit) + "</button>" +
      "</div></div>";
    $$(".opts button", app).forEach(function (b) {
      b.addEventListener("click", function () {
        if (prac && it.pick !== null) return;
        it.pick = parseInt(b.getAttribute("data-o"), 10);
        show();
        var nx = $("#ex-next"); if (nx) nx.focus();
      });
    });
    $("#ex-next").addEventListener("click", function () { if (last) results(); else { r.i++; show(); } });
    var pv = $("#ex-prev"); if (pv) pv.addEventListener("click", function () { r.i--; show(); });
    $("#ex-quit").addEventListener("click", function () { results(); });
  }

  function review(q) {
    return q.r ? ' <a class="ex-link" href="' + esc(D.base + q.r) + '">' + esc(T.review) + " " + esc(q.t) + " →</a>" : "";
  }

  function results() {
    var r = run, ans = r.qs.filter(function (it) { return it.pick !== null; }), ok = ans.filter(function (it) { return it.pick === 0; });
    var n = r.qs.length, pct = n ? Math.round(ok.length / n * 100) : 0, mins = Math.max(1, Math.round((Date.now() - r.t0) / 60000));
    var band = pct >= 90 ? T.b4 : pct >= 70 ? T.b3 : pct >= 50 ? T.b2 : T.b1;
    var by = {};
    r.qs.forEach(function (it) { var c = it.q.c; by[c] = by[c] || [0, 0]; by[c][1]++; if (it.pick === 0) by[c][0]++; });
    var rows = Object.keys(by).map(function (c) { return "<tr><td>" + esc(D.cats[c]) + "</td><td>" + by[c][0] + " / " + by[c][1] + "</td></tr>"; }).join("");
    var wrong = r.qs.filter(function (it) { return it.pick !== 0; });
    var list = wrong.map(function (it, k) {
      var q = it.q;
      return '<li><p class="ex-wq">' + esc(q.q) + "</p>" +
        (it.pick === null ? '<p class="ex-ans">' + esc(T.unanswered) + "</p>" : '<p class="ex-ans bad">' + esc(T.yours) + " " + esc(q.o[it.pick]) + "</p>") +
        '<p class="ex-ans good">' + esc(T.right) + " " + esc(q.o[0]) + "</p><p>" + esc(q.x) + review(q) + "</p></li>";
    }).join("");
    app.innerHTML =
      '<div class="box ex-res">' +
      "<h2>" + esc(T.result) + "</h2>" +
      '<p class="ex-score"><b>' + ok.length + "</b> / " + n + " · " + pct + " %</p>" +
      '<div class="quiz" style="padding:0;border:0;background:none;max-width:none"><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<p class="ex-band">' + esc(band) + "</p>" +
      '<p class="ex-small">' + esc(T.stats(ans.length, n, mins)) + "</p>" +
      '<div class="table-scroll"><table class="qtable ex-by"><thead><tr><th>' + esc(T.block) + "</th><th>" + esc(T.hits) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<p class="actions">' + (wrong.length ? '<button type="button" class="btn primary" id="ex-redo">' + esc(T.redo(wrong.length)) + "</button> " : "") +
      '<button type="button" class="btn" id="ex-new">' + esc(T.again) + "</button></p>" +
      (wrong.length ? "<h3>" + esc(T.toReview) + '</h3><ol class="ex-wrong">' + list + "</ol>" : "<p>" + esc(T.perfect) + "</p>") +
      "</div>";
    var rd = $("#ex-redo");
    if (rd) rd.addEventListener("click", function () { var keep = cfg.n; cfg.n = 0; start(wrong.map(function (it) { return it.q; })); cfg.n = keep; });
    $("#ex-new").addEventListener("click", setup);
    app.scrollIntoView({ block: "start" });
  }

  document.addEventListener("keydown", function (e) {
    if (!run || !app.contains(document.activeElement) && document.activeElement !== document.body) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key.toUpperCase(), i = L.indexOf(k); if (i < 0) i = "1234".indexOf(k);
    var bs = $$(".ex-run .opts button", app);
    if (i >= 0 && bs[i] && !bs[i].disabled) { e.preventDefault(); bs[i].click(); }
    else if (k === "ENTER") { var nx = $("#ex-next"); if (nx && !nx.disabled && document.activeElement !== nx) { e.preventDefault(); nx.click(); } }
  });

  setup();
})();
