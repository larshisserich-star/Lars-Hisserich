// Illustrationen der Lernseite. window.F[id](el) zeichnet in ein leeres div.fig. Farben nur über CSS-Variablen.
(function () {
'use strict';
var F = window.F = window.F || {};
var uidN = 0;
function uid(p) { uidN += 1; return 'f-' + p + '-' + uidN; }
function h(el, html) { el.innerHTML = '<div class="f-root">' + html + '</div>'; return el.firstChild; }
function $(r, s) { return r.querySelector(s); }
function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function de(x, d) { return x.toFixed(d).replace('.', ',').replace('-', '−'); }

function svg(w, ht, inner, label, cls) {
  return '<svg class="f-svg ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + ht + '" width="' + w + '" height="' + ht + '"' +
    (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true"') + '>' + inner + '</svg>';
}
function txt(x, y, s, o) {
  o = o || {};
  return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || 'middle') + '" class="' + (o.c || 'f-t') + '"' +
    ' font-size="' + (o.s || 14) + '"' + (o.b ? ' font-weight="700"' : '') + '>' + esc(s) + '</text>';
}
function lines(x, y, arr, o) {
  var lh = (o && o.lh) || ((o && o.s) || 14) * 1.2;
  return arr.map(function (s, i) { return txt(x, y + i * lh, s, o); }).join('');
}
function path(d, c) { return '<path d="' + d + '" class="' + (c || 'f-s') + '"/>'; }
function rect(x, y, w, ht, c, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + ht + '" rx="' + (r || 0) + '" class="' + c + '"/>'; }
function circ(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="' + c + '"/>'; }
function head(x, y, ang, c) { // Pfeilspitze bei x,y, Richtung ang (Grad)
  return '<path d="M0 0L-10 -6L-10 6Z" class="' + (c || 'f-ink') + '" transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')"/>';
}
function arrow(x1, y1, x2, y2) {
  return path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2) + head(x2, y2, Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI);
}
// Figurenfamilie: Mensch (Kopf, Schultern) und Agent (Kasten mit Antenne). x = Mitte, y = Oberkante, s = Maßstab
function person(x, y, s, c) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' +
    circ(0, 12, 11, c || 'f-y f-edge') + path('M-21 56v-12c0-11 9-18 21-18s21 7 21 18v12z', c || 'f-y f-edge') + '</g>';
}
function robot(x, y, s) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' +
    path('M0 10V2', 'f-s') + circ(0, 1, 3, 'f-ink') + rect(-18, 10, 36, 27, 'f-bg f-edge', 7) +
    circ(-7, 23, 3.5, 'f-ink') + circ(7, 23, 3.5, 'f-ink') + rect(-13, 40, 26, 16, 'f-soft f-edge', 4) + '</g>';
}
function responsive(host, draw) {
  var last = 0, pending = false;
  function run() {
    pending = false;
    var w = Math.floor(host.clientWidth);
    if (w && w !== last) { last = w; draw(w); }
  }
  if (window.ResizeObserver) {
    new ResizeObserver(function () { if (!pending) { pending = true; requestAnimationFrame(run); } }).observe(host);
  }
  run();
  return function () { last = 0; run(); };
}
function panel(art, title, text) {
  return '<div class="f-panel">' + art + '<div class="f-cap"><b>' + title + '</b>' + (text ? '<span>' + text + '</span>' : '') + '</div></div>';
}

/* ---------- Kapitel I ---------- */
F.delta = function (el) {
  var tech = [['Machine Learning', 2016, 3], ['Blockchain', 2020, 3], ['GenAI', 2023, 2], ['KI-Agenten', 2025, null]];
  var area = [['Support Functions', 15, 20], ['Demand Generation', 16, 22], ['Strategy', 9, 15], ['Supply Chain', 9, 13], ['Products & Services', 17, 19]];
  var a = tech.map(function (t) {
    var q = t[2] === null;
    return '<div class="f-col"><div class="f-colbox"><div class="f-colbar' + (q ? ' f-open' : '') + '" style="height:' + (q ? 100 : t[2] / 3 * 100) + '%"><b>' + (q ? '?' : t[2] + ' Jahre') + '</b></div></div>' +
      '<div class="f-colname"><b>' + t[0] + '</b><span>' + t[1] + '</span></div></div>';
  }).join('');
  var b = area.map(function (x) {
    function row(name, v, c) {
      return '<div class="f-hrow"><span>' + name + '</span><div class="f-track"><i class="' + c + '" style="width:' + (v / 22 * 100) + '%"></i></div><b>' + v + ' %</b></div>';
    }
    return '<div class="f-group"><p><b>' + x[0] + '</b> <span class="f-mute">Abstand ' + (x[2] - x[1]) + ' Punkte</span></p>' + row('Deutschland', x[1], 'f-bar-y') + row('weltweit', x[2], 'f-bar-ink') + '</div>';
  }).join('');
  h(el, '<p class="f-h">Vom Hype bis zur Nutzung</p><div class="f-cols" role="img" aria-label="Machine Learning 2016: 3 Jahre, Blockchain 2020: 3 Jahre, GenAI 2023: 2 Jahre, KI-Agenten 2025: offen">' + a + '</div>' +
    '<p class="f-h">Nutzung: Deutschland und weltweit</p><div class="f-groups">' + b + '</div>');
};

F.collab = function (el) {
  var s1 = svg(220, 130, person(68, 45, 1.25) + robot(152, 45, 1.25) + path('M98 92H122', 'f-s'), 'Eine Person und ein Agent nebeneinander');
  var s2 = svg(220, 130, person(40, 45, 1.25) + path('M68 82H92', 'f-s') + rect(92, 30, 122, 94, 'f-s f-dash', 12) +
    robot(113, 52, 0.95) + robot(153, 52, 0.95) + robot(193, 52, 0.95), 'Eine Person im Team mit drei Agenten');
  var bots = '';
  [30, 68, 106, 144, 182].length; 
  var xs = [20, 56, 92, 128, 164, 200];
  xs.forEach(function (x) { bots += path('M110 62V70H' + x + 'V80') + robot(x, 82, 0.8); });
  var s3 = svg(220, 130, person(110, 2, 1.05) + bots, 'Eine Person führt sechs Agenten');
  h(el, '<div class="f-panels">' +
    panel(s1, 'Human with assistant', 'Jede Person hat einen Assistenten.') +
    panel(s2, 'Human-agent teams', 'Agenten sind digitale Kollegen.') +
    panel(s3, 'Human-led, agent-operated', 'Mensch gibt die Richtung vor, Agenten führen aus.') + '</div>');
};

F.maturity = function (el) {
  var r = h(el, '<div></div>');
  responsive(r, function (W) {
    var w = Math.min(W, 640), H = 280, sw = w / 4, names = ['Novice', 'Follower', 'Vanguard', 'Pioneer'], hs = [50, 85, 150, 200];
    var s = '';
    names.forEach(function (n, i) {
      var y = H - hs[i] - 2;
      s += rect(i * sw + 2, y, sw - 4, hs[i], (i === 2 ? 'f-y' : 'f-soft') + ' f-edge', 4) + txt(i * sw + sw / 2, y + 28, n, { s: w < 420 ? 15 : 18, b: 1, c: i === 2 ? 'f-on' : 'f-t' });
    });
    var x1 = sw * 1.5, y1 = H - 85 - 8, x2 = sw * 2.5, y2 = H - 150 - 10;
    s += '<path d="M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + (y2 - 75) + ' ' + x2 + ' ' + (y2 - 75) + ' ' + x2 + ' ' + (y2 - 12) + '" class="f-s f-big"/>';
    s += '<path d="M0 0L-16 -10L-16 10Z" class="f-ink" transform="translate(' + x2 + ' ' + y2 + ') rotate(90)"/>';
    var bw = Math.min(sw * 2 - 10, 240);
    s += rect(2, 4, bw, 78, 'f-y', 6) + lines(2 + bw / 2, 26, ['Neuerfindung,', 'Governance,', 'Low-Code'], { s: 16, b: 1, c: 'f-on', lh: 23 });
    r.innerHTML = svg(w, H, s, 'Reifegrade Novice, Follower, Vanguard, Pioneer. Der Sprung von Follower zu Vanguard braucht Neuerfindung, Governance und Low-Code.');
  });
};

F.hurdles = function (el) {
  var names = [['Operatio-', 'nalisierung'], ['Datenreife'], ['Wirkung'], ['Kompetenzen'], ['Führung'], ['Regulierung']];
  var r = h(el, '<div></div>');
  responsive(r, function (W) {
    var w = Math.min(W, 760), per = w >= 700 ? 6 : 3, rows = 6 / per, rh = 140, sw = w / per, s = '';
    for (var row = 0; row < rows; row++) {
      var top = row * rh;
      s += rect(0, top + 66, w, 24, 'f-soft', 0) + path('M0 ' + (top + 66) + 'H' + w) + path('M0 ' + (top + 90) + 'H' + w);
      for (var c = 0; c < per; c++) {
        var i = row * per + c, cx = sw * c + sw / 2, bw = Math.min(sw - 26, 72), l = cx - bw / 2, rr = cx + bw / 2;
        s += path('M' + l + ' ' + (top + 80) + 'V' + (top + 20) + 'M' + rr + ' ' + (top + 80) + 'V' + (top + 20) + 'M' + (l - 2) + ' ' + (top + 80) + 'h16M' + (rr - 2) + ' ' + (top + 80) + 'h16', 'f-s f-big');
        s += rect(l - 4, top + 12, bw + 8, 18, 'f-y f-edge', 2);
        for (var k = 1; k < 4; k++) { var sx = l - 4 + (bw + 8) * k / 4; s += path('M' + (sx + 4) + ' ' + (top + 12) + 'L' + (sx - 4) + ' ' + (top + 30)); }
        var nm = names[i];
        if (nm.length > 1 && sw >= 170) nm = ['Operationalisierung'];
        s += lines(cx, top + 109, nm, { s: sw < 110 ? 14 : 15, b: 1, lh: 17 });
      }
    }
    r.innerHTML = svg(w, rows * rh, s, 'Sechs Hürden auf der Laufbahn: Operationalisierung, Datenreife, Wirkung, Kompetenzen, Führung, Regulierung');
  });
};

/* ---------- Kapitel II/1 ---------- */
F.timeline = function (el) {
  var ev = [['1950', 'Turing', .18], ['1956', 'Dartmouth', .36], ['1986', 'Hype-Hoch', .74], ['1990er', 'KI-Winter', .06], ['1997', 'Deep Blue', .3],
    ['2016', 'AlphaGo', .62], ['2020', 'AlphaFold', .76], ['2022', 'ChatGPT', 1]];
  var r = h(el, '<div></div><p class="f-note">schematisch: KI-Interesse 1950 bis 2026, Höhe und Abstände nicht maßstäblich</p>').firstChild;
  function curve(p) {
    var d = 'M' + p[0][0] + ' ' + p[0][1];
    for (var i = 1; i < p.length; i++) {
      var a = p[i - 1], b = p[i], m = p.vert ? (a[1] + b[1]) / 2 : (a[0] + b[0]) / 2;
      d += p.vert ? 'C' + a[0] + ' ' + m + ' ' + b[0] + ' ' + m + ' ' + b[0] + ' ' + b[1] : 'C' + m + ' ' + a[1] + ' ' + m + ' ' + b[1] + ' ' + b[0] + ' ' + b[1];
    }
    return d;
  }
  responsive(r, function (W) {
    var s = '', p, i, label = 'Schematische Kurve: 1950 Turing, 1956 Dartmouth, 1986 Hype-Hoch, danach KI-Winter, 1997 Deep Blue, 2016 AlphaGo, 2020 AlphaFold, 2022 ChatGPT';
    if (W >= 660) {
      var w = Math.min(W, 760), H = 300, step = (w - 90) / 7;
      p = ev.map(function (e, i) { return [45 + i * step, 250 - e[2] * 190]; });
      var end = p[7];
      s += path(curve(p) + 'L' + end[0] + ' 268L45 268Z', 'f-y') + path(curve(p), 'f-s f-big') + path('M10 268H' + (w - 10));
      p.forEach(function (q, i) {
        var e = ev[i], below = i === 3;
        s += circ(q[0], q[1], 6, 'f-bg f-edge');
        s += lines(q[0], q[1] - 32, [e[1]], { s: 14, b: 1 }) + txt(q[0], 290, e[0], { s: 14, c: 'f-mu' });
      });
      r.innerHTML = svg(w, H, s, label);
    } else {
      var vw = Math.min(W, 460), gap = 54, H2 = 8 * gap + 10, x0 = 66, span = Math.max(60, vw - x0 - 130);
      p = ev.map(function (e, i) { return [x0 + e[2] * span, 30 + i * gap]; });
      p.vert = true;
      s += path(curve(p) + 'L' + x0 + ' ' + p[7][1] + 'L' + x0 + ' 30Z', 'f-y') + path(curve(p), 'f-s f-big') + path('M' + x0 + ' 10V' + (H2 - 10));
      p.forEach(function (q, i) {
        s += circ(q[0], q[1], 6, 'f-bg f-edge') + txt(x0 - 10, q[1] + 5, ev[i][0], { a: 'end', c: 'f-mu' });
        s += txt(q[0] + 13, q[1] + 5, ev[i][1], { a: 'start', s: 15, b: 1, c: 'f-t f-halo' });
      });
      r.innerHTML = svg(vw, H2, s, label);
    }
  });
};

F.nested = function (el) {
  var k = ['AI', 'ML', 'DL', 'GenAI', 'LLM'];
  var def = ['Systeme, die menschliche Intelligenz simulieren, wahrnehmen, entscheiden und für ein Ziel handeln.',
    'Lernt aus Daten und wird besser, ohne dass jede Regel programmiert wird.', 'Machine Learning mit neuronalen Netzen in vielen Schichten.',
    'Erzeugt neue Inhalte wie Text, Bild, Video, Audio.', 'Teil der GenAI, trainiert auf riesigen Textmengen.'];
  var long = ['Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'Generative AI', 'Large Language Model'];
  var sel = 3, id = uid('def');
  var r = h(el, '<div class="f-center"></div><div class="f-btns">' + k.map(function (n, i) {
    return '<button type="button" class="f-btn" data-i="' + i + '" aria-controls="' + id + '">' + n + '</button>';
  }).join('') + '</div><p class="f-out" id="' + id + '" aria-live="polite"></p>');
  var host = r.firstChild;
  function show() {
    $$(r, '.f-ring').forEach(function (c) { c.classList.toggle('f-sel', +c.getAttribute('data-i') === sel); });
    $$(r, 'text[data-i]').forEach(function (c) { c.setAttribute('class', +c.getAttribute('data-i') === sel ? 'f-on' : 'f-t'); });
    $$(r, '.f-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-i') === sel)); });
    $(r, '.f-out').innerHTML = '<b>' + long[sel] + ':</b> ' + def[sel];
  }
  responsive(host, function (W) {
    var S = Math.min(W, 380), f = [1, .82, .63, .45, .27], s = '';
    k.forEach(function (n, i) {
      var rad = S * f[i] / 2 - 2, cy = S - 2 - rad;
      s += '<circle cx="' + S / 2 + '" cy="' + cy + '" r="' + rad + '" class="f-ring" data-i="' + i + '"/>';
    });
    k.forEach(function (n, i) {
      var y = i === 4 ? S - 2 - S * f[i] / 2 + 6 : S - S * f[i] + S * .09;
      s += '<text x="' + S / 2 + '" y="' + y + '" data-i="' + i + '" text-anchor="middle" font-size="17" font-weight="700">' + n + '</text>';
    });
    host.innerHTML = svg(S, S, s, 'Ineinander liegende Kreise: AI enthält ML, ML enthält DL, DL enthält GenAI, GenAI enthält LLM', 'f-tap');
    show();
  });
  r.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-i]') : null;
    if (t) { sel = +t.getAttribute('data-i'); show(); }
  });
};

F.levels = function (el) {
  var a = svg(200, 120,
    circ(42, 60, 22, 'f-y f-edge') + circ(36, 60, 6, 'f-bg f-edge') + path('M64 55h42v10h-8v12h-9v-12h-7v8h-8v-8H64z', 'f-y f-edge') +
    path('M138 56V42a20 20 0 0 1 40 0v14', 'f-s f-big') + rect(128, 54, 60, 46, 'f-soft f-edge', 7) + circ(158, 72, 6, 'f-ink') + path('M158 76v10', 'f-s f-big'),
    'Ein Schlüssel passt in ein Schloss');
  var b = svg(200, 120,
    path('M55 76L20 40q-6-12 6-12l48 46z', 'f-bg f-edge') + path('M78 72V14l10-8 4 10v56z', 'f-soft f-edge') +
    path('M112 72l14-48h10l-12 50z', 'f-bg f-edge') + path('M140 76q30-14 36-40q6 2 6 12q-4 30-36 42z', 'f-soft f-edge') +
    path('M86 24l6 6-6 6 6 6-6 6 6 6', 'f-s') + rect(36, 70, 128, 38, 'f-y f-edge', 19) + circ(56, 89, 5, 'f-bg f-edge') + circ(144, 89, 5, 'f-bg f-edge') +
    path('M100 80v18M91 89h18', 'f-s f-big'), 'Schweizer Taschenmesser mit vielen Klingen');
  var c = svg(200, 120, circ(100, 30, 22, 'f-s f-dash') + path('M55 116v-22c0-24 20-36 45-36s45 12 45 36v22z', 'f-s f-dash') + txt(100, 40, '?', { s: 28, b: 1 }) , 'Gestrichelte Silhouette eines Menschen');
  h(el, '<div class="f-panels">' +
    panel(a, 'Narrow AI', 'Ein Schlüssel, ein Schloss: Kreditscoring.') +
    panel(b, 'General-Purpose AI', 'Ein Werkzeug, viele Aufgaben: Sprachmodell.') +
    panel(c, 'AGI', 'Forschungsziel, noch nicht da.') + '</div>');
};

function gauge(marks, band, label) {
  var cx = 112, cy = 116, R = 86;
  function pt(v, rad) { var a = Math.PI * (1 - v / 100); return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad]; }
  function arc(v1, v2) { var p = pt(v1, R), q = pt(v2, R); return 'M' + p[0] + ' ' + p[1] + 'A' + R + ' ' + R + ' 0 0 1 ' + q[0] + ' ' + q[1]; }
  var s = '<path d="' + arc(0, 100) + '" class="f-rail"/>';
  if (band) s += '<path d="' + arc(band[0], band[1]) + '" class="f-rail f-rail-y"/>';
  marks.forEach(function (m) {
    var p = pt(m[0], R - 4);
    s += path('M' + cx + ' ' + cy + 'L' + p[0] + ' ' + p[1], m[2] ? 'f-s f-dash' : 'f-s f-big');
    var q = pt(m[0], R + 20), al = m[0] > 80 ? 'end' : m[0] < 20 ? 'start' : 'middle';
    s += txt(al === 'end' ? 226 : al === 'start' ? 2 : q[0], al === 'end' ? q[1] - 8 : al === 'start' ? q[1] - 6 : q[1] + 2, m[1], { s: 14, b: 1, a: al });
  });
  s += circ(cx, cy, 8, 'f-y f-edge') + txt(26, 138, '0 %', { c: 'f-mu' }) + txt(198, 138, '100 %', { c: 'f-mu' });
  return svg(228, 144, '<g>' + s + '</g>', label);
}
F.bench = function (el) {
  var a = gauge([[60, 'Mensch 60'], [95, 'KI 95']], null, 'ARC-AGI-2: Mensch 60 Prozent, beste KI September 2026 95 Prozent');
  var b = gauge([[9, 'Start', 1], [62.5, 'Okt 2026']], [60, 65], 'Humanity’s Last Exam: Start unter 10 Prozent, Oktober 2026 60 bis 65 Prozent');
  var c = svg(220, 138, circ(110, 72, 60, 'f-soft f-edge') + path('M110 72V12A60 60 0 0 1 140 124Z', 'f-y') +
    path('M110 72V24M110 72L134 114', 'f-s f-big') + circ(110, 72, 5, 'f-ink') + path('M110 14v8M170 72h-8M110 130v-8M50 72h8') +
    txt(146, 62, '~5 h', { s: 17, b: 1, c: 'f-on' }), 'METR: rund 5 Stunden selbstständiges Arbeiten');
  h(el, '<div class="f-panels">' +
    panel(a, 'ARC-AGI-2', 'Mensch 60 %, beste KI (Sep 2026) 95 %.') +
    panel(b, 'Humanity’s Last Exam', 'Start unter 10 %, Okt 2026: 60–65 %.') +
    panel(c, 'METR', '~5 Stunden allein. Verdopplung alle ~3 Monate.') + '</div>');
};

/* ---------- Kapitel II/2 ---------- */
F.adapt = function (el) {
  function box(x, c) { return rect(x, 40, 78, 70, c || 'f-soft f-edge', 8) + circ(x + 24, 66, 5, 'f-ink') + circ(x + 54, 66, 5, 'f-ink') + path('M' + (x + 24) + ' 90h30'); }
  var a = svg(220, 130, path('M8 32h84a8 8 0 0 1 8 8v30a8 8 0 0 1-8 8H42l-18 18 4-18H8z', 'f-y f-edge') + path('M20 48h62M20 62h44', 'f-s f-onstroke') +
    arrow(106, 72, 130, 72) + box(134), 'Sprechblase geht in eine unveränderte Box');
  var doc = function (x, y) { return path('M' + x + ' ' + y + 'h42l14 14v54h-56z', 'f-bg f-edge') + path('M' + (x + 10) + ' ' + (y + 24) + 'h34M' + (x + 10) + ' ' + (y + 38) + 'h34M' + (x + 10) + ' ' + (y + 52) + 'h22'); };
  var b = svg(220, 130, box(14) + path('M92 75H134', 'f-s f-big') + circ(92, 75, 5, 'f-y f-edge') + circ(134, 75, 5, 'f-y f-edge') +
    doc(154, 22) + doc(146, 32) + doc(138, 42), 'Box ist mit einem Dokumentenstapel verbunden');
  function cog(x, y, r, c) {
    var t = '';
    for (var i = 0; i < 8; i++) t += '<rect x="-4" y="' + (-r - 6) + '" width="8" height="10" class="f-ink" transform="translate(' + x + ' ' + y + ') rotate(' + i * 45 + ')"/>';
    return t + circ(x, y, r, c) + circ(x, y, 5, 'f-ink');
  }
  var c = svg(220, 130, path('M38 56L20 14l80-6 8 40z', 'f-soft f-edge') + rect(38, 56, 110, 66, 'f-bg f-edge', 6) + cog(72, 88, 18, 'f-y f-edge') + cog(114, 90, 13, 'f-soft f-edge') +
    '<g transform="translate(122 80) rotate(-48)">' + rect(0, -5, 48, 10, 'f-bg f-edge', 2) + rect(46, -11, 42, 22, 'f-y f-edge', 8) + '</g>', 'Geöffnete Box mit Zahnrädern und Schraubendreher');
  h(el, '<div class="f-panels">' +
    panel(a, 'Prompt Engineering', 'Besser fragen. Modell bleibt gleich.') +
    panel(b, 'Embeddings', 'Eigene Daten anbinden. Modell bleibt gleich.') +
    panel(c, 'Fine-tuning', 'Modell selbst nachtrainieren. Am aufwendigsten.') + '</div>');
};

F.training = function (el) {
  function child(x, y) { return circ(x, y + 14, 14, 'f-bg f-edge') + path('M' + (x - 14) + ' ' + (y + 12) + 'q4-18 28-6') + path('M' + (x - 20) + ' ' + (y + 66) + 'v-18c0-12 9-17 20-17s20 5 20 17v18z', 'f-soft f-edge'); }
  var books = '';
  [[118, 112, 74, 'f-y'], [124, 94, 66, 'f-soft'], [112, 76, 72, 'f-bg'], [122, 58, 62, 'f-y'], [116, 40, 68, 'f-soft']].forEach(function (b) {
    books += rect(b[0], b[1], b[2], 18, b[3] + ' f-edge', 2) + path('M' + (b[0] + 10) + ' ' + b[1] + 'v18');
  });
  var a = svg(200, 135, child(55, 64) + books, 'Kind vor einem hohen Bücherstapel');
  var b = svg(200, 135, child(100, 0) + path('M100 68C76 56 40 58 10 66v64c30-8 66-8 90 4c24-12 60-12 90-4V66c-30-8-66-10-90 2z', 'f-bg f-edge') + path('M100 68v66') +
    txt(52, 92, 'Frage', { s: 15, b: 1 }) + txt(148, 92, 'Antwort', { s: 15, b: 1 }) + path('M28 106h48M28 118h36M124 106h48M124 118h36') + arrow(82, 87, 116, 87), 'Kind liest ein Buch mit Paaren aus Frage und Antwort');
  function thumb(flip) {
    return path('M0 22h12v34H0z', 'f-soft f-edge') + path('M12 24c10-4 14-12 15-24c10-2 13 8 9 20h16c8 0 9 10 3 12c6 3 4 11-2 12c4 3 2 10-4 11c1 5-3 7-8 7H24c-5 0-8-3-12-4z', flip ? 'f-bg f-edge' : 'f-y f-edge');
  }
  var c = svg(200, 135, child(36, 62) + '<g transform="translate(78 8)">' + thumb(false) + '</g><g transform="translate(174 128) rotate(180)">' + thumb(true) + '</g>' +
    txt(164, 46, '+', { s: 34, b: 1 }) + txt(90, 112, '−', { s: 34, b: 1 }), 'Ein Mensch bewertet mit Daumen hoch und Daumen runter');
  var ar = '<div class="f-flowarrow" aria-hidden="true">' + svg(34, 34, arrow(3, 17, 31, 17)) + '</div>';
  h(el, '<div class="f-cq"><div class="f-story">' +
    panel(a, 'Pre-Training', 'Alles lesen, ohne Labels.') + ar +
    panel(b, 'Supervised Fine-Tuning', 'Musterlösungen: Frage und Antwort.') + ar +
    panel(c, 'RLHF', 'Lob und Kritik von Menschen.') + '</div></div>');
};

F.llm = function (el) {
  var words = ['imagine', 'consider', 'think', 'envision', 'suppose', 'reason', 'postulate'], base = [41, 21, 15, 10, 7.5, 3.5, 1];
  var id = uid('temp'), T = 1, probs;
  var net = svg(96, 56, (function () {
    var s = '', cols = [[10, [12, 28, 44]], [48, [8, 22, 36, 50]], [86, [20, 38]]];
    for (var c = 0; c < 2; c++) cols[c][1].forEach(function (y) { cols[c + 1][1].forEach(function (z) { s += '<path d="M' + cols[c][0] + ' ' + y + 'L' + cols[c + 1][0] + ' ' + z + '" class="f-thin"/>'; }); });
    cols.forEach(function (c) { c[1].forEach(function (y) { s += circ(c[0], y, 5, 'f-y f-edge'); }); });
    return s;
  })());
  function step(name, body) { return '<li class="f-step"><b>' + name + '</b><div>' + body + '</div></li>'; }
  var r = h(el, '<ol class="f-pipe">' +
    step('Text', 'Alright, let’s …') +
    step('Tokens', ['Al', 'right', ',', 'let', '’s'].map(function (t) { return '<span class="f-tok">' + t + '</span>'; }).join('')) +
    step('Vektor', '[0,21 · −0,70 · 0,08 · …]') + step('Netz', net) + step('nächstes Wort', '<span class="f-next">?</span>') + '</ol>' +
    '<p class="f-note">Tokens und Vektor sind Beispielwerte.</p>' +
    '<label class="f-slider" for="' + id + '">Temperature <b class="f-tv">1,0</b></label><input id="' + id + '" type="range" min="0.2" max="2" step="0.1" value="1">' +
    '<div class="f-probs"></div><p class="f-note">Gelb: die 4 wahrscheinlichsten Wörter (p = 4). Nur daraus wird gezogen.</p>' +
    '<button type="button" class="f-btn f-primary">Wort ziehen</button><p class="f-out" aria-live="polite">Alright, let’s …</p>');
  function upd() {
    var p = base.map(function (v) { return Math.pow(v / 100, 1 / T); }), s = p.reduce(function (a, b) { return a + b; }, 0);
    probs = p.map(function (v) { return v / s; });
    var max = probs[0];
    $(r, '.f-probs').innerHTML = words.map(function (w, i) {
      var pc = probs[i] * 100;
      return '<div class="f-hrow"><span>' + w + '</span><div class="f-track"><i class="' + (i < 4 ? 'f-bar-y' : 'f-bar-mute') + '" style="width:' + (probs[i] / max * 100) + '%"></i></div><b>' + (pc < 0.5 ? '<1' : Math.round(pc)) + ' %</b></div>';
    }).join('');
    $(r, '.f-tv').textContent = de(T, 1);
  }
  $(r, 'input').addEventListener('input', function (e) { T = +e.target.value; upd(); });
  $(r, '.f-primary').addEventListener('click', function () {
    var top = probs.slice(0, 4), s = top.reduce(function (a, b) { return a + b; }, 0), x = Math.random() * s, i = 0;
    while (i < 3 && x > top[i]) { x -= top[i]; i++; }
    $(r, '.f-next').textContent = words[i];
    $(r, '.f-out').innerHTML = 'Alright, let’s <mark class="f-mark">' + words[i] + '</mark>';
  });
  upd();
};

function padlock(state, label) {
  var shackle = ['M28 50V34a22 22 0 0 1 44 0v16', 'M28 50V28a22 22 0 0 1 44 0v14', 'M28 50V24a22 20 0 0 1 44 0v3'][state];
  var g = path(shackle, 'f-s f-huge');
  return svg(100, 104, g + rect(16, 48, 68, 52, (state === 0 ? 'f-soft' : state === 1 ? 'f-bg' : 'f-y') + ' f-edge', 9) +
    (state === 1 ? path('M50 48h25a9 9 0 0 1 9 9v34a9 9 0 0 1-9 9H50z', 'f-y f-edge') : '') + circ(50, 69, 7, 'f-ink') + path('M50 72v13', 'f-s f-big'), label);
}
F.providers = function (el) {
  function list(a) { return '<ul class="f-list">' + a.map(function (x) { return '<li><b>' + x[0] + '</b>' + (x[1] ? ' (' + x[1] + ')' : '') + '</li>'; }).join('') + '</ul>'; }
  h(el, '<div class="f-panels">' +
    '<div class="f-panel">' + padlock(0, 'Geschlossenes Schloss') + '<p class="f-h">Closed weights</p>' + list([['GPT', 'OpenAI'], ['Gemini', 'Google'], ['Claude', 'Anthropic'], ['Grok', 'xAI']]) + '</div>' +
    '<div class="f-panel">' + padlock(1, 'Halb gelbes Schloss') + '<p class="f-h">Teils offen</p>' + list([['Mistral', '']]) + '</div>' +
    '<div class="f-panel">' + padlock(2, 'Offenes Schloss') + '<p class="f-h">Open weights</p>' + list([['Llama', 'Meta'], ['Gemma', 'Google'], ['Qwen', 'Alibaba'], ['DeepSeek', '']]) + '</div></div>');
};

/* ---------- Kapitel II/3 ---------- */
F.wfagent = function (el) {
  var t = '';
  for (var y = 16; y < 196; y += 14) t += path('M62 ' + y + 'h56', 'f-s f-big f-mutestroke');
  t += path('M74 8V200M106 8V200', 'f-s f-big');
  [['Lesen', 30], ['Prüfen', 102], ['Buchen', 174]].forEach(function (s) { t += circ(90, s[1], 15, 'f-y f-edge') + txt(132, s[1] + 5, s[0], { a: 'start', s: 15, b: 1 }); });
  var a = svg(240, 205, t, 'Gleis mit festen Stationen Lesen, Prüfen, Buchen');
  var c = path('M120 184C120 150 60 150 56 112M56 112C52 90 30 78 28 46M56 112C62 80 96 80 98 46', 'f-s f-dash') +
    path('M120 184C120 150 172 150 178 118M178 118C180 90 148 80 150 46M178 118C186 90 212 80 214 46', 'f-s f-dash') +
    path('M120 184C120 150 172 150 178 118C186 90 212 80 214 46', 'f-s f-big') +
    [[28, 40], [98, 40], [150, 40]].map(function (p) { return circ(p[0], p[1], 8, 'f-bg f-edge'); }).join('') +
    path('M214 46V10l24 9-24 9', 'f-y f-edge') + circ(56, 112, 7, 'f-bg f-edge') + circ(178, 118, 7, 'f-bg f-edge') +
    circ(120, 178, 24, 'f-bg f-edge') + path('M120 160l7 18h-14z', 'f-y f-edge') + path('M120 196l-7-18h14z', 'f-ink');
  var b = svg(240, 205, c, 'Kompass und verzweigte Wege, ein Weg wird beim Gehen gewählt');
  h(el, '<div class="f-panels f-two">' + panel(a, 'Workflow', 'Ein Mensch hat die Strecke gebaut.') + panel(b, 'Agent', 'Das Modell wählt beim Gehen.') + '</div>');
};

F.patterns = function (el) {
  function n(x, y, c) { return rect(x - 17, y - 14, 34, 28, (c || 'f-bg') + ' f-edge', 7); }
  function a(x1, y1, x2, y2) { return arrow(x1, y1, x2, y2); }
  var chain = n(36, 55, 'f-y') + n(130, 55, 'f-y') + n(224, 55, 'f-y') + a(54, 55, 112, 55) + a(148, 55, 206, 55);
  var route = path('M50 55L72 37 94 55 72 73Z', 'f-y f-edge') + a(8, 55, 49, 55) + n(214, 18) + n(214, 55, 'f-y') + n(214, 92) +
    path('M94 55L196 18M94 55L196 92', 'f-s f-dash') + a(94, 55, 196, 55);
  var para = n(30, 55) + n(130, 18, 'f-y') + n(130, 55, 'f-y') + n(130, 92, 'f-y') + n(230, 55) +
    a(48, 52, 112, 20) + a(48, 55, 112, 55) + a(48, 58, 112, 90) + a(148, 20, 212, 52) + a(148, 55, 212, 55) + a(148, 90, 212, 58);
  var orch = circ(52, 55, 24, 'f-y f-edge') + n(206, 18) + n(206, 55) + rect(189, 78, 34, 28, 'f-s f-dash', 7) + txt(206, 98, '?', { s: 17, b: 1 }) +
    path('M76 47L188 18M76 55H188M76 63L188 92', 'f-s f-dash') + head(188, 18, -14) + head(188, 55, 0) + head(188, 92, 14);
  var eva = n(56, 55, 'f-y') + n(204, 55) + '<path d="M62 39C90 4 170 4 198 39" class="f-s"/>' + head(198, 39, 51) +
    '<path d="M198 71C170 106 90 106 62 71" class="f-s"/>' + head(62, 71, 231) + txt(130, 36, 'Entwurf') + txt(130, 82, 'Feedback');
  var items = [['Prompt chaining', 'Ein Ergebnis ist die nächste Eingabe.', chain], ['Routing', 'Erst entscheiden, welcher Pfad zuständig ist.', route],
    ['Parallelisation', 'Gleichzeitig arbeiten oder abstimmen.', para], ['Orchestrator–workers', 'Koordinator verteilt und führt zusammen.', orch],
    ['Evaluator–optimizer', 'Ein Modell bewertet, das andere verbessert.', eva]];
  h(el, '<div class="f-panels f-pat">' + items.map(function (it, i) {
    return panel(svg(260, 110, it[2], 'Ablaufdiagramm ' + it[0]), it[0] + (i === 3 ? ' <em class="f-tag">Grenzfall</em>' : ''), it[1]);
  }).join('') + '</div>');
};

F.loop = function (el) {
  var s = '<path d="M192 138A78 78 0 0 1 229 205" class="f-s f-big"/>' + head(230, 209, 85) +
    '<path d="M205 260A78 78 0 0 1 117 261" class="f-s f-big"/>' + head(114, 259, 212) +
    '<path d="M87 209A78 78 0 0 1 124 139" class="f-s f-big"/>' + head(127, 137, -35);
  [['Act', 160, 134], ['Observe', 226, 242], ['Decide', 94, 242]].forEach(function (n) { s += circ(n[1], n[2], 36, 'f-y f-edge') + txt(n[1], n[2] + 6, n[0], { s: 16, b: 1, c: 'f-on' }); });
  s += rect(14, 8, 118, 46, 'f-soft f-edge', 8) + txt(73, 37, 'Tools', { s: 17, b: 1 }) + rect(188, 8, 118, 46, 'f-soft f-edge', 8) + txt(247, 37, 'Memory', { s: 17, b: 1 }) +
    arrow(78, 54, 130, 104) + arrow(242, 54, 190, 104) +
    path('M94 278V318') + head(94, 320, 90) + rect(14, 322, 292, 66, 'f-bg f-edge', 8) + txt(160, 348, 'Stopping rule:', { s: 16, b: 1 }) + txt(160, 372, 'fertig oder an Menschen', { s: 16 });
  h(el, '<div class="f-center">' + svg(320, 392, s, 'Schleife Act, Observe, Decide. Tools und Memory fließen ein. Ausgang über die Stopping rule: fertig oder an Menschen', 'f-fit') + '</div>');
};

F.tech = function (el) {
  function meter(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += rect(3 + i * 24, 34 - (i + 1) * 9, 18, (i + 1) * 9, n === 0 ? 'f-s f-dash' : (i < n ? 'f-y f-edge' : 'f-bg f-edge'), 2);
    return svg(78, 38, s);
  }
  var rows = [['RPA', 'Feste Regeln ausführen: Dateneingabe, Rechnungen.', 1, 'Autonomie niedrig'],
    ['Machine Learning', 'Muster erkennen und vorhersagen: Betrug, Empfehlungen.', 2, 'Autonomie mittel'],
    ['KI-Agent', 'Ziel verfolgen, über Funktionen hinweg.', 3, 'Autonomie hoch'],
    ['GenAI', 'Inhalte erzeugen.', 0, 'nicht eingestuft']];
  h(el, '<ul class="f-scale">' + rows.map(function (r) {
    return '<li class="' + (r[2] ? '' : 'f-off') + '">' + meter(r[2]) + '<div><p><b>' + r[0] + '</b> <em class="f-tag' + (r[2] === 3 ? '' : ' f-plain') + '">' + r[3] + '</em></p><p>' + r[1] + '</p></div></li>';
  }).join('') + '</ul>');
};

F.chain = function (el) {
  var i1 = uid('p'), i2 = uid('n');
  var r = h(el, '<label class="f-slider" for="' + i1 + '">Zuverlässigkeit je Schritt (p) <b class="f-pv"></b></label><input id="' + i1 + '" type="range" min="80" max="100" step="1" value="95">' +
    '<label class="f-slider" for="' + i2 + '">Schritte (n) <b class="f-nv"></b></label><input id="' + i2 + '" type="range" min="1" max="25" step="1" value="10">' +
    '<div class="f-chainbox"></div><p class="f-big" aria-live="polite"></p><p class="f-formula f-center-t"></p>');
  var box = $(r, '.f-chainbox'), a = $(r, '#' + i1), b = $(r, '#' + i2);
  var redraw;
  function draw(W) {
    var p = +a.value / 100, n = +b.value, w = Math.min(W, 640), per = Math.max(5, Math.floor((w - 16) / 27)), rows = Math.ceil(n / per), s = '';
    for (var i = 0; i < n; i++) {
      var col = i % per, row = Math.floor(i / per), x = 4 + col * 27, y = 6 + row * 40, op = Math.max(.25, Math.pow(p, i + 1));
      s += '<g opacity="' + op.toFixed(3) + '">' + (col % 2 === 0 ? rect(x, y, 34, 24, 'f-link', 12) : rect(x, y + 5, 34, 14, 'f-link', 7)) + '</g>';
    }
    box.innerHTML = svg(w, rows * 40, s, 'Kette aus ' + n + ' Schritten, hinten verblassend');
  }
  function upd() {
    var p = +a.value / 100, n = +b.value, q = Math.pow(p, n);
    $(r, '.f-pv').textContent = a.value + ' %';
    $(r, '.f-nv').textContent = String(n);
    $(r, '.f-big').innerHTML = '<mark class="f-mark">' + (q < 0.01 ? 'unter 1' : Math.round(q * 100)) + ' %</mark> <span>der Durchläufe gelingen ganz</span>';
    $(r, '.f-formula').textContent = de(p, 2) + ' hoch ' + n + ' = ' + de(q, q < 0.01 ? 4 : 2);
    if (redraw) redraw();
  }
  a.addEventListener('input', upd); b.addEventListener('input', upd);
  upd();
  redraw = responsive(box, draw);
};

F.fourq = function (el) {
  var qs = ['Ist das Ergebnis prüfbar?', 'Ist ein Fehler korrigierbar?', 'Sind es wenige Schritte?', 'Ist die Kontrolle billig?'];
  var ans = [true, true, true, true];
  var r = h(el, '<ul class="f-flow">' + qs.map(function (q, i) {
    return '<li><p><b>' + q + '</b></p><div class="f-btns"><button type="button" class="f-btn" data-i="' + i + '" data-v="1">Ja</button><button type="button" class="f-btn" data-i="' + i + '" data-v="0">Nein</button></div></li>';
  }).join('') + '</ul><p class="f-result" aria-live="polite"></p><p class="f-note">Faustregel zum Üben: Nur viermal Ja führt zum Agenten.</p>');
  function upd() {
    $$(r, '.f-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(ans[+b.getAttribute('data-i')] === (b.getAttribute('data-v') === '1'))); });
    var stop = ans.indexOf(false);
    $$(r, '.f-flow li').forEach(function (li, i) { li.className = stop !== -1 && i >= stop ? 'f-broken' : 'f-path'; });
    var res = $(r, '.f-result');
    res.className = 'f-result' + (stop === -1 ? ' f-yes' : '');
    res.textContent = stop === -1 ? 'Agent' : 'Workflow oder Mensch';
  }
  r.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    ans[+b.getAttribute('data-i')] = b.getAttribute('data-v') === '1'; upd();
  });
  upd();
};

/* ---------- Kapitel III ---------- */
F.iceberg = function (el) {
  var tip = '<svg class="f-tip" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true"><path d="M60 80L105 34 128 46 158 6 188 40 204 30 244 80Z" class="f-bg f-edge"/></svg>';
  var under = [['Watering can', 'Mittel ohne Priorität'], ['Data desert', 'Daten fehlen'], ['Technology zoo', 'Wildwuchs an Plattformen'],
    ['Corporate politics', 'unklare Verantwortung'], ['Talent gap', 'Fähigkeiten fehlen'], ['Unbelievers', 'kein Glaube an Nutzen']];
  h(el, '<div class="f-ice"><div class="f-above"><p class="f-h">Sichtbar: Anwendungen</p><div class="f-chips"><span>Prognose</span><span>Lieferkette</span><span>Kundensegmente</span></div>' + tip + '</div>' +
    '<div class="f-under"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M20 0H80L91 16 88 30 99 48 95 66 98 80 82 93 62 99 44 94 20 98 3 82 7 62 1 46 11 28 9 14Z" class="f-bg f-edge"/></svg>' +
    '<p class="f-h">Unter Wasser: Probleme</p><ul>' + under.map(function (u) { return '<li><b>' + u[0] + '</b><span>' + u[1] + '</span></li>'; }).join('') + '</ul></div></div>');
};

F.dik = function (el) {
  var a = svg(120, 84, rect(8, 8, 104, 68, 'f-soft f-edge', 8) + txt(60, 52, '9300', { s: 28, b: 1 }), 'Eine nackte Zahl');
  var b = svg(120, 84, rect(8, 8, 104, 68, 'f-bg f-edge', 8) + rect(8, 8, 104, 18, 'f-ink', 6) + path('M28 4v12M92 4v12', 'f-s f-big') +
    rect(24, 48, 14, 18, 'f-soft f-edge') + rect(52, 40, 14, 26, 'f-soft f-edge') + rect(80, 32, 14, 34, 'f-y f-edge'), 'Kalender mit Balken: Zahl mit Zusammenhang');
  var c = svg(120, 84, circ(60, 34, 26, 'f-y f-edge') + path('M50 56v12h20V56', 'f-bg f-edge') + path('M52 76h16', 'f-s f-big') + path('M50 30l10 12 10-12', 'f-s f-onstroke') +
    path('M14 34h12M94 34h12M26 8l8 8M94 8l-8 8'), 'Glühbirne: daraus folgt eine Handlung');
  var ar = '<div class="f-flowarrow" aria-hidden="true">' + svg(34, 34, arrow(3, 17, 31, 17)) + '</div>';
  h(el, '<div class="f-cq"><div class="f-story">' + panel(a, 'Data', '„9300“') + ar + panel(b, 'Information', '„Umsatz im Juli 2012: 9.300 €“') + ar +
    panel(c, 'Knowledge', '„Umsatz lag über der Prognose, Planung anpassen“') + '</div></div>');
};

F.venn = function (el) {
  var r = h(el, '<div class="f-center"></div>').firstChild;
  responsive(r, function (W) {
    var w = Math.min(W, 460), k = w / 320, R = 104 * k, H = 312 * k;
    function X(x) { return x * k; }
    var c = [[110, 112], [210, 112], [160, 200]];
    var s = c.map(function (p) { return circ(X(p[0]), X(p[1]), R, 'f-wash'); }).join('') + c.map(function (p) { return circ(X(p[0]), X(p[1]), R, 'f-s'); }).join('');
    var m = w < 380 ? 13 : 15;
    function L(x, y, arr, bold) { return lines(X(x), X(y) - (arr.length - 1) * m * .6 + 4, arr, { s: m, b: bold, lh: m * 1.2 }); }
    s += L(62, 84, ['Computer', 'Science'], 1) + L(258, 84, ['Math &', 'Statistics'], 1) + L(160, 268, ['Domain', 'Knowledge'], 1) +
      L(160, 70, ['Machine', 'Learning']) + L(91, 181, ['Software', 'Develop-', 'ment']) + L(228, 177, ['Empirical', 'Research']) +
      rect(X(160) - 37, X(140) - 21, 74, 42, 'f-y f-edge', 8) + lines(X(160), X(140) - 3, ['Data', 'Science'], { s: m + 1, b: 1, c: 'f-on', lh: 17 });
    r.innerHTML = svg(w, H, s, 'Venn-Diagramm: Computer Science, Math & Statistics, Domain Knowledge. Überlappungen Machine Learning, Software Development, Empirical Research, Mitte Data Science');
  });
};

F.roles = function (el) {
  var icons = [
    path('M9 12v26c0 4 7 7 15 7s15-3 15-7V12', 'f-y f-edge') + '<ellipse cx="24" cy="12" rx="15" ry="7" class="f-bg f-edge"/>' + path('M9 25c0 4 7 7 15 7s15-3 15-7'),
    circ(20, 20, 13, 'f-y f-edge') + path('M30 30l13 13', 'f-s f-huge'),
    robot(24, 0, .84),
    path('M6 40h36M10 40V22h8v18M22 40V14h8v26M34 40V6h8v34', 'f-s') + rect(34, 6, 8, 34, 'f-y f-edge'),
    path('M24 6v36M14 42h20M8 12h32') + path('M1 26L8 12l7 14a7 6 0 0 1-14 0zM33 26l7-14 7 14a7 6 0 0 1-14 0z', 'f-y f-edge')];
  var st = [['Data foundation', ['Data Engineer', 'Analytics Engineer', 'Data Steward', 'Data Annotator']], ['Analysis & models', ['Data Analyst', 'Data Scientist', 'ML Engineer']],
    ['AI products & operations', ['AI Engineer', 'MLOps Engineer']], ['Into the business', ['Forward Deployed Engineer', 'Data Product Owner', 'AI Product Manager']],
    ['Rules & steering', ['AI Governance Lead', 'Chief Data & AI Officer']]];
  h(el, '<ul class="f-stations">' + st.map(function (s, i) {
    return '<li>' + svg(48, 48, icons[i]) + '<div><p><b>' + s[0] + '</b></p><ul>' + s[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div></li>';
  }).join('') + '</ul>');
};

F.literacy = function (el) {
  var r = h(el, '<div class="f-center"></div><p class="f-h">Mozzarella und Doktortitel</p><div class="f-center"></div><p class="f-center-t"><mark class="f-mark">Korrelation, keine Ursache</mark></p><p class="f-note f-center-t">schematisch</p>');
  var a = r.children[0], b = r.children[2];
  responsive(a, function (W) {
    var S = Math.min(W, 340), f = [1, .77, .54, .29], n = ['Data Literacy', 'Data Analysis', 'Data Science', 'AI'], s = '';
    f.forEach(function (v, i) { var R = S * v / 2 - 2; s += circ(S / 2, S - 2 - R, R, (i === 3 ? 'f-y' : i % 2 ? 'f-bg' : 'f-soft') + ' f-edge'); });
    f.forEach(function (v, i) { s += txt(S / 2, i === 3 ? S - S * v / 2 + 4 : S - S * v + S * .12 - 3, n[i], { s: 16, b: 1, c: i === 3 ? 'f-on' : 'f-t' }); });
    a.innerHTML = svg(S, S, s, 'Kreise: Data Literacy enthält Data Analysis, darin Data Science, darin AI');
  });
  responsive(b, function (W) {
    var w = Math.min(W, 460), x = function (i) { return 14 + i * (w - 28) / 7; };
    function line(v, c) { return path('M' + v.map(function (y, i) { return x(i) + ' ' + y; }).join('L'), c); }
    var one = [132, 122, 126, 108, 96, 84, 70, 54], two = [150, 146, 134, 128, 118, 100, 94, 76];
    var s = path('M8 14V164H' + (w - 8)) + line(one, 'f-s f-big') + line(two, 'f-s f-big f-dash');
    s += txt(18, 66, 'Mozzarella-Konsum', { a: 'start', b: 1 }) + path('M80 74L' + x(2.6) + ' 112', 'f-thin') +
      txt(w - 14, 148, 'Doktortitel', { a: 'end', b: 1 }) + path('M' + (w - 56) + ' 134L' + x(5.6) + ' 100', 'f-thin') + txt(w - 8, 182, 'Zeit', { a: 'end', c: 'f-mu' });
    b.innerHTML = svg(w, 188, s, 'Zwei parallel steigende Linien: Mozzarella-Konsum und Doktortitel, schematisch');
  });
};

F.valuechain = function (el) {
  var st = [['Acquisition', 'Sammeln, filtern, bereinigen.', 'Tägliche Aufträge aus dem ERP, externe Indikatoren.'],
    ['Analysis', 'Erkunden, umformen, modellieren.', 'Welche Treiber bewegen den Umsatz?'],
    ['Curation', 'Qualität prüfen, dokumentieren, auffindbar halten.', 'Die Umsatztabelle wird jede Nacht geprüft und dokumentiert.'],
    ['Storage', 'Relational (SQL) oder NoSQL ablegen.', 'Aufträge im ERP, Jahresberichte als PDF in der Cloud.'],
    ['Usage', 'Entscheidung oder Prozess.', 'Die Prognose fließt in die FP&A-Planung.']];
  var id = uid('vc');
  var r = h(el, '<div class="f-cq"><div class="f-belt">' + st.map(function (s, i) {
    return '<div class="f-station"><button type="button" class="f-btn" data-i="' + i + '" aria-controls="' + id + '">' + s[0] + '</button></div>';
  }).join('') + '</div></div><p class="f-note">Station antippen.</p><div class="f-out" id="' + id + '" aria-live="polite"></div>');
  function show(n) {
    $$(r, '.f-btn').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === n)); });
    $(r, '.f-out').innerHTML = '<p><b>Was passiert:</b> ' + st[n][1] + '</p><p><b>Im Prognose-Fall:</b> ' + st[n][2] + '</p>';
  }
  r.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(+b.getAttribute('data-i')); });
  show(0);
};

F.quality = function (el) {
  var d = [['Completeness', 91.2], ['Validity', 97.6], ['Uniqueness', 97.6], ['Timeliness', 65.0], ['Consistency', 96.9], ['Accuracy', 94.0]];
  h(el, '<p class="f-h">Beispiel mit 10.000 Datensätzen</p><div role="img" aria-label="' + d.map(function (x) { return x[0] + ' ' + de(x[1], 1) + ' Prozent'; }).join(', ') + '">' + d.map(function (x) {
    return '<div class="f-hrow"><span>' + x[0] + '</span><div class="f-track"><i class="f-bar-y" style="width:' + x[1] + '%"></i></div><b>' + de(x[1], 1) + ' %</b></div>';
  }).join('') + '</div><p class="f-h">Quoten multiplizieren sich</p><div class="f-product">' +
    '<div><b>91,2 %</b><span>mit E-Mail</span></div><i>×</i><div><b>97,6 %</b><span>davon gültig</span></div><i>≈</i><div class="f-y-box"><b>89 %</b><span>nutzbar</span></div></div>');
};

F.mesh = function (el) {
  function db(x, y, w, ht, c) {
    var rx = w / 2, ry = Math.min(12, w / 6);
    return path('M' + (x - rx) + ' ' + y + 'v' + ht + 'a' + rx + ' ' + ry + ' 0 0 0 ' + w + ' 0v' + (-ht), c + ' f-edge') + '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" class="f-bg f-edge"/>';
  }
  var n = ['Vertrieb', 'Finanzen', 'Einkauf', 'Service'];
  var pos = [[55, 26], [225, 26], [55, 214], [225, 214]];
  var a = '';
  pos.forEach(function (p, i) {
    var top = i < 2;
    a += arrow(p[0], top ? 38 : 202, p[0] < 140 ? 100 : 180, top ? 76 : 162);
    a += txt(p[0], p[1] + 4, n[i], { s: 15, b: 1 });
  });
  a += db(140, 86, 110, 70, 'f-y') + txt(140, 120, 'eine', { s: 15, b: 1, c: 'f-on' }) + txt(140, 140, 'Datenbank', { s: 15, b: 1, c: 'f-on' });
  var mp = [[56, 36], [224, 36], [56, 168], [224, 168]];
  var b = path('M56 60H224V192H56ZM56 60L224 192M224 60L56 192', 'f-s');
  mp.forEach(function (p, i) { b += db(p[0], p[1], 92, 44, 'f-y') + txt(p[0], p[1] + 34, n[i], { s: 15, b: 1, c: 'f-on' }); });
  h(el, '<div class="f-panels f-two">' + panel(svg(280, 240, a, 'Monolith: vier Bereiche nutzen eine gemeinsame Datenbank'), 'Monolith', 'Eine gemeinsame Datenbank für alle.') +
    panel(svg(280, 240, b, 'Data Mesh: vier verbundene Domänendatenbanken Vertrieb, Finanzen, Einkauf, Service'), 'Data Mesh', 'Jede Domäne verantwortet ihre Daten. Beispieldomänen.') + '</div>');
};

/* ---------- Kapitel IV/1 ---------- */
F.asistobe = function (el) {
  var rows = [['Vorgehen', 'Bottom-up mit Blick aufs Jahresende', 'Treiber und Simulation'], ['Umfang', 'Über 300 Zeilen', 'Wenige Top-KPIs'],
    ['Takt', '3–4-mal im Jahr', 'Rollierend, 12–18 Monate'], ['Dauer', 'Bis zu 2 Monate', 'Rund 40 Minuten täglich'], ['Aufwand', '40 % des Controlling-Aufwands', 'Ziel: rund 50 % weniger']];
  h(el, '<div class="f-cq"><ul class="f-compare">' + rows.map(function (r) {
    return '<li><p class="f-topic"><b>' + r[0] + '</b></p><div class="f-now"><span>heute</span>' + r[1] + '</div>' + '<i aria-hidden="true">' + svg(34, 34, arrow(3, 17, 31, 17)) + '</i>' +
      '<div class="f-then"><span>künftig</span>' + r[2] + '</div></li>';
  }).join('') + '</ul></div>');
};

F.mcomp = function (el) {
  var m = [['M1', '1982', 'Komplex ist nicht automatisch besser.'], ['M2', '1987–1991', 'Einfache Glättung gewinnt.'], ['M3', '2000', 'Theta überzeugt.'],
    ['M4', '2018', 'Hybrid gewinnt, reines ML schwach.'], ['M5', '2020', 'LightGBM gewinnt.'], ['M6', '2022–2023', 'Gute Prognosen führen kaum automatisch zu guten Anlageentscheidungen.']];
  h(el, '<ol class="f-mtrack">' + m.map(function (x) { return '<li><p><b class="f-mbadge">' + x[0] + '</b> <span class="f-mute">' + x[1] + '</span></p><p>' + x[2] + '</p></li>'; }).join('') + '</ol>');
};

F.error = function (el) {
  var months = ['Aug', 'Sep', 'Okt', 'Nov', 'Dez', 'Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul'];
  var act = [8650, 8720, 8900, 9150, 9500, 8550, 8600, 8950, 8880, 9050, 9120, 9300];
  var diff = [-40, 60, -55, 30, -70, 45, -50, 25, -35, 20, -52, 122]; // ACT - FC
  var id = uid('shift');
  var r = h(el, '<div></div><label class="f-slider" for="' + id + '">Prognose verschieben <b class="f-sv"></b></label><input id="' + id + '" type="range" min="-300" max="300" step="10" value="0">' +
    '<p class="f-out" aria-live="polite"></p><p class="f-note">Beispielwerte, Aug 2011 bis Jul 2012. ACT ist der echte Wert, FC die Prognose.</p>');
  var host = r.firstChild, input = $(r, 'input'), redraw;
  function fc(i) { return act[i] - diff[i] + +input.value; }
  function draw(W) {
    var w = Math.min(W, 700), H = 290, L = 46, Rr = w - 40, lo = 8200, hi = 9900;
    function X(i) { return L + i * (Rr - L) / 11; }
    function Y(v) { return 252 - (v - lo) / (hi - lo) * 210; }
    var s = '';
    [8500, 9000, 9500].forEach(function (v) { s += path('M' + L + ' ' + Y(v) + 'H' + Rr, 'f-grid') + txt(L - 6, Y(v) + 5, v.toLocaleString('de-DE'), { a: 'end', s: 13, c: 'f-mu' }); });
    var every = w < 560 ? 3 : 1;
    months.forEach(function (m, i) { if ((11 - i) % every === 0) s += txt(X(i), 278, m, { s: 13, c: 'f-mu' }); });
    for (var i = 0; i < 12; i++) s += path('M' + X(i) + ' ' + Y(act[i]) + 'V' + Y(fc(i)), 'f-errbar');
    function line(f, c) { var d = ''; for (var i = 0; i < 12; i++) d += (i ? 'L' : 'M') + X(i) + ' ' + Y(f(i)); return path(d, c); }
    s += line(fc, 'f-s f-big f-dash') + line(function (i) { return act[i]; }, 'f-s f-big') + circ(X(11), Y(act[11]), 5, 'f-ink') + circ(X(11), Y(fc(11)), 5, 'f-bg f-edge');
    var actHigher = act[11] >= fc(11);
    s += txt(Rr + 8, Y(act[11]) + (actHigher ? -2 : 12), 'ACT', { a: 'start', b: 1 }) + txt(Rr + 8, Y(fc(11)) + (actHigher ? 12 : -2), 'FC', { a: 'start', b: 1 });
    var e = act[11] - fc(11), label = 'Fehler ' + (e > 0 ? '+' : e < 0 ? '−' : '') + Math.abs(e) + ' € = ' + de(Math.abs(e) / act[11] * 100, 1) + ' %';
    var bw = 200;
    s += path('M' + X(11) + ' 34V' + (Y(Math.max(act[11], fc(11))) - 6), 'f-thin') + rect(Rr - bw + 30, 4, bw, 30, 'f-y', 5) + txt(Rr - bw / 2 + 30, 24, label, { s: 14, b: 1, c: 'f-on' });
    host.innerHTML = svg(w, H, s, 'Liniendiagramm ACT und FC über 12 Monate, letzter Monat ' + label);
  }
  function upd() {
    var sh = +input.value, mpe = 0;
    for (var i = 0; i < 12; i++) mpe += (act[i] - fc(i)) / act[i];
    mpe = mpe / 12 * 100;
    var t = mpe > 0.5 ? 'MPE positiv: Die Prognose ist zu niedrig.' : mpe < -0.5 ? 'MPE negativ: Die Prognose ist zu hoch.' : 'Kaum Bias.';
    $(r, '.f-sv').textContent = (sh > 0 ? '+' : sh < 0 ? '−' : '') + Math.abs(sh) + ' €';
    $(r, '.f-out').innerHTML = '<b>MPE ' + (mpe >= 0.05 ? '+' : '') + de(Math.abs(mpe) < 0.05 ? 0 : mpe, 1) + ' %</b>. ' + t;
    if (redraw) redraw();
  }
  input.addEventListener('input', upd);
  upd();
  redraw = responsive(host, draw);
};

F.backtest = function (el) {
  var env = svg(200, 120, rect(20, 24, 160, 90, 'f-soft f-edge', 6) + rect(50, 6, 100, 66, 'f-bg f-edge', 3) + path('M62 56L84 40 102 46 136 20', 'f-s f-big') + circ(136, 20, 5, 'f-ink') +
    path('M20 36L100 88 180 36V108a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z', 'f-soft f-edge') + circ(100, 90, 13, 'f-y f-edge'), 'Versiegelter Umschlag mit einer Prognose');
  var mode = 'exp', hl = 'slice';
  var r = h(el, '<div class="f-env">' + env + '<p>Prognose heute in den Umschlag, am Jahresende öffnen und vergleichen.</p></div>' +
    '<div class="f-btns" role="group" aria-label="Fenster"><button type="button" class="f-btn" data-m="exp">Expanding window</button><button type="button" class="f-btn" data-m="fix">Fixed window</button></div>' +
    '<div class="f-btns" role="group" aria-label="Auswertung"><button type="button" class="f-btn" data-h="slice">by slice</button><button type="button" class="f-btn" data-h="horizon">by horizon</button></div>' +
    '<div class="f-gridbox"></div><p class="f-out" aria-live="polite"></p>');
  var box = $(r, '.f-gridbox'), redraw;
  function draw(W) {
    var w = Math.min(W, 560), cols = 11, left = 58, cw = (w - left - 4) / cols, rh = 36, top = 46, s = '';
    var tStart = 0;
    function brace(a, b, label) { var x1 = left + a * cw + 2, x2 = left + b * cw - 2; return path('M' + x1 + ' ' + (top - 6) + 'v-8H' + x2 + 'v8') + txt((x1 + x2) / 2, top - 22, label, { s: 14, b: 1 }); }
    s += brace(tStart, 4, 'Training') + brace(4, 7, 'Holdout');
    for (var row = 0; row < 5; row++) {
      var y = top + row * rh, start = mode === 'fix' ? row : 0;
      s += txt(0, y + 21, 'Slice ' + (row + 1), { a: 'start', s: 13 });
      for (var c = 0; c < cols; c++) {
        var cls = 'f-cell-none';
        if (c >= start && c < 4 + row) cls = 'f-cell-train';
        else if (c >= 4 + row && c < 7 + row) cls = 'f-y f-edge';
        s += rect(left + c * cw + 1.5, y + 2, cw - 3, rh - 8, cls, 3);
        if (c >= 4 + row && c < 7 + row) s += txt(left + c * cw + cw / 2, y + 21, String(c - 3 - row), { s: 14, b: 1, c: 'f-on' });
      }
    }
    if (hl === 'slice') s += rect(left + 4 * cw + 2 * cw * 0 - 0, top + 2 * rh - 1, 0, 0, 'f-hl') + rect(left + 6 * cw - .5, top + 2 * rh - 1, 3 * cw + 1, rh - 2, 'f-hl', 5);
    else for (var k = 0; k < 5; k++) s += rect(left + (4 + k) * cw - .5, top + k * rh - 1, cw + 1, rh - 2, 'f-hl', 5);
    var yb = top + 5 * rh + 4;
    s += arrow(left, yb + 6, w - 6, yb + 6) + txt(w - 6, yb + 28, 'Zeit', { a: 'end', c: 'f-mu' });
    box.innerHTML = svg(w, yb + 34, s, (mode === 'exp' ? 'Expanding window: Training wächst' : 'Fixed window: Training bleibt gleich lang') + ', hervorgehoben ' + (hl === 'slice' ? 'eine Zeile' : 'eine Diagonale'));
  }
  function upd() {
    $$(r, '[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-m') === mode)); });
    $$(r, '[data-h]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-h') === hl)); });
    $(r, '.f-out').textContent = (mode === 'exp' ? 'Expanding: Das Training wächst mit jedem Schritt. ' : 'Fixed: Das Training bleibt gleich lang und rutscht mit. ') +
      (hl === 'slice' ? 'By slice: eine Zeile mitteln, hier Slice 3.' : 'By horizon: immer denselben Monat mitteln, hier den 1. Monat.');
    if (redraw) redraw();
  }
  r.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    mode = b.getAttribute('data-m') || mode; hl = b.getAttribute('data-h') || hl; upd();
  });
  upd();
  redraw = responsive(box, draw);
};

F.metrics = function (el) {
  var base = [[100, 90], [200, 220], [150, 150], [120, 100]], outlier = [[100, 90], [200, 220], [150, 150], [120, 240]];
  var names = ['MAE', 'RMSE', 'MAPE', 'sMAPE', 'MPE', 'Forecast Accuracy'];
  var p = uid('m'), preset = false;
  function calc(rows) {
    var v = rows.filter(function (x) { return x !== null; }), n = v.length;
    if (!n) return [null, null, null, null, null, null];
    var mean = function (f) { return v.reduce(function (s, x) { return s + f(x[0], x[1]); }, 0) / n; };
    var zero = v.some(function (x) { return x[0] === 0; });
    var sm = mean(function (a, f) { var d = Math.abs(a) + Math.abs(f); return d ? Math.abs(a - f) / d : 0; }) * 100;
    return [mean(function (a, f) { return Math.abs(a - f); }), Math.sqrt(mean(function (a, f) { return (a - f) * (a - f); })),
      zero ? undefined : mean(function (a, f) { return Math.abs((a - f) / a); }) * 100, sm,
      zero ? undefined : mean(function (a, f) { return (a - f) / a; }) * 100, Math.max(100 - sm, 0)];
  }
  function fmt(v, i) { return v === null ? '–' : v === undefined ? 'nicht definiert' : de(v, 1) + (i > 1 ? ' %' : ''); }
  var rowsHtml = base.map(function (x, i) {
    return '<div class="f-mrow"><b>' + (i + 1) + '</b>' + ['a', 'f'].map(function (k, j) {
      var id = p + k + i;
      return '<input id="' + id + '" type="number" inputmode="decimal" value="' + x[j] + '" data-r="' + i + '" data-c="' + j + '" aria-label="' + (j ? 'FC' : 'ACT') + ' Zeile ' + (i + 1) + '">';
    }).join('') + '<div class="f-errcell"><i></i><span></span></div></div>';
  }).join('');
  var r = h(el, '<div class="f-mrow f-mhead"><b></b><span>ACT</span><span>FC</span><span>|Fehler|</span></div>' + rowsHtml +
    '<div class="f-btns"><button type="button" class="f-btn" data-p="out">Ein Ausreißer</button><button type="button" class="f-btn" data-p="base">Zurücksetzen</button></div>' +
    '<dl class="f-metrics" aria-live="polite"></dl><p class="f-note">Leere Zeilen zählen nicht. Error = ACT − FC.</p>');
  var inputs = $$(r, 'input');
  function read() {
    return [0, 1, 2, 3].map(function (i) {
      var a = inputs[i * 2].value, f = inputs[i * 2 + 1].value;
      return a === '' || f === '' ? null : [+a, +f];
    });
  }
  function upd() {
    var rows = read(), res = calc(rows), before = preset ? calc(base) : null;
    var errs = rows.map(function (x) { return x ? Math.abs(x[0] - x[1]) : null; });
    var mx = Math.max.apply(null, errs.map(function (e) { return e || 0; }).concat([40]));
    $$(r, '.f-errcell').forEach(function (c, i) {
      c.firstChild.style.width = 'calc((100% - 44px) * ' + ((errs[i] || 0) / mx) + ')';
      c.lastChild.textContent = errs[i] === null ? '–' : String(Math.round(errs[i] * 100) / 100).replace('.', ',');
      c.parentNode.classList.toggle('f-outlier', preset && i === 3);
    });
    $(r, '.f-metrics').innerHTML = names.map(function (n, i) {
      return '<div' + (preset && (i === 0 || i === 1) ? ' class="f-hot"' : '') + '><dt>' + n + '</dt><dd>' + fmt(res[i], i) + '</dd>' + (before ? '<small>vorher ' + fmt(before[i], i) + '</small>' : '') + '</div>';
    }).join('') + (preset ? '<p>Ein großer Fehler: RMSE steigt stärker als MAE, weil er quadriert.</p>' : '');
  }
  inputs.forEach(function (i) { i.addEventListener('input', function () { preset = false; upd(); }); });
  r.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    preset = b.getAttribute('data-p') === 'out';
    var src = preset ? outlier : base;
    inputs.forEach(function (i) { i.value = src[+i.getAttribute('data-r')][+i.getAttribute('data-c')]; });
    upd();
  });
  upd();
};

F.fva = function (el) {
  var bad = false;
  var r = h(el, '<div class="f-center"></div><div class="f-btns"><button type="button" class="f-btn" aria-pressed="false">Schlechter Eingriff</button></div><p class="f-out" aria-live="polite"></p>');
  var host = r.firstChild, redraw;
  function draw(W) {
    var w = Math.min(W, 520), H = 260, st = bad ? [['KI', 85, ''], ['Sales', 82, '−3 pp']] : [['KI', 85, ''], ['Sales', 87, '+2 pp'], ['Finanz-|planung', 90, '+3 pp']];
    var sw = w / 3, off = (3 - st.length) * sw / 2, s = '';
    st.forEach(function (x, i) {
      var top = 210 - (x[1] - 80) * 16, cx = off + sw * i + sw / 2;
      s += rect(off + sw * i + 3, top, sw - 6, 212 - top, (bad && i === 1 ? 'f-bad' : i === st.length - 1 ? 'f-y f-edge' : 'f-soft f-edge'), 4);
      s += txt(cx, top - 10, x[1] + ' %', { s: 19, b: 1 });
      if (x[2]) s += txt(cx, top - 34, x[2], { s: 16, b: 1, c: bad ? 'f-red' : 'f-t' });
      s += lines(cx, 232, x[0].split('|'), { s: 15, b: 1, lh: 17 });
    });
    host.innerHTML = svg(w, H, s, bad ? 'KI 85 Prozent, nach Sales 82 Prozent, minus 3 Prozentpunkte' : 'KI 85 Prozent, Sales 87 Prozent plus 2 Punkte, Finanzplanung 90 Prozent plus 3 Punkte');
  }
  function upd() {
    $(r, 'button').setAttribute('aria-pressed', String(bad));
    $(r, '.f-out').textContent = bad ? 'Der Schritt schadet: weglassen oder Ursachen klären.' : 'Jeder Schritt bringt Mehrwert (pp = Prozentpunkte).';
    if (redraw) redraw();
  }
  $(r, 'button').addEventListener('click', function () { bad = !bad; upd(); });
  upd();
  redraw = responsive(host, draw);
};

// Kleinste Quadrate mit Householder-QR auf Tschebyschow-Basis, x liegt in [-1, 1]
function cheb(x, d) { var r = [1, x]; for (var k = 2; k <= d; k++) r.push(2 * x * r[k - 1] - r[k - 2]); return r.slice(0, d + 1); }
function lsq(A, b) {
  var m = A.length, n = A[0].length, i, j, k;
  for (k = 0; k < n; k++) {
    var no = 0; for (i = k; i < m; i++) no += A[i][k] * A[i][k]; no = Math.sqrt(no);
    var al = A[k][k] > 0 ? -no : no, v = [], vv = 0;
    for (i = k; i < m; i++) v[i] = A[i][k]; v[k] -= al;
    for (i = k; i < m; i++) vv += v[i] * v[i];
    if (!vv) continue;
    for (j = k; j < n; j++) { var s = 0; for (i = k; i < m; i++) s += v[i] * A[i][j]; for (i = k; i < m; i++) A[i][j] -= 2 * s / vv * v[i]; }
    var t = 0; for (i = k; i < m; i++) t += v[i] * b[i]; for (i = k; i < m; i++) b[i] -= 2 * t / vv * v[i];
  }
  var c = [];
  for (i = n - 1; i >= 0; i--) { var u = b[i]; for (j = i + 1; j < n; j++) u -= A[i][j] * c[j]; c[i] = u / A[i][i]; }
  return c;
}
F.overfit = function (el) {
  var train = [[-0.956,-0.08],[-0.854,-0.061],[-0.732,-0.558],[-0.64,-0.475],[-0.532,-0.693],[-0.354,-0.87],[-0.268,-0.594],[-0.176,-0.475],[-0.077,-0.48],[0.076,0.057],[0.173,0.458],[0.296,0.91],[0.397,0.699],[0.529,0.736],[0.62,0.648],[0.76,0.328],[0.807,0.708],[0.983,0.072]];
  var test = [[-0.898,-0.029],[-0.784,-0.545],[-0.664,-0.493],[-0.524,-0.751],[-0.316,-0.718],[-0.222,-0.667],[-0.067,-0.025],[0.06,0.036],[0.188,0.725],[0.312,0.387],[0.505,0.964],[0.63,0.83],[0.799,0.548],[0.89,0.52]];
  function fit(d) {
    var c = lsq(train.map(function (p) { return cheb(p[0], d); }), train.map(function (p) { return p[1]; }));
    return function (x) { return cheb(x, d).reduce(function (s, v, i) { return s + v * c[i]; }, 0); };
  }
  function rmse(f, pts) { return Math.sqrt(pts.reduce(function (s, p) { return s + Math.pow(p[1] - f(p[0]), 2); }, 0) / pts.length); }
  var fits = [], best = 1e9, bestD = 1;
  for (var d = 1; d <= 15; d++) { var f = fit(d), o = { f: f, tr: rmse(f, train), te: rmse(f, test) }; fits[d] = o; if (o.te < best - 1e-3) { best = o.te; bestD = d; } }
  var id = uid('deg');
  function board(pts, t1, t2) {
    var s = circ(60, 60, 54, 'f-soft f-edge') + circ(60, 60, 34, 'f-bg f-edge') + circ(60, 60, 14, 'f-y f-edge') + pts.map(function (p) { return circ(p[0], p[1], 4.5, 'f-ink f-dot'); }).join('');
    return '<div class="f-board">' + svg(120, 120, s, 'Zielscheibe: Bias ' + t1 + ', Varianz ' + t2) + '<p>Bias ' + t1 + '<br>Varianz ' + t2 + '</p></div>';
  }
  var r = h(el, '<label class="f-slider" for="' + id + '">Polynomgrad <b class="f-dv"></b></label><input id="' + id + '" type="range" min="1" max="15" step="1" value="1">' +
    '<div></div><p class="f-note">Volle Punkte: Training. Ringe: neue Testpunkte.</p><div class="f-verdict" aria-live="polite"></div>' +
    '<p class="f-h">Bias und Varianz an der Zielscheibe</p><div class="f-boards">' +
    board([[57, 56], [64, 59], [60, 65], [55, 62], [65, 65]], 'niedrig', 'niedrig') +
    board([[30, 52], [78, 34], [68, 90], [40, 82], [88, 62]], 'niedrig', 'hoch') +
    board([[84, 32], [90, 38], [81, 40], [88, 29], [93, 46]], 'hoch', 'niedrig') +
    board([[92, 20], [100, 74], [66, 16], [78, 52], [106, 46]], 'hoch', 'hoch') + '</div>');
  var input = $(r, 'input'), host = input.nextSibling, redraw;
  function draw(W) {
    var w = Math.min(W, 640), H = 280, deg = +input.value, f = fits[deg].f, clip = uid('clip');
    function X(x) { return 12 + (x + 1) / 2 * (w - 24); }
    function Y(y) { return H / 2 - y * 92; }
    var d = '';
    for (var i = 0; i <= 240; i++) { var x = -1 + i / 120, y = Math.max(-4, Math.min(4, f(x))); d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); }
    var s = '<clipPath id="' + clip + '"><rect x="2" y="2" width="' + (w - 4) + '" height="' + (H - 4) + '"/></clipPath>' + rect(1, 1, w - 2, H - 2, 'f-s f-gridframe', 8) +
      '<g clip-path="url(#' + clip + ')">' + path(d, 'f-s f-big') + '</g>' +
      train.map(function (p) { return circ(X(p[0]), Y(p[1]), 5, 'f-y f-edge'); }).join('') + test.map(function (p) { return circ(X(p[0]), Y(p[1]), 4, 'f-ring-test'); }).join('');
    host.innerHTML = svg(w, H, s, 'Kurve mit Polynomgrad ' + deg + ' durch verrauschte Punkte');
  }
  function upd() {
    var deg = +input.value, o = fits[deg];
    var kind = deg <= 2 ? 0 : (deg > bestD && o.te > best * 1.15 ? 2 : 1);
    var lab = ['Underfitting', 'Passt gut', 'Overfitting'][kind];
    $(r, '.f-dv').textContent = String(deg);
    var v = $(r, '.f-verdict');
    v.innerHTML = '<p class="f-big"><mark class="f-mark' + (kind === 1 ? '' : ' f-warn') + '">' + lab + '</mark></p><div class="f-errs"><p>Trainingsfehler <b>' + de(o.tr, 2) + '</b></p><p>Testfehler <b>' + de(o.te, 2) + '</b></p></div>';
    if (redraw) redraw();
  }
  input.addEventListener('input', upd);
  upd();
  redraw = responsive(host, draw);
};
})();
