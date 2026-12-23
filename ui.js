(function () {
'use strict';
/* migratie van oude (Nederlandse) namen in opgeslagen data naar Engelse namen */
var NLMAP = {"Berlijn": "Berlin", "Brussel": "Brussels", "Londen": "London", "Parijs": "Paris", "Antwerpen": "Antwerp", "Kopenhagen": "Copenhagen", "München": "Munich", "Keulen": "Cologne", "Wenen": "Vienna", "Lissabon": "Lisbon", "Milaan": "Milan", "Napels": "Naples", "Athene": "Athens", "Boedapest": "Budapest", "Praag": "Prague", "Warschau": "Warsaw", "Boekarest": "Bucharest", "Belgrado": "Belgrade", "Kiev": "Kyiv", "Turijn": "Turin", "Mexico-Stad": "Mexico City", "Kaapstad": "Cape Town", "Addis Abeba": "Addis Ababa", "Khartoem": "Khartoum", "Teheran": "Tehran", "Riyad": "Riyadh", "Bagdad": "Baghdad", "Jeruzalem": "Jerusalem", "Beiroet": "Beirut", "Tasjkent": "Tashkent", "Koeweit": "Kuwait City", "Bakoe": "Baku", "Tokio": "Tokyo", "Seoel": "Seoul", "Peking": "Beijing", "Sjanghai": "Shanghai", "Hongkong": "Hong Kong", "Manilla": "Manila", "Ho Chi Minhstad": "Ho Chi Minh City", "Firenze": "Florence", "Genève": "Geneva", "Europa West & Noord": "Western & Northern Europe", "Europa Zuid & Oost": "Southern & Eastern Europe", "Noord-Amerika": "North America", "Zuid-Amerika": "South America", "Afrika": "Africa", "Midden-Oosten & Centraal-Azië": "Middle East & Central Asia", "Zuid- & Oost-Azië": "South & East Asia", "Zuidoost-Azië & Oceanië": "Southeast Asia & Oceania", "Achtste finales": "Round of 16", "Kwartfinales": "Quarter-finals", "Halve finales": "Semi-finals", "Finale": "Final"};
function nlStr(s) { if (NLMAP.hasOwnProperty(s)) return NLMAP[s]; if (s.indexOf('f:') === 0 && NLMAP.hasOwnProperty(s.slice(2))) return 'f:' + NLMAP[s.slice(2)]; return s; }
function nlFix(o) { if (typeof o === 'string') return nlStr(o); if (Array.isArray(o)) return o.map(nlFix); if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { r[nlStr(k)] = nlFix(o[k]); }); return r; } return o; }
function nlTeamName(n) { var m = /^(.+?)( \d+| Oud)?$/.exec(n); return m && NLMAP.hasOwnProperty(m[1]) && m[1] !== 'Finale' ? NLMAP[m[1]] + (m[2] || '') : n; }
function nlMig(key, o) { var a = JSON.stringify(o), r = nlFix(o), b = JSON.stringify(r); if (a !== b) { try { localStorage.setItem(key, b); } catch (e) {} } return r; }

var C = Core, W = C.W, H = C.H, PR = C.PR, BR = C.BR, DT = C.DT, GY0 = C.GY0, GY1 = C.GY1, NET = C.NET, POST = C.POST;
function $(id) { return document.getElementById(id); }
var OX = 76, OY = 76, LW = W + 2 * OX, LH = H + 2 * OY;
var TYPES = { human: 'Human', champ: 'Aarhus (built-in)', champ2: 'Berlin (built-in)', champ3: 'Chicago (built-in, trainer)', bot: 'Singapore (built-in, bot)', random: 'Random NN' };
var COL = ['#e5484d', '#3e8bff'], NAMES = ['Red', 'Blue'];
/* ---------- teamkleuren: elk team heeft een randkleur en een middenkleur ---------- */
var PAL = { champ: ['#d62839', '#ffd166'], champ2: ['#2563eb', '#ffffff'], champ3: ['#16a34a', '#fde68a'], bot: ['#6b7280', '#e5e7eb'], human: ['#f97316', '#1f2937'], random: ['#a855f7', '#fef3c7'] };
function hexRgb(h) { var n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbHex(a) { return '#' + a.map(function (v) { var s = Math.max(0, Math.min(255, Math.round(v))).toString(16); return s.length < 2 ? '0' + s : s; }).join(''); }
function shade(h, k) { var a = hexRgb(h), t = k < 0 ? 0 : 255, q = Math.abs(k); return rgbHex(a.map(function (v) { return v + (t - v) * q; })); }
function hslHex(h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0; if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; } return rgbHex([(r + m) * 255, (g + m) * 255, (b + m) * 255]); }
function hueRot(hex, deg) { var a = hexRgb(hex).map(function (v) { return v / 255; }), mx = Math.max(a[0], a[1], a[2]), mn = Math.min(a[0], a[1], a[2]), l = (mx + mn) / 2, d = mx - mn, h = 0, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); if (d) { if (mx === a[0]) h = ((a[1] - a[2]) / d) % 6; else if (mx === a[1]) h = (a[2] - a[0]) / d + 2; else h = (a[0] - a[1]) / d + 4; h *= 60; } return hslHex(h + deg, Math.max(45, s * 100), Math.min(65, Math.max(35, l * 100))); }
function cdist(a, b) { var p = hexRgb(a), q = hexRgb(b); return Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2])); }
function hashCols(id) { var h = 0, i; for (i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; var hue = h % 360; return [hslHex(hue, 70, 48), hslHex(hue + 150, 80, 78)]; }
function validCol(c) { return Array.isArray(c) && c.length === 2 && /^#[0-9a-f]{6}$/i.test(c[0]) && /^#[0-9a-f]{6}$/i.test(c[1]); }
function teamCols(type) { if (type.indexOf('team:') === 0) { var tq = teamById(type.slice(5)); return tq && validCol(tq.col) ? tq.col.slice() : hashCols(type.slice(5)); } return (PAL[type] || PAL.random).slice(); }

var CH = { 3: [C.Brain.fromArray(CHAMP), C.Brain.fromArray(CHAMP2), C.Brain.fromArray(CHAMP3C)], 5: [C.Brain.fromArray(CHAMP5A), C.Brain.fromArray(CHAMP5B), C.Brain.fromArray(CHAMP5C)] }, teams = [], lgSel = {};
CH[10] = CH[5]; /* 10 tegen 10: de 5-tegen-5 breinen spelen ook met 10 */
function champs() { return CH[+$('size').value] || CH[3]; }
/* ---------- eigen teams (opgeslagen in deze browser) ---------- */
function cleanML(a) { return Array.isArray(a) ? a.filter(function (e) { return e && Array.isArray(e.p) && e.n && e.k; }).slice(-240) : []; }
function validW(a) { return Array.isArray(a) && (a.length === C.NW || a.length === C.OLD_NW); }
try {
  var st = JSON.parse(localStorage.getItem('bv.teams') || 'null');
  if (Array.isArray(st)) st.forEach(function (x) { if (x && x.id && x.name) teams.push({ id: x.id, name: nlTeamName(String(x.name).slice(0, 20)), gen: x.gen | 0, brain: validW(x.w) ? C.Brain.fromArray(x.w) : null, ml: cleanML(x.ml), col: validCol(x.col) ? x.col : null, mode: x.mode === 'win' ? 'win' : 'old' }); });
  else {
    var sv = JSON.parse(localStorage.getItem('bv.mine') || 'null');
    if (validW(sv)) teams.push({ id: 't' + Date.now().toString(36), name: 'My team 1', gen: 0, brain: C.Brain.fromArray(sv) });
  }
} catch (e) {}
var dbc = null, dbPath = '', dbSig = {}, dbBusy = false, dbAgain = false;
function dbSync() {
  if (!dbc) return;
  if (dbBusy) { dbAgain = true; return; }
  dbBusy = true; var ops = [];
  try {
    teams.forEach(function (x) {
      var o = { id: x.id, name: x.name, gen: x.gen, w: x.brain ? x.brain.toJSON() : null, ml: x.ml || [], col: validCol(x.col) ? x.col : null, mode: x.mode === 'win' ? 'win' : 'old' }, s = JSON.stringify(o);
      if (dbSig[x.id] !== s) { dbSig[x.id] = s; ops.push(dbc.doc(dbPath + '/' + x.id).set(o)); }
    });
    Object.keys(dbSig).forEach(function (id) { if (!teamById(id)) { delete dbSig[id]; ops.push(dbc.doc(dbPath + '/' + id).delete()); } });
  } catch (e) {}
  Promise.all(ops).catch(function () { $('brMsg').textContent = 'Saving to your account failed; try again later.'; }).then(function () { dbBusy = false; if (dbAgain) { dbAgain = false; dbSync(); } });
}
/* opslag met voorrang: lukt het opslaan niet, dan laat de lessons-learned-pool de oudste leerpunten los en proberen we opnieuw */
var lsStat = { dropped: 0, fail: 0 };
function lsPrio(key, str) {
  for (var tries = 0; tries < 14; tries++) {
    try { localStorage.setItem(key, str); return true; } catch (e) {}
    var o = lesLoad(), big = null; [3, 5].forEach(function (n) { if (Array.isArray(o[n]) && o[n].length > 20 && (!big || o[n].length > o[big].length)) big = n; });
    if (!big) break;
    var d = Math.ceil(o[big].length * 0.25); o[big] = o[big].slice(d); lsStat.dropped += d;
    if (!lesSave(o)) { try { localStorage.removeItem('bv_les'); } catch (e2) {} }
  }
  lsStat.fail++; return false;
}
function saveTeams() {
  var ok = false;
  try {
    ok = lsPrio('bv.teams', JSON.stringify(teams.map(function (x) { return { id: x.id, name: x.name, gen: x.gen, w: x.brain ? x.brain.toJSON() : null, ml: x.ml || [], col: validCol(x.col) ? x.col : null, mode: x.mode === 'win' ? 'win' : 'old' }; })));
  } catch (e) {}
  dbSync();
  return ok || !!dbc;
}
(function () {
  var t = setTimeout(function () {}, 0);
  Promise.resolve().then(function () { return claude.use('db'); }).then(function (db) {
    if (!db) return null;
    return claude.use('user').then(function (us) { return us ? us.id() : null; }).then(function (uid) {
      if (!uid) return null;
      var path = 'data/users/' + uid + '/teams';
      return db.collection(path).get().then(function (snap) {
        snap.docs.forEach(function (d) {
          var v = d.data(); if (!v) return; var id = d.id || v.id; if (!id || !v.name) return;
          dbSig[id] = JSON.stringify({ id: id, name: v.name, gen: v.gen | 0, w: v.w || null, ml: Array.isArray(v.ml) ? v.ml : [], col: validCol(v.col) ? v.col : null, mode: v.mode === 'win' ? 'win' : 'old' });
          var ex = teamById(id), br = validW(v.w) ? C.Brain.fromArray(v.w) : null;
          if (!ex) teams.push({ id: id, name: String(v.name).slice(0, 20), gen: v.gen | 0, brain: br, ml: cleanML(v.ml), col: validCol(v.col) ? v.col : null, mode: v.mode === 'win' ? 'win' : 'old' });
          else if ((v.gen | 0) > ex.gen) { if (!(ex.ml && ex.ml.length)) ex.ml = cleanML(v.ml); if (!validCol(ex.col) && validCol(v.col)) ex.col = v.col; ex.mode = v.mode === 'win' ? 'win' : 'old'; ex.name = String(v.name).slice(0, 20); ex.gen = v.gen | 0; ex.brain = br; }
        });
        dbc = db; dbPath = path;
        return true;
      });
    });
  }).then(function (ok) {
    if (!ok) return;
    var keep = $('trTeam').value; rebuildSelects(); if (keep && teamById(keep)) { $('trTeam').value = keep; showTeamBrain(); }
    saveTeams();
    if (!running) $('brMsg').textContent = 'Teams are also stored in your account (' + teams.length + ' loaded).';
  }).catch(function () {});
})();
function teamById(id) { for (var i = 0; i < teams.length; i++) if (teams[i].id === id) return teams[i]; return null; }
function addOpt(sel, val, txt, dis) { var o = document.createElement('option'); o.value = val; o.textContent = txt; if (dis) o.disabled = true; sel.appendChild(o); }
function rebuildSelects() {
  ['selA', 'selB'].forEach(function (id, k) {
    var s = $(id), cur = s.value; s.innerHTML = '';
    Object.keys(TYPES).forEach(function (t) { addOpt(s, t, TYPES[t]); });
    teams.forEach(function (x) { addOpt(s, 'team:' + x.id, 'Team: ' + x.name + (x.brain ? '' : ' (empty)'), !x.brain); });
    s.value = cur || (k === 0 ? 'champ' : 'champ2'); if (!s.value) s.value = k === 0 ? 'champ' : 'champ2';
  });
  var tt = $('trTeam'), tc = tt.value; tt.innerHTML = '';
  if (!teams.length) addOpt(tt, '', '(no team yet: create one)', true);
  teams.forEach(function (x) { addOpt(tt, x.id, x.name + (x.brain ? ' · ' + x.gen + ' gen' : ' (empty)')); });
  if (tc && teamById(tc)) tt.value = tc;
  var tf = $('tmFrom'), fc = tf.value; tf.innerHTML = '';
  addOpt(tf, 'empty', 'Empty (start from scratch)'); addOpt(tf, 'champ', 'Aarhus (built-in)'); addOpt(tf, 'champ2', 'Berlin (built-in)'); addOpt(tf, 'champ3', 'Chicago (built-in, trainer)');
  teams.forEach(function (x) { if (x.brain) addOpt(tf, 'team:' + x.id, 'Team: ' + x.name); });
  if (fc) tf.value = fc; if (!tf.value) tf.value = 'champ';
  var to = $('trOpp'), oc = to.value; to.innerHTML = '';
  addOpt(to, 'mix', 'Default mix'); addOpt(to, 'champ', 'Aarhus (built-in)'); addOpt(to, 'champ2', 'Berlin (built-in)'); addOpt(to, 'champ3', 'Chicago (built-in, trainer)'); addOpt(to, 'both', 'Aarhus + B');
  teams.forEach(function (x) { if (x.brain) addOpt(to, 'team:' + x.id, 'Team: ' + x.name); });
  if (oc) to.value = oc; if (!to.value) to.value = 'mix';
  showTeamBrain(); rebuildLeague();
}
function tmRandCol() { var c = hashCols('n' + Math.random()); $('tmRim').value = c[0]; $('tmMid').value = c[1]; }
function showTeamCols() { var x = curTeam(); if (!x) return; if ($('tcName')) $('tcName').value = x.name; var c = validCol(x.col) ? x.col : hashCols(x.id); $('tcRim').value = c[0]; $('tcMid').value = c[1]; }
function showTeamBrain() { showTeamCols(); wtsInfo(teamById($('trTeam').value)); if (typeof wzSync === 'function') wzSync(); var x = teamById($('trTeam').value); $('brainTx').value = x && x.brain ? JSON.stringify(x.brain.toJSON()) : ''; mlInfo(); }
rebuildSelects();

/* ---------- canvas ---------- */
var cv = $('cv'), ctx = cv.getContext('2d'), sc = 1;
function fit() {
  var w = cv.parentElement.clientWidth || 600, dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * LH / LW * dpr); sc = cv.width / LW;
}
window.addEventListener('resize', fit); fit();

var G = { m: null, phase: 'idle', timer: 0, dec: null, drag: null, ptr: { x: 0, y: 0 }, goalT: 0, goalFlag: false, acc: 0, trail: [],
  n: 3, rot: 0, speed: 3, tally: [0, 0, 0], brains: [null, null], types: ['human', 'champ'], time: 0, goalTeam: -1, lastAim: null };

function brainFor(t) { var cs = CH[G.n] || CH[3]; return t === 'human' ? null : t === 'champ' ? cs[0] : t === 'champ2' ? cs[1] : t === 'champ3' ? cs[2] : t.indexOf('team:') === 0 ? ((teamById(t.slice(5)) || {}).brain || new C.Brain()) : t === 'bot' ? C.SimpleBot : new C.Brain(); }
function flushRec() { if (G.recs && G.recs.some(function (r) { return r && r.total > 0; })) { G.recs.forEach(function (r) { if (r) r.total = 0; }); saveTeams(); mlInfo(); } }
function recBefore() { if (G.recs && !G.scen) G.recs.forEach(function (r) { if (r) r.before(G.m); }); }
function recAfter(g) { if (G.recs && !G.scen) G.recs.forEach(function (r) { if (r) r.after(G.m, g); }); }
function newGame(keepTally) {
  G.scen = null;
  G.n = +$('size').value; G.types = [$('selA').value, $('selB').value]; setCols();
  if (!keepTally) G.tally = [0, 0, 0];
  G.brains = G.types.map(brainFor);
  flushRec(); G.recs = [null, null];
  [0, 1].forEach(function (k) { var ty = G.types[k], tq = ty.indexOf('team:') === 0 ? teamById(ty.slice(5)) : null; if (tq && tq.brain) { if (!tq.ml) tq.ml = []; G.recs[k] = new C.Mistakes.Recorder({ log: tq.ml, side: k, max: C.Mistakes.MAXLOG }); } });
  G.m = new C.Match({ chaos: +$('chaos').value, turnsPer: +$('turns').value, firstTeam: Math.random() < 0.5 ? 0 : 1, n: G.n });
  G.note = ''; G.trail = []; G.drag = null; G.goalFlag = false; $('ov').classList.remove('on');
  hud(); beginTurn();
}
function setCols() {
  var a = teamCols(G.types[0]), b = teamCols(G.types[1]);
  if (cdist(a[0], b[0]) < 110) { var sw = [b[1], b[0]]; if (cdist(a[0], sw[0]) >= 110) b = sw; else b = [hueRot(b[0], 180), b[1]]; }
  G.cols = [a, b];
  var l0 = label(0), l1 = label(1); if (l0 === l1) { l0 += ' (left)'; l1 += ' (right)'; } NAMES[0] = l0; NAMES[1] = l1;
}
function label(k) { var t = G.types[k]; if (t.indexOf('team:') === 0) { var x = teamById(t.slice(5)); return x ? x.name : 'Team'; } return TYPES[t]; }
function actor() { var m = G.m; return m.mode === 'block' ? 1 - m.team : m.team; }
function hud() {
  var m = G.m; if (!m) return;
  $('sA').textContent = m.score[0]; $('sB').textContent = m.score[1];
  $('lA').textContent = m.done[0] + ' flicks'; $('lB').textContent = m.done[1] + ' flicks';
  $('nA').textContent = NAMES[0]; $('nB').textContent = NAMES[1];
  if (G.cols) [['dA', 0, 'shA'], ['dB', 1, 'shB']].forEach(function (x) { var cc = G.cols[x[1]]; $(x[0]).style.background = 'radial-gradient(circle, ' + cc[1] + ' 0 38%, ' + cc[0] + ' 42%)'; var sh = $(x[2]); sh.textContent = NAMES[x[1]]; sh.style.color = cc[0]; });
  var ac = actor(), blk = m.mode === 'block';
  [['tA', 'rA', 0], ['tB', 'rB', 1]].forEach(function (x) {
    var on = ac === x[2] && !m.over, el = $(x[0]), r = $(x[1]);
    el.classList.toggle('turn-atk', on && !blk); el.classList.toggle('turn-def', on && blk);
    r.style.visibility = on ? 'visible' : 'hidden'; r.className = 'role ' + (blk ? 'def' : 'atk'); r.textContent = blk ? 'BLOCK' : 'ATTACK';
  });
  $('turnInfo').textContent = m.over ? 'einde' : 'flick ' + Math.min(m.done[0] + m.done[1] + 1, 2 * m.turnsPer) + '/' + (2 * m.turnsPer) + (m.mode === 'block' ? ' · block' : '');
  [['a','atk'],['b','blk'],['k','skip'],['f','foul'],['l','lost'],['x','miss'],['g','gl'],['o','og'],['h','keep'],['a_','fa'],['b_','fb'],['c_','fk']].forEach(function (k) { for (var q = 0; q < 2; q++) $('s_' + k[0] + q).textContent = m.st[q][k[1]]; });
  for (var q2 = 0; q2 < 2; q2++) $('s_m' + q2).textContent = m.st[q2].blk + m.st[q2].skip;
  var t = G.tally; $('tally').textContent = 'Series: ' + NAMES[0] + ' ' + t[0] + ' · draw ' + t[1] + ' · ' + NAMES[1] + ' ' + t[2];
}
function status(s) { $('status').textContent = s; }
function beginTurn() {
  var m = G.m;
  if (m.over) { finish(); return; }
  recBefore();
  var t = actor(), blk = m.mode === 'block', pre = G.note ? G.note + ' ' : '';
  if (!blk && m.streak >= 3 && !m.over) pre += 'That piece has flicked 3 times: another piece must go. ';
  $('skipB').hidden = true;
  if (G.types[t] === 'human') {
    G.phase = 'aim';
    if (blk) { status(pre + NAMES[t] + ': block flick. Place a piece between ball and goal; do not touch the ball or attackers.'); $('skipB').hidden = false; }
    else status(pre + NAMES[t] + ' to play: drag a piece backwards and release.');
  } else { G.phase = 'think'; G.timer = blk ? 0.35 : 0.55; status(pre + NAMES[t] + ' ' + (blk ? 'is choosing a block…' : 'is thinking…')); }
  hud();
}
var SCN = { basic_close: 'Basics: right in front of goal', basic_mid: 'Basics: medium distance', basic_far: 'Basics: from far', basic_side: 'Basics: from the side', basic_angle: 'Basics: piece stands at an angle behind the ball', basic_turn: 'Basics: piece stands elsewhere', finish: 'Finishing', build: 'Build-up', duel: '1-on-1', defend: 'Defending + block', setpiece: 'Free kick', shoot_open: 'Shooting: open goal', shoot_keeper: 'Shooting: with keeper', shoot_angle: 'Shooting: sharp angle', shoot_long: 'Shooting: from distance', counter: 'Counter 2-on-1', corner: 'Corner kick', clear: 'Clearing', corners: 'From all angles (finishing)' };
function newScenario() {
  var kv = $('scKind').value, kind = kv === 'rand' ? C.KINDS[Math.floor(Math.random() * C.KINDS.length)] : kv, tm = curTeam(), ov = $('trOpp').value;
  G.n = +$('size').value; G.scen = kind; flushRec(); G.recs = [null, null];
  G.types = [tm && tm.brain ? 'team:' + tm.id : 'champ', ov === 'mix' ? 'bot' : ov === 'both' ? 'champ' : ov];
  setCols(); G.brains = G.types.map(brainFor);
  G.m = new C.Match({ chaos: +$('chaos').value, turnsPer: C.SC_TURNS[kind], firstTeam: kind === 'defend' ? 1 : 0, n: G.n });
  C.scenarioSetup(kind, Math.random)(G.m);
  G.note = 'Exercise: ' + SCN[kind] + '.'; G.trail = []; G.drag = null; G.goalFlag = false; $('ov').classList.remove('on');
  hud(); beginTurn();
}
function finish() {
  var m = G.m, a = m.score[0], b = m.score[1];
  flushRec();
  if (G.scen) {
    G.phase = 'over'; $('ovT').textContent = a > b ? 'Scored!' : b > a ? 'Goal conceded' : 'No goal';
    $('ovP').textContent = 'Exercise: ' + SCN[G.scen] + ' · ' + a + '–' + b; $('ov').classList.add('on'); status('Exercise finished.'); hud();
    return;
  }
  G.phase = 'over'; G.tally[a > b ? 0 : a === b ? 1 : 2]++;
  $('ovT').textContent = a === b ? 'Draw ' + a + '–' + b : NAMES[a > b ? 0 : 1] + ' wins ' + Math.max(a, b) + '–' + Math.min(a, b);
  $('ovP').textContent = NAMES[0] + ' vs ' + NAMES[1];
  $('ov').classList.add('on'); status('Fluitsignaal.'); hud();
}
function doFlick(d) {
  var r = G.m.mode === 'block' ? G.m.flickBlock(d.i, d.angle, d.power) : G.m.flick(d.i, d.angle, d.power);
  $('skipB').hidden = true;
  G.phase = 'moving'; G.acc = 0; G.goalFlag = false; G.trail = []; G.drag = null; G.dec = null;
  status('…');
}
function endMoving() {
  var m = G.m;
  if (m.mode === 'block') {
    var t = 1 - m.team, ok = m.endBlock(); recAfter(-1);
    G.note = ok ? NAMES[t] + ' sets a block.' : 'Block foul by ' + NAMES[t] + ' (ball or attacker touched): block reverted.';
    hud(); beginTurn(); return;
  }
  var prev = m.team, o = 1 - prev, gl = m.endTurn(); recAfter(gl);
  var r = m.reason;
  G.note = r === 'keep' ? NAMES[prev] + ' keeps possession.' : r === 'foul' ? 'Foul by ' + NAMES[prev] + ' (opponent touched first): free flick for ' + NAMES[o] + '.' :
    r === 'miss' ? NAMES[prev] + ' misses the ball: possession to ' + NAMES[o] + '.' : r === 'opp' ? 'Ball touches an opponent: possession to ' + NAMES[o] + '.' : '';
  hud(); beginTurn();
}

/* ---------- update ---------- */
function update(dt) {
  var m = G.m; if (!m) return;
  G.time += dt;
  var sp = G.speed;
  if (G.phase === 'think') {
    G.timer -= dt * sp;
    if (G.timer <= 0) {
      var t = actor(), d;
      if (m.mode === 'block') {
        d = G.brains[t] === C.SimpleBot ? C.blockDecide(m, t) : G.brains[t].decide(m, t, Math.random);
        if (!d) { m.skipBlock(); recAfter(-1); G.note = NAMES[t] + ' does not block.'; beginTurn(); return; }
      } else d = G.brains[t].decide(m, t, Math.random);
      G.dec = d; G.phase = 'preview'; G.timer = 0.5;
    }
  } else if (G.phase === 'preview') {
    G.timer -= dt * sp;
    if (G.timer <= 0) doFlick(G.dec);
  } else if (G.phase === 'moving') {
    G.acc += Math.min(dt, 0.05) * sp;
    var n = 0;
    while (G.acc >= DT && n < 400) {
      G.acc -= DT; n++;
      m.step(DT); m.t += DT;
      if ((n & 1) === 0 && m.ball.vx * m.ball.vx + m.ball.vy * m.ball.vy > 400) { G.trail.push({ x: m.ball.x, y: m.ball.y }); if (G.trail.length > 18) G.trail.shift(); }
      if (m.goal >= 0 && !G.goalFlag) { G.goalFlag = true; G.goalT = 1.5; G.goalTeam = m.goal; status('GOAL for ' + NAMES[m.goal] + '!'); }
      if (!G.goalFlag && ((m.t > 0.12 && m.settled()) || m.t > 7)) { endMoving(); break; }
    }
    if (G.goalFlag) { G.goalT -= dt * Math.min(sp, 3); if (G.goalT <= 0) { G.goalFlag = false; endMoving(); } }
    var b = m.ball; G.rot += (b.vx + b.vy) * Math.min(dt, 0.05) * sp / BR * 0.5;
  }
}

/* ---------- tekenen ---------- */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); }
function drawPitch() {
  // houten boarding
  var g = ctx.createLinearGradient(-OX, -OY, LW, LH); g.addColorStop(0, '#7a4f2a'); g.addColorStop(.5, '#6a4323'); g.addColorStop(1, '#5a3a1e');
  ctx.fillStyle = g; rr(-OX + 4, -OY + 4, LW - 8, LH - 8, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; rr(-OX + 4, -OY + 4, LW - 8, LH - 8, 20); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; rr(-OX + 8, -OY + 8, LW - 16, LH - 16, 16); ctx.stroke();
  // netten
  [[-NET, 0], [W, W + NET]].forEach(function (s, k) {
    ctx.fillStyle = '#16231d'; ctx.fillRect(s[0], GY0, NET, GY1 - GY0);
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; ctx.beginPath();
    for (var x = s[0]; x <= s[1]; x += 8) { ctx.moveTo(x, GY0); ctx.lineTo(x, GY1); }
    for (var y = GY0; y <= GY1; y += 8) { ctx.moveTo(s[0], y); ctx.lineTo(s[1], y); }
    ctx.stroke();
    ctx.strokeStyle = '#eef3f7'; ctx.lineWidth = 3; ctx.beginPath();
    var bx = k ? s[1] : s[0], ax = k ? s[0] : s[1];
    ctx.moveTo(ax, GY0); ctx.lineTo(bx, GY0); ctx.lineTo(bx, GY1); ctx.lineTo(ax, GY1); ctx.stroke();
  });
  // gras
  var n = 10; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  for (var i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#2d8a4b' : '#339a54'; ctx.fillRect(i * W / n, 0, W / n + 1, H); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.78)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
  circ(W / 2, H / 2, 62); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.8)'; circ(W / 2, H / 2, 3.5); ctx.fill();
  /* strafschopgebieden verwijderd: geen betekenis in het spel */
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, GY0); ctx.moveTo(0, GY1); ctx.lineTo(0, H); ctx.moveTo(W, 0); ctx.lineTo(W, GY0); ctx.moveTo(W, GY1); ctx.lineTo(W, H); ctx.stroke();
  // palen
  /* geen uitstekende palen: de muur eindigt bij de doelmond */
}
function drawPlayer(p, ring, pulse) {
  var rc = G.m && G.m.mode === 'block' ? '179,136,255' : '255,176,46';
  var t = p.team;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 5, PR, PR * .88, 0, 0, 6.2832); ctx.fill();
  var cc = (G.cols || [PAL.champ, PAL.champ2])[t], rim = cc[0], mid = cc[1];
  ctx.fillStyle = shade(rim, -0.4); circ(p.x, p.y, PR); ctx.fill();
  var g = ctx.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, PR);
  g.addColorStop(0, shade(rim, 0.3)); g.addColorStop(.5, rim); g.addColorStop(1, shade(rim, -0.2));
  ctx.fillStyle = g; circ(p.x, p.y, PR - 2.5); ctx.fill();
  var g2 = ctx.createRadialGradient(p.x - 3, p.y - 4, 1, p.x, p.y, PR - 8);
  g2.addColorStop(0, shade(mid, 0.25)); g2.addColorStop(1, mid);
  ctx.fillStyle = g2; circ(p.x, p.y, PR - 8.5); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
  var dir = t === 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(0,0,0,.4)'; circ(p.x + dir * 3, p.y, 2.6); ctx.fill();
  if (ring) {
    ctx.strokeStyle = 'rgba(' + rc + ',' + (0.55 + 0.45 * pulse) + ')'; ctx.lineWidth = 2.8; circ(p.x, p.y, PR + 4 + 1.5 * pulse); ctx.stroke();
  }
}
function drawBall(b) {
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x + 2.5, b.y + 4, BR, BR * .85, 0, 0, 6.2832); ctx.fill();
  var g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, BR); g.addColorStop(0, '#fff'); g.addColorStop(1, '#cfd6dd');
  ctx.fillStyle = g; circ(b.x, b.y, BR); ctx.fill();
  ctx.fillStyle = '#222';
  for (var i = 0; i < 5; i++) { var a = G.rot + i * 1.2566, r = BR * .58; circ(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 1.9); ctx.fill(); }
  circ(b.x, b.y, 2.4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; circ(b.x, b.y, BR); ctx.stroke();
}
function drawAim(p, ang, power, cone) {
  var len = 50 + power * 190, sg = G.m.chaos * (0.01 + 0.07 * power);
  if (cone && sg > 0) {
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, len + 40, ang - 2 * sg, ang + 2 * sg); ctx.closePath(); ctx.fill();
  }
  var ex = p.x + Math.cos(ang) * len, ey = p.y + Math.sin(ang) * len;
  ctx.strokeStyle = 'hsl(' + Math.round(120 - 110 * power) + ',90%,62%)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.setLineDash([9, 7]);
  ctx.beginPath(); ctx.moveTo(p.x + Math.cos(ang) * PR, p.y + Math.sin(ang) * PR); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = ctx.strokeStyle; ctx.beginPath();
  ctx.moveTo(ex + Math.cos(ang) * 10, ey + Math.sin(ang) * 10);
  ctx.lineTo(ex + Math.cos(ang + 2.5) * 10, ey + Math.sin(ang + 2.5) * 10); ctx.lineTo(ex + Math.cos(ang - 2.5) * 10, ey + Math.sin(ang - 2.5) * 10); ctx.fill();
}
function draw() {
  ctx.setTransform(sc, 0, 0, sc, 0, 0); ctx.clearRect(0, 0, LW, LH);
  ctx.translate(OX, OY); ctx.lineCap = 'butt';
  drawPitch();
  var m = G.m; if (!m) return;
  if (G.trail.length > 1) {
    for (var i = 1; i < G.trail.length; i++) { ctx.strokeStyle = 'rgba(255,255,255,' + (i / G.trail.length * 0.35) + ')'; ctx.lineWidth = BR * 1.2 * i / G.trail.length; ctx.beginPath(); ctx.moveTo(G.trail[i - 1].x, G.trail[i - 1].y); ctx.lineTo(G.trail[i].x, G.trail[i].y); ctx.stroke(); }
  }
  var pulse = 0.5 + 0.5 * Math.sin(G.time * 5), humanTurn = G.phase === 'aim';
  var order = m.P.slice().sort(function (a, b) { return a.y - b.y; });
  order.forEach(function (p) {
    var ring = humanTurn && p.team === actor() && !(m.mode === 'attack' && m.blocked(p.id)) || (G.drag && G.drag.i === p.id) || ((G.phase === 'preview') && G.dec && G.dec.i === p.id);
    drawPlayer(p, ring, G.drag && G.drag.i === p.id ? 1 : pulse * (humanTurn ? 1 : 0.4));
  });
  drawBall(m.ball);
  if (m.streak >= 3 && m.streakId >= 0 && !m.over) {
    var bp = m.P[m.streakId], pu = 0.5 + 0.5 * Math.sin(G.time * 4);
    ctx.fillStyle = 'rgba(10,15,22,.55)'; circ(bp.x, bp.y, PR - 1); ctx.fill();
    ctx.save(); ctx.strokeStyle = 'rgba(229,72,77,' + (0.7 + 0.3 * pu) + ')'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); circ(bp.x, bp.y, PR + 4); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#e5484d'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(bp.x - 8, bp.y - 8); ctx.lineTo(bp.x + 8, bp.y + 8); ctx.moveTo(bp.x + 8, bp.y - 8); ctx.lineTo(bp.x - 8, bp.y + 8); ctx.stroke();
  }
  if (m.streak > 0 && m.streakId >= 0 && !m.over) {
    var sp0 = m.P[m.streakId]; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = 30; ctx.fillStyle = m.streak >= 3 ? '#e5484d' : 'rgba(10,15,22,.85)'; rr(sp0.x - tw / 2, sp0.y - PR - 20, tw, 15, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(m.streak + '/3', sp0.x, sp0.y - PR - 12.5);
  }
  if (G.drag) {
    var p = m.P[G.drag.i], dx = G.ptr.x - p.x, dy = G.ptr.y - p.y, d = Math.sqrt(dx * dx + dy * dy), pw = Math.min(1, d / 120);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(G.ptr.x, G.ptr.y); ctx.stroke();
    if (d > 14) drawAim(p, Math.atan2(-dy, -dx), pw, true);
  }
  if (G.phase === 'preview' && G.dec) drawAim(m.P[G.dec.i], G.dec.angle, G.dec.power, true);
  if (G.goalFlag) {
    var k = Math.min(1, (1.5 - G.goalT) * 4), sz = 70 + 14 * Math.sin(G.time * 8);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.globalAlpha = Math.min(1, k);
    ctx.font = '900 ' + sz + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText('GOAL!', 0, 0);
    ctx.fillStyle = G.cols[G.goalTeam][0]; ctx.fillText('GOAL!', 0, 0); ctx.restore();
  }
}

/* ---------- invoer ---------- */
function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * LW - OX, y: (e.clientY - r.top) / r.height * LH - OY }; }
cv.addEventListener('pointerdown', function (e) {
  var m = G.m; if (!m || G.phase !== 'aim') return;
  var p = pos(e), best = null, bd = PR * 1.7;
  for (var k = 0; k < m.P.length; k++) { var q = m.P[k]; if (q.team !== actor() || (m.mode === 'attack' && m.blocked(q.id))) continue; var d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } }
  if (!best) return;
  G.drag = { i: best.id }; G.ptr = p; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
});
cv.addEventListener('pointermove', function (e) { if (G.drag) { G.ptr = pos(e); e.preventDefault(); } });
function release(e) {
  if (!G.drag) return;
  var m = G.m, p = m.P[G.drag.i], dx = G.ptr.x - p.x, dy = G.ptr.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < 16) { G.drag = null; return; }
  doFlick({ i: p.id, angle: Math.atan2(-dy, -dx), power: Math.min(1, d / 120) });
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', function () { G.drag = null; });

/* ---------- knoppen ---------- */
$('skipB').onclick = function () { if (G.phase === 'aim' && G.m.mode === 'block') { var t = actor(); G.m.skipBlock(); recAfter(-1); G.note = NAMES[t] + ' does not block.'; G.drag = null; beginTurn(); } };
$('newG').onclick = function () { newGame(false); };
$('chaos').oninput = function () { $('chaosV').textContent = (+this.value).toFixed(2).replace(/0$/, ''); if (G.m) G.m.chaos = +this.value; };
$('chaos').oninput();
/* instellingen wijzigen start geen potje meer: alleen de knop 'Start game' doet dat */
['selA', 'selB', 'turns', 'size'].forEach(function (id) { $(id).addEventListener('change', function () { if (G.phase === 'idle') idleBoard(); }); });
Array.prototype.forEach.call(document.querySelectorAll('[data-sp]'), function (b) {
  b.onclick = function () { G.speed = +b.dataset.sp; Array.prototype.forEach.call(document.querySelectorAll('[data-sp]'), function (x) { x.classList.toggle('on', x === b); }); };
});

/* ---------- training ---------- */
var ev = null, running = false, gen = null, prog = 0, trainId = null;
function msg(s) { $('brMsg').textContent = s; }
function oppList(tm) {
  var v = $('trOpp').value, cs = champs();
  if (v === 'champ') return [cs[0].clone()]; if (v === 'champ2') return [cs[1].clone()]; if (v === 'champ3') return [cs[2].clone()]; if (v === 'both') return [cs[0].clone(), cs[1].clone()];
  if (v.indexOf('team:') === 0) { var o = teamById(v.slice(5)); return o && o.brain ? [o.brain.clone()] : []; }
  return [];
}
var bLog = [];
function pct(b) { return Math.round(100 * (b.w + 0.5 * b.d) / b.n); }
function benchVs(br, opp, n, o) {
  var w = 0, d = 0, l = 0;
  for (var k = 0; k < n; k++) { var s = k % 2, r = s ? C.playMatch(opp, br, o) : C.playMatch(br, opp, o), g = r.score[s] - r.score[1 - s]; if (g > 0) w++; else if (g === 0) d++; else l++; }
  return { w: w, d: d, l: l, n: n };
}
function benchRow(tm, label) {
  var o = { turns: 12, n: +$('size').value, chaos: 1 }, cs = champs(), sc = [pct(benchVs(tm.brain, C.SimpleBot, 40, o)), pct(benchVs(tm.brain, cs[0], 40, o)), pct(benchVs(tm.brain, cs[1], 40, o))], pv = bLog.length ? bLog[bLog.length - 1].sc : null;
  bLog.push({ label: label, sc: sc }); if (bLog.length > 10) bLog.shift();
  renderLog();
}
function renderLog() {
  var h = '<b>Score% (win=1, draw=½) against:</b> bot · Aarhus · Berlin<br>';
  bLog.forEach(function (r, i) {
    var p = i ? bLog[i - 1].sc : null;
    h += r.label + ': ' + r.sc.map(function (v, k) { var a = p ? (v > p[k] ? ' ↑' : v < p[k] ? ' ↓' : '') : ''; return v + '%' + a; }).join(' · ') + '<br>';
  });
  $('kLog').innerHTML = h;
}
function curTeam() { return teamById($('trTeam').value); }
function resetTrain() {
  running = false; ev = null; gen = null; prog = 0; trainId = null; $('trGo').textContent = 'Start training';
  bLog = []; $('kLog').textContent = ''; $('kGen').textContent = '0'; $('kBest').textContent = $('kAvg').textContent = $('kBot').textContent = '–'; $('trBar').style.width = '0'; drawChart();
}
function persist(extra) { var ok = saveTeams(); msg(ok ? (extra || 'Saved in this browser.') : 'Saving in the browser does not work here: copy the brain yourself.'); }
$('trGo').onclick = function () {
  if (running) { running = false; this.textContent = 'Resume training'; persist(); return; }
  var tm = curTeam(); if (!tm) { msg('Create a team first.'); return; }
  if (!ev || trainId !== tm.id) { ev = new C.Evolver({ n: +$('size').value, size: 40, matches: 6, turns: 12, seedBrain: tm.brain ? tm.brain.clone() : null, opponents: oppList(tm), win: tm.mode === 'win' }); ev.mode = $('trMode').value; ev.S = 24; trainId = tm.id; gen = null; if (tm.brain) benchRow(tm, 'start (gen ' + tm.gen + ')'); }
  running = true; this.textContent = 'Pause training'; msg((tm.brain ? 'Continue training from the current brain of ' + tm.name : 'Training from scratch for ' + tm.name) + ($('trOpp').value === 'mix' ? '.' : ', with fixed sparring partner(s).'));
};
$('trReset').onclick = resetTrain;
var school = null;
$('trSchool').onclick = function () {
  if (school) { school.stop = true; return; }
  var tm = curTeam(); if (!tm) { msg('Create a team first.'); return; }
  running = false; $('trGo').textContent = ev ? 'Resume training' : 'Start training';
  var n = +$('size').value, need = 3500, count = 0, S = [], fitIt = null, st = { stop: false }, brain = tm.brain ? tm.brain.clone() : new C.Brain(C.Brain.randomWeights(Math.random, 0.6)), btn = $('trSchool');
  school = st; btn.textContent = 'Stop trainer';
  (function step() {
    if (st.stop) { school = null; btn.textContent = 'Trainer: learn basics'; $('trBar').style.width = '0'; msg('Trainer stopped; the brain has not changed.'); return; }
    var t0 = performance.now();
    if (count < need) {
      while (performance.now() - t0 < 10 && count < need) { var s = C.Teacher.sample(n, Math.random); count++; if (s) for (var q = 0; q < s.length; q++) S.push(s[q]); }
      $('trBar').style.width = (count / need * 50).toFixed(0) + '%'; msg('Trainer is computing the best flicks… ' + count + '/' + need);
    } else {
      if (!fitIt) fitIt = C.Teacher.fit(brain, S, 60, Math.random);
      var r = null, pr = 0;
      do { r = fitIt.next(); if (!r.done) pr = r.value; } while (!r.done && performance.now() - t0 < 10);
      if (r.done) {
        school = null; btn.textContent = 'Trainer: learn basics'; tm.brain = brain; resetTrain(); rebuildSelects(); $('trTeam').value = tm.id; showTeamBrain();
        var o = { turns: 12, n: n, chaos: 1 }, g = ['basic_close', 'basic_mid', 'basic_far'].map(function (k) { var c = 0; for (var i = 0; i < 40; i++) if (C.playScenario(brain, C.SimpleBot, k, { n: n, rng: Math.random }).score[0] > 0) c++; return Math.round(c / 40 * 100); });
        benchRow(tm, 'after trainer'); persist('Trainer done. Scoring on an open goal: close up ' + g[0] + '%, medium distance ' + g[1] + '%, from far ' + g[2] + '%.');
        return;
      }
      $('trBar').style.width = (50 + pr * 50).toFixed(0) + '%'; msg('Trainer is teaching the network the good flicks… ' + Math.round(pr * 100) + '%');
    }
    setTimeout(step, 0);
  })();
};

/* ---------- leren van fouten: leerpunten uit echte potjes + eigen spel, door de Trainer gelabeld ---------- */
function mlInfo() {
  if (typeof lesInfo === 'function') lesInfo();
  var KNAME = { v: 'ball loss', m: 'ball missed', k: 'chances', g: 'goals-conceded streaks', f: 'block fouls', w: 'good goals' };
  var el = $('mlInfo'); if (!el) return;
  var tm = curTeam(), n = +$('size').value;
  if (!tm) { el.textContent = 'Create a team first.'; return; }
  var c = { v: 0, m: 0, k: 0, g: 0, f: 0, w: 0 }, tot = 0;
  (tm.ml || []).forEach(function (e) { if (e.n === n && c[e.k] != null) { c[e.k]++; tot++; } });
  el.textContent = tot ? 'Lessons of ' + tm.name + ' (' + n + ' vs ' + n + '): ' + Object.keys(c).map(function (k) { return c[k] + ' ' + KNAME[k]; }).join(' · ') + '.' : 'No lessons yet for ' + tm.name + ' (' + n + ' vs ' + n + '). Play games with this team: every mistake is stored.';
}
var mlTask = null, mlWorldOnly = false;
$('mlClear').onclick = function () { var tm = curTeam(); if (!tm || mlTask) return; tm.ml = []; saveTeams(); mlInfo(); $('mlRes').textContent = 'Lessons cleared.'; };
$('mlGo').onclick = function () {
  if (mlTask) { if (mlTask.stop || Date.now() - mlTask.beat > 8000) { mlTask.end('Training aborted.'); return; } mlTask.stop = true; return; }
  var tm = curTeam(); if (!tm || !tm.brain) { msg('Choose a team with a brain (first "Trainer: learn basics").'); return; }
  if (school) { msg('Wait until the Trainer has finished.'); return; }
  running = false; $('trGo').textContent = ev ? 'Resume training' : 'Start training';
  var n = +$('size').value, btn = $('mlGo'), st = { stop: false }, rng = Math.random, cs = champs(), opps = [C.SimpleBot, cs[0], cs[1]], oname = ['bot', 'Aarhus', 'Berlin'];
  var mine = mlWorldOnly ? lesPool(n) : (tm.ml || []).filter(function (e) { return e.n === n; }).concat($('mlWorld') && $('mlWorld').checked ? lesPool(n) : []), oldB = tm.brain, brain = oldB.clone();
  var stage = 0, i = 0, jobs = [], S = [], fitIt = null, own = [], vis = [], sOld = [], sNew = [], res = $('mlRes');
  mlTask = st; btn.textContent = 'Stop'; res.textContent = '';
  function slice(f) { var t0 = performance.now(); while (performance.now() - t0 < 12 && !f()) {} }
  function bar(p, t) { $('trBar').style.width = (p * 100).toFixed(0) + '%'; msg(t); }
  function end(t) { mlTask = null; btn.textContent = 'Train on mistakes'; $('trBar').style.width = '0'; msg(t); }
  var G1 = 90, nAtk = 3000, nBlk = 1200, aDone = 0, bEnt = null, ent = null, bi = 0, mi = 0, vi = 0, mistS = null;
  function stepInner() {
    if (st.stop) { end('Stopped; the brain has not changed.'); return; }
    if (stage === 0) { // eigen spel verzamelen
      slice(function () { var o = Math.floor(i / 30), k = i % 30, rec = new C.Mistakes.Recorder({ side: k % 2, log: own, max: 3000 }); C.Mistakes.playGame(brain, opps[o], k % 2, n, rng, rec, vis); i++; return i >= G1; });
      bar(i / G1 * 0.1, 'Collecting: ' + i + '/' + G1 + ' games against bot and Aarhus and Berlin…'); if (i >= G1) { stage = 1; i = 0; }
    } else if (stage === 1) { // reguliere Trainer-voorbeelden (aanval + blok) tegen vergeten
      if (!bEnt) bEnt = C.Mistakes.entriesFromPlay(n, nBlk, rng, true);
      slice(function () { if (aDone < nAtk) { var s = C.Teacher.sample(n, rng); aDone++; if (s) for (var q = 0; q < s.length; q++) S.push(s[q]); return false; } if (bi < bEnt.length) { var a = C.Mistakes.build(bEnt.slice(bi, bi + 10), 1, 0, rng); bi += 10; for (var z = 0; z < a.length; z++) S.push(a[z]); return false; } return true; });
      bar(0.1 + (aDone + bi) / (nAtk + nBlk) * 0.3, 'The Trainer is computing standard examples…'); if (aDone >= nAtk && bi >= bEnt.length) stage = 2;
    } else if (stage === 2) { // fouten + bezochte staten labelen
      if (!ent) { ent = mlWorldOnly ? mine : mine.concat(own); vis = vis.slice(0, Math.max(300, ent.length)); }
      var tot = ent.length + vis.length;
      slice(function () { if (mi < ent.length) { var a = C.Mistakes.build(ent.slice(mi, mi + 10), 4, 8, rng); mi += 10; for (var z = 0; z < a.length; z++) S.push(a[z]); return false; } if (vi < vis.length) { var b = C.Mistakes.build(vis.slice(vi, vi + 10), 4, 8, rng); vi += 10; for (var y = 0; y < b.length; y++) S.push(b[y]); return false; } return true; });
      bar(0.4 + Math.min(1, (mi + vi) / Math.max(1, tot)) * 0.15, 'The Trainer is labelling ' + ent.length + ' mistakes and ' + vis.length + ' visited positions…'); if (mi >= ent.length && vi >= vis.length) stage = 3;
    } else if (stage === 3) { // leren
      if (!fitIt) fitIt = C.Teacher.fit(brain, S, 30, rng, 0.003);
      var t0 = performance.now(), r, pr = 0; do { r = fitIt.next(); if (!r.done) pr = r.value; } while (!r.done && performance.now() - t0 < 12);
      bar(0.55 + (r.done ? 1 : pr) * 0.25, 'The network is learning from ' + S.length + ' examples… ' + Math.round((r.done ? 1 : pr) * 100) + '%'); if (r.done) { stage = 4; i = 0; }
    } else if (stage === 4) { // oud en nieuw vergelijken
      var o2 = { turns: 12, n: n, chaos: 1 };
      var oi = i % 3, pass = Math.floor(i / 3);
      if (pass < 6) { var a1 = benchVs(oldB, opps[oi], 20, o2), a2 = benchVs(brain, opps[oi], 20, o2); sOld[oi] = (sOld[oi] || { w: 0, d: 0, l: 0, n: 0 }); sNew[oi] = (sNew[oi] || { w: 0, d: 0, l: 0, n: 0 }); ['w', 'd', 'l', 'n'].forEach(function (k) { sOld[oi][k] += a1[k]; sNew[oi][k] += a2[k]; }); i++; bar(0.8 + i / 18 * 0.2, 'Comparing old and new brain… ' + i + '/18'); }
      else {
        var po = sOld.map(pct), pn = sNew.map(pct), ao = (po[0] + po[1] + po[2]) / 3, an = (pn[0] + pn[1] + pn[2]) / 3;
        var line = oname.map(function (nm, k) { return nm + ' ' + po[k] + '% → ' + pn[k] + '%'; }).join(' · ');
        if (an >= ao) { tm.brain = brain; resetTrain(); rebuildSelects(); $('trTeam').value = tm.id; showTeamBrain(); res.textContent = 'Accepted (average ' + ao.toFixed(0) + '% → ' + an.toFixed(0) + '%): ' + line + '.'; persist('Mistakes training done: new brain saved.'); end('Mistakes training done: new brain saved.'); }
        else { res.textContent = 'Rejected, the old brain stays (average ' + ao.toFixed(0) + '% → ' + an.toFixed(0) + '%): ' + line + '. The lessons are kept; try again.'; end('Mistakes training: new brain was not better, old brain stays.'); }
        return;
      }
    }
    setTimeout(step, 0);
  }
  function step() { st.beat = Date.now(); try { stepInner(); } catch (e) { end('Training failed: ' + (e && e.message ? e.message : e)); } }
  st.end = end; step();
};

/* ---------- From all angles: 5 lijnen x 10 balposities x 30 spelerplekken, verdedigers ver weg ---------- */
function cgMeasure(brain, n, passes) {
  var rate = new Array(C.Corners.NS).fill(0), tot = 0, p, i;
  for (p = 0; p < passes; p++) { var r = C.Corners.measure(brain, n, C.Corners.ALL, Math.random, 1, 8); tot += r.total; for (i = 0; i < rate.length; i++) rate[i] += r.rate[i] / passes; }
  return { rate: rate, total: tot / passes };
}
function cgDraw(cv, res) {
  var g = cv.getContext('2d'), sc = cv.width / (C.W - 400), w = cv.width, h = cv.height, s;
  g.fillStyle = '#1c5a33'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0.5, 0); g.lineTo(0.5, h); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(w - 4, C.GY0 * sc, 4, (C.GY1 - C.GY0) * sc);
  if (!res) return;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 11px sans-serif';
  for (s = 0; s < C.Corners.NS; s++) {
    var sp = C.Corners.spot(s), v = res.rate[s], x = (sp.x - 400) * sc, y = sp.y * sc * (h / (C.H * sc));
    g.fillStyle = 'hsl(' + Math.round(Math.min(1, v / 0.5) * 120) + ',70%,' + (v > 0.02 ? 38 : 28) + '%)';
    g.beginPath(); g.arc(x, y, 13, 0, 6.2832); g.fill();
    g.fillStyle = '#fff'; g.fillText(Math.round(v * 100), x, y + 0.5);
  }
}
function cgShow(which, res, label) { cgDraw($('cgM' + which), res); $('cgT' + which).textContent = label + (res ? ': scores with the first flick in ' + (res.total * 100).toFixed(1) + '% of situations (number = % per ball position)' : ''); }
cgDraw($('cgM1'), null); cgDraw($('cgM2'), null);
var cgTask = null;
$('cgMeasure').onclick = function () {
  var tm = curTeam(); if (!tm || !tm.brain) { msg('Choose a team with a brain.'); return; }
  if (cgTask) return;
  var n = +$('size').value; cgShow(2, cgMeasure(tm.brain, n, 2), 'Nu (' + tm.name + ')');
  $('cgRes').textContent = 'Measured on 1500 situations, twice with noise in the flick.';
};
$('cgGo').onclick = function () {
  if (cgTask) { if (cgTask.stop || Date.now() - cgTask.beat > 8000) { cgTask.end('Training aborted.'); return; } cgTask.stop = true; return; }
  var tm = curTeam(); if (!tm || !tm.brain) { msg('Choose a team with a brain (first "Trainer: learn basics").'); return; }
  if (school || mlTask || dfTask) { msg('Wait until the other training has finished.'); return; }
  running = false; $('trGo').textContent = ev ? 'Resume training' : 'Start training';
  var n = +$('size').value, btn = $('cgGo'), st = { stop: false }, rng = Math.random, cs = champs(), opps = [C.SimpleBot, cs[0], cs[1]], oname = ['bot', 'Aarhus', 'Berlin'];
  var mix = $('cgMix').value.split(',').map(Number), total = +$('cgN').value, mine = (tm.ml || []).filter(function (e) { return e.n === n; });
  var rN = mix[1], rM = mix[2]; if (rM > 0 && !mine.length) { rN += rM; rM = 0; }
  var oldB = tm.brain, brain = oldB.clone(), res = $('cgRes'), stage = 0, S = [], list = [], li = 0, found = 0, kN = 0, nDone = 0, kM = 0, mDone = 0, fitIt = null, before = null, sOld = [], sNew = [], ci = 0;
  cgTask = st; btn.textContent = 'Stop'; res.textContent = '';
  function slice(f) { var t0 = performance.now(); while (performance.now() - t0 < 12 && !f()) {} }
  function bar(p, t) { $('trBar').style.width = (p * 100).toFixed(0) + '%'; msg(t); }
  function end(t) { cgTask = null; btn.textContent = 'Train from all angles'; $('trBar').style.width = '0'; msg(t); }
  function stepInner() {
    if (st.stop) { end('Stopped; the brain has not changed.'); return; }
    if (stage === 0) {
      before = cgMeasure(oldB, n, 2); cgShow(1, before, 'Vóór'); cgShow(2, null, 'Na');
      var per = Math.min(C.Corners.N, total), passes = Math.ceil(total / per), q;
      for (q = 0; q < passes; q++) list = list.concat(C.Corners.pick(per, rng));
      stage = 1;
    } else if (stage === 1) { // de Trainer zoekt per situatie een schot dat scoort
      slice(function () { var l = C.Corners.label(n, list[li], rng, 6); li++; if (l.goal) { found++; for (var z = 0; z < l.s.length; z++) S.push(l.s[z]); } return li >= list.length; });
      bar(li / list.length * 0.4, 'The Trainer is looking for goals in ' + list.length + ' situations… ' + li + '/' + list.length + ' (found: ' + found + ')');
      if (li >= list.length) { if (!found) { end('The Trainer found no goal in these situations; nothing learned.'); return; } kN = Math.round(found * rN); kM = Math.round(found * rM); stage = 2; }
    } else if (stage === 2) { // normale standen: het brein blijft doen wat het deed (zo vergeet het niets)
      slice(function () {
        if (nDone >= kN) return true;
        var s;
        if (nDone % 10 < 3) { var e = C.Mistakes.entriesFromPlay(n, 1, rng, true); s = e.length ? C.Teacher.selfOf(oldB, C.Teacher.toMatch(e[0], 0, rng), true) : null; } else s = C.Teacher.selfAtk(oldB, n, rng);
        nDone++; if (s) for (var z = 0; z < s.length; z++) S.push(s[z]); return false;
      });
      bar(0.4 + Math.min(1, nDone / Math.max(1, kN)) * 0.1, 'Collecting normal positions… ' + nDone + '/' + kN); if (nDone >= kN) stage = 3;
    } else if (stage === 3) { // eigen fouten, door de Trainer gelabeld
      slice(function () {
        if (mDone >= kM) return true;
        var s = C.Teacher.fromEntry(mine[mDone % mine.length], mDone < mine.length ? 0 : 8, rng); mDone++; if (s) for (var z = 0; z < s.length; z++) S.push(s[z]); return false;
      });
      bar(0.5 + Math.min(1, mDone / Math.max(1, kM)) * 0.05, 'Labelling own mistakes… ' + mDone + '/' + kM); if (mDone >= kM) stage = 4;
    } else if (stage === 4) { // leren
      if (!fitIt) fitIt = C.Teacher.fit(brain, S, 30, rng, 0.002);
      var t0 = performance.now(), r, pr = 0; do { r = fitIt.next(); if (!r.done) pr = r.value; } while (!r.done && performance.now() - t0 < 12);
      bar(0.55 + (r.done ? 1 : pr) * 0.2, 'The network is learning from ' + S.length + ' examples… ' + Math.round((r.done ? 1 : pr) * 100) + '%'); if (r.done) { stage = 5; ci = 0; }
    } else if (stage === 5) { // oud en nieuw vergelijken: hoeken en gewone matches
      var o2 = { turns: 12, n: n, chaos: 1 }, oi = ci % 3, pass = Math.floor(ci / 3);
      if (pass < 4) {
        var a1 = benchVs(oldB, opps[oi], 20, o2), a2 = benchVs(brain, opps[oi], 20, o2); sOld[oi] = sOld[oi] || { w: 0, d: 0, l: 0, n: 0 }; sNew[oi] = sNew[oi] || { w: 0, d: 0, l: 0, n: 0 };
        ['w', 'd', 'l', 'n'].forEach(function (k) { sOld[oi][k] += a1[k]; sNew[oi][k] += a2[k]; }); ci++; bar(0.75 + ci / 12 * 0.25, 'Comparing old and new brain… ' + ci + '/12');
      } else {
        var after = cgMeasure(brain, n, 2); cgShow(2, after, 'Na');
        var po = sOld.map(pct), pn = sNew.map(pct), ao = (po[0] + po[1] + po[2]) / 3, an = (pn[0] + pn[1] + pn[2]) / 3;
        var line = oname.map(function (nm, k) { return nm + ' ' + po[k] + '% → ' + pn[k] + '%'; }).join(' · ');
        var info = ' The Trainer found a goal in ' + Math.round(found / list.length * 100) + '% of the situations (that is the ceiling). Angles ' + (before.total * 100).toFixed(1) + '% → ' + (after.total * 100).toFixed(1) + '%. Matches (average) ' + ao.toFixed(0) + '% → ' + an.toFixed(0) + '%: ' + line + '.';
        if (after.total >= before.total + 0.002 && an >= ao - 4) { tm.brain = brain; resetTrain(); rebuildSelects(); $('trTeam').value = tm.id; showTeamBrain(); res.textContent = 'Accepted.' + info; persist('Angles training done: new brain saved.'); end('Angles training done: new brain saved.'); }
        else { cgShow(2, after, 'After (rejected, not used)'); res.textContent = 'Rejected, the old brain stays (' + (after.total < before.total + 0.002 ? 'does not score more often from the angles' : 'match score drops too much') + ').' + info + ' Try again.'; end('Angles training: new brain was not better, old brain stays.'); }
        return;
      }
    }
    setTimeout(step, 0);
  }
  function step() { st.beat = Date.now(); try { stepInner(); } catch (e) { end('Training failed: ' + (e && e.message ? e.message : e)); } }
  st.end = end; step();
};

var dfTask = null;
$('dfGo').onclick = function () {
  if (dfTask) { if (dfTask.stop || Date.now() - dfTask.beat > 8000) { dfTask.end('Training aborted.'); return; } dfTask.stop = true; return; }
  var tm = curTeam(); if (!tm || !tm.brain) { msg('Choose a team with a brain (first "Learn basics").'); return; }
  if (school || mlTask || cgTask) { msg('Wait until the other training has finished.'); return; }
  running = false; $('trGo').textContent = ev ? 'Resume training' : 'Start training';
  var n = +$('size').value, btn = $('dfGo'), st = { stop: false }, rng = Math.random, cs = champs(), opps = [C.SimpleBot, cs[0], cs[1]], oname = ['bot', 'Aarhus', 'Berlin'], att = cs[0];
  var total = 2000, oldB = tm.brain, brain = oldB.clone(), res = $('dfRes'), stage = 0, S = [], li = 0, found = 0, ai = 0, aN = Math.round(total * 1.7), fitIt = null, before = 0, sOld = [], sNew = [], ci = 0;
  dfTask = st; btn.textContent = 'Stop'; res.textContent = '';
  function slice(f) { var t0 = performance.now(); while (performance.now() - t0 < 12 && !f()) {} }
  function bar(p, t) { $('trBar').style.width = (p * 100).toFixed(0) + '%'; msg(t); }
  function end(t) { dfTask = null; btn.textContent = 'Train defending'; $('trBar').style.width = '0'; msg(t); }
  function stepInner() {
    if (st.stop) { end('Stopped; the brain has not changed.'); return; }
    if (stage === 0) { before = C.Defend.goalRate(oldB, n, att, 1500); stage = 1; }
    else if (stage === 1) {
      slice(function () { var l = C.Defend.label(n, Math.floor(rng() * C.Defend.N), rng, 6); li++; if (!l.skip) found++; for (var z = 0; z < l.s.length; z++) S.push(l.s[z]); return li >= total; });
      bar(li / total * 0.3, 'The Trainer is looking for the best block… ' + li + '/' + total); if (li >= total) stage = 2;
    } else if (stage === 2) { // gewone aanvalsstanden: oud gedrag behouden
      slice(function () { var s = C.Teacher.selfAtk(oldB, n, rng); ai++; if (s) for (var z = 0; z < s.length; z++) S.push(s[z]); return ai >= aN; });
      bar(0.3 + ai / aN * 0.15, 'Collecting normal positions… ' + ai + '/' + aN); if (ai >= aN) stage = 3;
    } else if (stage === 3) {
      if (!fitIt) fitIt = C.Teacher.fit(brain, S, 60, rng, 0.006);
      var t0 = performance.now(), r, pr = 0; do { r = fitIt.next(); if (!r.done) pr = r.value; } while (!r.done && performance.now() - t0 < 12);
      bar(0.45 + (r.done ? 1 : pr) * 0.3, 'The network is learning from ' + S.length + ' examples… ' + Math.round((r.done ? 1 : pr) * 100) + '%'); if (r.done) { stage = 4; ci = 0; }
    } else if (stage === 4) {
      var o2 = { turns: 12, n: n, chaos: 1 }, oi = ci % 3, pass = Math.floor(ci / 3);
      if (pass < 4) {
        var a1 = benchVs(oldB, opps[oi], 20, o2), a2 = benchVs(brain, opps[oi], 20, o2); sOld[oi] = sOld[oi] || { w: 0, d: 0, l: 0, n: 0 }; sNew[oi] = sNew[oi] || { w: 0, d: 0, l: 0, n: 0 };
        ['w', 'd', 'l', 'n'].forEach(function (k) { sOld[oi][k] += a1[k]; sNew[oi][k] += a2[k]; }); ci++; bar(0.75 + ci / 12 * 0.25, 'Comparing old and new brain… ' + ci + '/12');
      } else {
        var after = C.Defend.goalRate(brain, n, att, 1500), po = sOld.map(pct), pn = sNew.map(pct), ao = (po[0] + po[1] + po[2]) / 3, an = (pn[0] + pn[1] + pn[2]) / 3;
        var info = ' Goals conceded after the block: ' + (before * 100).toFixed(1) + '% → ' + (after * 100).toFixed(1) + '%. Matches (average) ' + ao.toFixed(0) + '% → ' + an.toFixed(0) + '%.';
        if (after <= before - 0.004 && an >= ao - 4) { tm.brain = brain; resetTrain(); rebuildSelects(); $('trTeam').value = tm.id; showTeamBrain(); res.textContent = 'Accepted.' + info; persist('Defending training done: new brain saved.'); end('Defending training done: new brain saved.'); }
        else { res.textContent = 'Rejected, the old brain stays (' + (after > before - 0.004 ? 'no fewer goals conceded' : 'match score drops too much') + ').' + info; end('Defending training: new brain was not better, old brain stays.'); }
        return;
      }
    }
    setTimeout(step, 0);
  }
  function step() { st.beat = Date.now(); try { stepInner(); } catch (e) { end('Training failed: ' + (e && e.message ? e.message : e)); } }
  st.end = end; step();
};
(function () { var s = $('scKind'); addOpt(s, 'rand', 'Random exercise'); Object.keys(SCN).forEach(function (k) { addOpt(s, k, SCN[k]); }); })();
$('scGo').onclick = function () { newScenario(); try { $('cv').scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} };
$('trMode').onchange = function () { if (ev) { ev.mode = this.value; msg('Training type changed; applies from the next generation.'); } };
$('trOpp').onchange = function () { if (ev) { ev.opps = oppList(curTeam()); msg('Sparring partner changed; applies from the next generation.'); } };
['tcRim', 'tcMid'].forEach(function (id) { $(id).addEventListener('input', function () { var x = curTeam(); if (!x) return; x.col = [$('tcRim').value, $('tcMid').value]; saveTeams(); if (G.types) { setCols(); hud(); } }); });
tmRandCol();
$('trTeam').onchange = function () { resetTrain(); showTeamBrain(); };
$('size').addEventListener('change', mlInfo);
$('tmNew').onclick = function () {
  var nm = ($('tmName').value || '').trim().slice(0, 20) || ('Team ' + (teams.length + 1)), src = $('tmFrom').value, br = null;
  if (src === 'champ') br = champs()[0].clone(); else if (src === 'champ2') br = champs()[1].clone(); else if (src === 'champ3') br = champs()[2].clone();
  else if (src.indexOf('team:') === 0) { var o = teamById(src.slice(5)); br = o && o.brain ? o.brain.clone() : null; }
  var x = { id: 't' + Date.now().toString(36) + Math.floor(Math.random() * 999), name: nm, gen: 0, brain: br, col: [$('tmRim').value, $('tmMid').value], mode: $('tmMode').value === 'old' ? 'old' : 'win' };
  teams.push(x); tmRandCol(); $('tmName').value = ''; rebuildSelects(); $('trTeam').value = x.id; resetTrain(); showTeamBrain();
  persist('Team "' + nm + '" created' + (br ? ' with a copy of the chosen brain; train it further now.' : ' (empty).'));
};

/* ---------- namen: hernoemen en stadsnamen met dezelfde beginletter ---------- */
var CITIES = { A: ['Athens', 'Antwerp', 'Atlanta', 'Ankara', 'Accra'], B: ['Boston', 'Barcelona', 'Brussels', 'Bangkok', 'Budapest', 'Bogota', 'Beijing'], C: ['Cairo', 'Caracas', 'Casablanca', 'Calgary', 'Canberra', 'Copenhagen', 'Cape Town', 'Cologne'], D: ['Dubai', 'Dublin', 'Delhi', 'Dallas', 'Denver'], E: ['Edinburgh', 'Essen'], F: ['Florence', 'Frankfurt'], G: ['Glasgow', 'Geneva', 'Guangzhou'], H: ['Hamburg', 'Havana', 'Helsinki', 'Houston', 'Hong Kong'], I: ['Istanbul', 'Islamabad'], J: ['Jakarta', 'Johannesburg', 'Jerusalem'], K: ['Kyoto', 'Kyiv'], L: ['London', 'Lisbon', 'Lima', 'Los Angeles', 'Lagos'], M: ['Madrid', 'Milan', 'Mumbai', 'Munich', 'Miami'], N: ['Naples', 'New York', 'Nairobi', 'Nagoya'], O: ['Oslo', 'Osaka', 'Odessa'], P: ['Paris', 'Prague', 'Perth', 'Porto'], Q: ['Quito'], R: ['Rome', 'Rio', 'Riga', 'Rotterdam'], S: ['Stockholm', 'Sydney', 'Seoul', 'Shanghai', 'Santiago'], T: ['Tokyo', 'Toronto', 'Tehran', 'Tunis'], U: ['Utrecht'], V: ['Valencia', 'Vancouver', 'Vilnius', 'Vienna'], W: ['Warsaw', 'Washington'], Y: ['Yokohama'], Z: ['Zürich', 'Zagreb'] };
function firstLetter(nm) { var c = String(nm || '').trim().charAt(0).normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase(); return c; }
function renameTeam(x, nm) { nm = String(nm || '').trim().slice(0, 20); if (!nm) return false; x.name = nm; var keep = x.id; rebuildSelects(); $('trTeam').value = keep; showTeamBrain(); if (G.types) { setCols(); hud(); } return true; }
$('tcRename').onclick = function () { var x = curTeam(); if (!x) return; if (renameTeam(x, $('tcName').value)) persist('Team renamed to "' + x.name + '".'); else msg('Enter a name.'); };
$('tmCities').onclick = function () {
  if (!teams.length) { msg('You have no own teams yet.'); return; }
  var used = {}, out = [], keep = $('trTeam').value;
  ['Aarhus', 'Berlin', 'Chicago', 'Singapore'].forEach(function (n) { used[n] = 1; });
  teams.forEach(function (x) { var L = firstLetter(x.name); if (L && CITIES[L] && CITIES[L].indexOf(x.name) >= 0) used[x.name] = 1; });
  teams.forEach(function (x) {
    var L = firstLetter(x.name), list = CITIES[L]; if (!list) { out.push(x.name + ' (no city with ' + (L || '?') + ')'); return; }
    if (list.indexOf(x.name) >= 0) { out.push(x.name + ' (stays)'); return; }
    var pick = null, i; for (i = 0; i < list.length; i++) if (!used[list[i]]) { pick = list[i]; break; }
    if (!pick) { out.push(x.name + ' (no free city with ' + L + ')'); return; }
    used[pick] = 1; out.push(x.name + ' → ' + pick); x.name = pick;
  });
  rebuildSelects(); $('trTeam').value = keep; showTeamBrain(); if (G.types) { setCols(); hud(); }
  persist('Renamed: ' + out.join(' · '));
};

/* ---------- Trainingswizard: kies team, krijg een aanbeveling, of laat alles automatisch doen ---------- */

/* ---------- Elo: sterkte van een team t.o.v. vaste referentieteams ---------- */
var eloBusy = false, eloRef = {}, ELO_TURNS = 15, ELO_G = 80;
function eloExp(a, b) { return 1 / (1 + Math.pow(10, (b - a) / 400)); }
function eloTick() { return new Promise(function (r) { setTimeout(r, 0); }); }
async function eloPlay(A, B, g, n) {
  var pts = 0;
  for (var k = 0; k < g; k++) {
    var s = k % 2, r = s ? C.playMatch(B, A, { turns: ELO_TURNS, chaos: 1, n: n, firstTeam: 0 }) : C.playMatch(A, B, { turns: ELO_TURNS, chaos: 1, n: n, firstTeam: 0 }), d = r.score[s] - r.score[1 - s];
    pts += d > 0 ? 1 : d === 0 ? 0.5 : 0;
    if (k % 6 === 5) await eloTick();
  }
  return pts;
}
async function eloRefs(n) {
  if (eloRef[n]) return eloRef[n];
  var cs = CH[n] || CH[3], P = [C.SimpleBot, cs[0], cs[1], cs[2]], R = [1500, 1500, 1500, 1500], res = [], i, j, it;
  for (i = 0; i < 4; i++) for (j = i + 1; j < 4; j++) res.push([i, j, await eloPlay(P[i], P[j], 80, n) / 80]);
  for (it = 0; it < 400; it++) {
    var d = [0, 0, 0, 0];
    res.forEach(function (x) { var p = Math.min(0.97, Math.max(0.03, x[2])), e = eloExp(R[x[0]], R[x[1]]); d[x[0]] += p - e; d[x[1]] -= p - e; });
    var mean = 0; for (i = 0; i < 4; i++) { R[i] += 40 * d[i] / 3; mean += R[i]; } mean /= 4; for (i = 0; i < 4; i++) R[i] += 1500 - mean;
  }
  eloRef[n] = { P: P, R: R }; return eloRef[n];
}
async function eloMeasure(brain, n, G) {
  G = G || ELO_G; var ref = await eloRefs(n), sc = [], i;
  for (i = 0; i < 4; i++) sc.push(Math.min(0.97, Math.max(0.03, await eloPlay(brain, ref.P[i], G, n) / G)));
  var lo = 0, hi = 3000, mid;
  for (var it = 0; it < 40; it++) { mid = (lo + hi) / 2; var e = 0; for (i = 0; i < 4; i++) e += eloExp(mid, ref.R[i]); var a = 0; sc.forEach(function (x) { a += x; }); if (e < a) lo = mid; else hi = mid; }
  var info = 0; for (i = 0; i < 4; i++) { var p = eloExp(mid, ref.R[i]); info += G * p * (1 - p) * 0.75; }
  info *= Math.pow(Math.LN10 / 400, 2);
  return { v: Math.round(mid), se: Math.round(1 / Math.sqrt(info)) };
}
function eloLoad() { try { return JSON.parse(localStorage.getItem('bv_elo') || '{}') || {}; } catch (e) { return {}; } }
function eloSave(o) { try { lsPrio('bv_elo', JSON.stringify(o)); } catch (e) {} }
function eloHist(tm, n) { var o = eloLoad(); return (o[tm.id + ':' + n] || []); }
function eloAdd(tm, n, r) { var o = eloLoad(), k = tm.id + ':' + n, h = o[k] || []; h.push({ v: r.v, se: r.se, g: tm.gen }); if (h.length > 60) h = h.slice(-60); o[k] = h; eloSave(o); }
function eloDraw(tm, n) {
  var c = $('wzEloC'), x = c.getContext('2d'), W = c.width, H = c.height, h = tm ? eloHist(tm, n) : [];
  x.clearRect(0, 0, W, H); x.strokeStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.moveTo(0, H - .5); x.lineTo(W, H - .5); x.stroke();
  if (h.length < 2) return;
  var mn = Math.min.apply(null, h.map(function (e) { return e.v; })), mx = Math.max.apply(null, h.map(function (e) { return e.v; })); if (mx - mn < 40) { var m = (mx + mn) / 2; mn = m - 20; mx = m + 20; }
  x.strokeStyle = '#f2c94c'; x.lineWidth = 2; x.beginPath();
  h.forEach(function (e, i) { var px = 4 + i * (W - 8) / (h.length - 1), py = H - 5 - (e.v - mn) / (mx - mn) * (H - 10); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke();
  x.fillStyle = '#f2c94c'; h.forEach(function (e, i) { var px = 4 + i * (W - 8) / (h.length - 1), py = H - 5 - (e.v - mn) / (mx - mn) * (H - 10); x.beginPath(); x.arc(px, py, 2.5, 0, 7); x.fill(); });
}
function eloShow() {
  var tm = curTeam(), n = +$('size').value, el = $('wzElo');
  if (!tm) { el.textContent = 'Elo –'; eloDraw(null, n); return; }
  var h = eloHist(tm, n), l = h[h.length - 1];
  el.innerHTML = l ? 'Elo ' + l.v + ' <span style="font-size:11px;font-weight:400;color:var(--mut)">±' + l.se + '</span>' : 'Elo –';
  eloDraw(tm, n);
}
async function wzElo(tm) {
  if (!tm.brain) return null;
  var n = +$('size').value, r = await eloMeasure(tm.brain, n);
  eloAdd(tm, n, r); tm._elo = { b: tm.brain, n: n, r: r }; eloShow(); return r;
}
$('wzMeas').onclick = async function () {
  if (eloBusy || wzBusy) return; var tm = curTeam(); if (!tm || !tm.brain) { msg('This team has no brain yet.'); return; }
  eloBusy = true; this.disabled = true; this.textContent = 'Measuring…'; $('wzElo').textContent = 'Elo …';
  try { var r = await wzElo(tm); wzLog('Elo measured: ' + r.v + ' (±' + r.se + ')'); } catch (e) { wzLog('✗ Elo measurement failed: ' + e.message); }
  eloBusy = false; this.disabled = false; this.textContent = 'Measure Elo'; eloShow();
};

$('wzRankGo').onclick = async function () {
  if (eloBusy || wzBusy) return; var btn = this, n = +$('size').value, box = $('wzRank');
  eloBusy = true; btn.disabled = true; $('wzMeas').disabled = true; btn.textContent = 'Measuring…'; box.textContent = 'Measuring…';
  try {
    var ref = await eloRefs(n), rows = [], names = ['Singapore (built-in, bot)', 'Aarhus (built-in)', 'Berlin (built-in)', 'Chicago (built-in, trainer)'], types = ['C', 'NN', 'NN', 'NN'];
    for (var i = 0; i < 4; i++) rows.push({ name: names[i], type: types[i], v: Math.round(ref.R[i]), se: null, gen: '' });
    var cur = $('trTeam').value, ts = teams.filter(function (x) { return x.brain; });
    for (var k = 0; k < ts.length; k++) { box.textContent = 'Meten: ' + ts[k].name + ' (' + (k + 1) + '/' + ts.length + ')…'; var r = await eloMeasure(ts[k].brain, n); eloAdd(ts[k], n, r); rows.push({ name: ts[k].name, type: 'NN', v: r.v, se: r.se, gen: ts[k].gen, mine: true, sel: ts[k].id === cur }); }
    rows.sort(function (a, b) { return b.v - a.v; });
    var h = '<table style="width:100%;border-collapse:collapse"><tr style="color:var(--mut);font-size:11px;text-align:left"><th>#</th><th>Team</th><th>Type</th><th style="text-align:right">Elo</th><th style="text-align:right">Gen</th></tr>';
    rows.forEach(function (x, i) { h += '<tr style="border-top:1px solid var(--line);' + (x.sel ? 'background:rgba(242,201,76,.12);' : '') + '"><td>' + (i + 1) + '</td><td>' + x.name + (x.mine ? '' : '') + '</td><td>' + x.type + '</td><td style="text-align:right"><b>' + x.v + '</b>' + (x.se ? ' <span style="font-size:10px;color:var(--mut)">±' + x.se + '</span>' : '') + '</td><td style="text-align:right">' + x.gen + '</td></tr>'; });
    box.innerHTML = h + '</table>';
  } catch (e) { box.textContent = 'Measurement failed: ' + e.message; }
  eloBusy = false; btn.disabled = false; btn.textContent = 'Update ranking'; wzBtns(); eloShow();
};
var wzInit = false, wzBusy = false, wzStop = false;
var WZ = {
  school: { t: 'Learn basics', d: 'The Trainer computes the best flick and teaches it to the network (about 10 seconds). For an empty or weak brain.' },
  hoeken: { t: 'Finish better', d: 'Practises scoring from 1500 positions on the pitch (about 1 minute). The brain is only replaced if it scores more often.' },
  fouten: { t: 'Fix mistakes', d: 'Learns from ball losses, missed chances and goals conceded in your own games. First play a few games with this team.' },
  verdedigen: { t: 'Defend better', d: 'Practises blocks from 2000 attacking positions (about 1 minute). Measurement: how often the opponent scores afterwards. Only kept if it gets lower.' },
  wereld: { t: 'World League learning', d: 'Learns only from the World League lessons learned: mistakes and good goals from the play-ins and play-offs of all teams (400 random lessons).' },
  evo: { t: 'Get stronger', d: 'Evolution: 10 generations (about 2 minutes). The internal league only keeps real improvements.' }
};
function wzTeam() { return curTeam(); }
function wzLeer(tm) { var n = +$('size').value, c = 0; (tm.ml || []).forEach(function (e) { if (e.n === n) c++; }); if ($('mlWorld') && $('mlWorld').checked) c += Math.min(400, lesCount(n)); return c; }
function wzCorner(tm) {
  var n = +$('size').value; if (!tm.brain) return null;
  if (!tm._cg || tm._cg.b !== tm.brain || tm._cg.n !== n) tm._cg = { b: tm.brain, n: n, v: C.Corners.measure(tm.brain, n, C.Corners.ALL, Math.random, 1, 8).total };
  return tm._cg.v;
}
function wzNext(tm) {
  if (!tm.brain) return 'school';
  var order = ['hoeken', 'verdedigen', 'fouten', 'wereld', 'evo'], i = order.indexOf(tm.wzLast), k;
  for (k = 1; k <= order.length; k++) { var s = order[(i + k + order.length) % order.length]; if (s === 'fouten' && wzLeer(tm) < 30) continue; if (s === 'wereld' && lesCount(+$('size').value) < 30) continue; return s; }
  return 'evo';
}
function wzSync() {
  if (!wzInit) return;
  var sel = $('wzTeam'), cur = $('trTeam').value; sel.innerHTML = '';
  var mk = function (label) { var g = document.createElement('optgroup'); g.label = label; sel.appendChild(g); return g; };
  var addTo = function (g, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; g.appendChild(o); };
  var own = Array.prototype.slice.call($('trTeam').options).sort(function (a, b) { return a.textContent.localeCompare(b.textContent); });
  if (own.length) { var g1 = mk('★ Your teams (trainable)'); own.forEach(function (o) { addTo(g1, o.value, '★ ' + o.textContent); }); }
  if (wc && wc.world) {
    var g2 = mk('● Built-in (fixed): choose to make a trainable copy');
    addTo(g2, 'adopt:champ', '● Aarhus (fixed) → new team "Amsterdam"'); addTo(g2, 'adopt:champ2', '● Berlin (fixed) → copy "Berlin 2"'); addTo(g2, 'adopt:champ3', '● Chicago (fixed) → copy "Chicago 2"');
    var g3 = mk('City teams: become your own team as soon as you choose');
    wc.world.fillers.slice().sort(function (a, b) { return a.reg - b.reg || a.name.localeCompare(b.name); }).forEach(function (f) { addTo(g3, 'adopt:f:' + f.name, f.name + ' (' + WC_REG[f.reg].n + ')'); });
  }
  sel.value = cur;
  var from = $('wzFrom'), fv = from.value; from.innerHTML = $('tmFrom').innerHTML; if (fv) from.value = fv;
  var tm = wzTeam(), st = $('wzStatus'), rec = $('wzRec'), cards = $('wzCards');
  if (!tm) { st.textContent = 'You have no own team yet. Create one above.'; rec.style.display = 'none'; cards.innerHTML = ''; return; }
  rec.style.display = '';
  var cg = wzCorner(tm), n = +$('size').value;
  st.innerHTML = '<b>' + tm.name + '</b> · ' + tm.gen + ' generations · ' + (tm.brain ? 'scores from the angles in ' + (cg * 100).toFixed(0) + '% of cases' : 'no brain yet') + ' · ' + wzLeer(tm) + ' lessons (' + n + ' vs ' + n + ')';
  var nx = wzNext(tm);
  rec.innerHTML = '<div style="font-size:12px;color:var(--mut)">Recommended as next step</div><b>' + WZ[nx].t + '</b><div style="font-size:12px;color:var(--mut);margin:2px 0 8px">' + WZ[nx].d + '</div><button class="btn pri" data-wz="' + nx + '">Start: ' + WZ[nx].t + '</button>';
  cards.innerHTML = ['school', 'hoeken', 'verdedigen', 'fouten', 'wereld', 'evo'].map(function (k) { return '<button class="btn" data-wz="' + k + '" style="text-align:left;display:block;width:100%"><b>' + WZ[k].t + '</b><br><span style="font-size:11px;font-weight:400;color:var(--mut)">' + WZ[k].d + '</span></button>'; }).join('');
  wzBtns(); eloShow();
}
function wzBtns() { Array.prototype.forEach.call(document.querySelectorAll('#wizP [data-wz], #wzAuto, #wzNew, #wzTeam'), function (b) { b.disabled = wzBusy; }); $('wzStop').disabled = !wzBusy; $('wzMeas').disabled = wzBusy || eloBusy; }
function wzLog(txt) { var d = document.createElement('div'); d.textContent = txt; $('wzLog').insertBefore(d, $('wzLog').firstChild); }
function wzIdle(cond) { return new Promise(function (res) { (function poll() { if (cond()) res(); else setTimeout(poll, 300); })(); }); }
function wzWait(cond) { return new Promise(function (res) { (function poll() { if (wzStop || cond()) res(); else setTimeout(poll, 300); })(); }); }
function wzHalt() { if (school) $('trSchool').click(); if (mlTask) $('mlGo').click(); if (cgTask) $('cgGo').click(); if (dfTask) $('dfGo').click(); if (running) $('trGo').click(); }
function wzShort(s, k) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > k ? s.slice(0, k - 1) + '…' : s; }

var wzCtx = { i: 0, n: 1, auto: false };
function wzFmt(s) { s = Math.round(s); return s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60) + ' s' : s + ' s'; }
function wzTick(key, tm, g0, t0) {
  var p = key === 'evo' ? Math.min(1, ((tm.gen - g0) + (running ? (prog || 0) : 0)) / 10) : (parseFloat($('trBar').style.width) || 0) / 100, el = (Date.now() - t0) / 1000;
  p = Math.max(0, Math.min(1, p)); $('wzBar').style.width = (p * 100).toFixed(0) + '%';
  $('wzProg').textContent = (wzCtx.tag ? wzCtx.tag + ' · ' : '') + (wzCtx.n > 1 ? 'Step ' + wzCtx.i + '/' + wzCtx.n + ': ' : '') + WZ[key].t + ' · ' + Math.round(p * 100) + '%' + (p > 0.04 && p < 1 ? ' · about ' + wzFmt(el * (1 - p) / p) : '') + (wzCtx.auto ? ' · automatic, until Stop' : '');
}
async function wzStep(key, tm) {
  var out = '', eb = null, n0 = +$('size').value;
  if (tm.brain) { eb = (tm._elo && tm._elo.b === tm.brain && tm._elo.n === n0) ? tm._elo.r : await wzElo(tm); }
  var g0 = tm.gen, t0 = Date.now(), tick = setInterval(function () { wzTick(key, tm, g0, t0); }, 250); wzTick(key, tm, g0, t0);
  if (key === 'school') { $('trSchool').click(); await wzWait(function () { return !school; }); out = $('brMsg').textContent; }
  else if (key === 'hoeken') { $('cgRes').textContent = ''; $('cgGo').click(); await wzWait(function () { return !cgTask; }); var r = $('cgRes').textContent, m = /Angles [\d.]+% → [\d.]+%/.exec(r); out = (r.indexOf('Accepted') === 0 ? 'kept. ' : r.indexOf('Rejected') === 0 ? 'rejected, old brain stays. ' : '') + (m ? m[0] : wzShort($('brMsg').textContent, 90)); }
  else if (key === 'verdedigen') { $('dfRes').textContent = ''; $('dfGo').click(); await wzWait(function () { return !dfTask; }); var r3 = $('dfRes').textContent, m3 = /Goals conceded after the block: [\d.]+% → [\d.]+%/.exec(r3); out = (r3.indexOf('Accepted') === 0 ? 'kept. ' : r3.indexOf('Rejected') === 0 ? 'rejected, old brain stays. ' : '') + (m3 ? m3[0] : wzShort($('brMsg').textContent, 90)); }
  else if (key === 'wereld') { if (lesCount(n0) < 30) { out = 'Too few lessons in the World League (play a season first).'; } else { mlWorldOnly = true; $('mlRes').textContent = ''; $('mlGo').click(); await wzWait(function () { return !mlTask; }); mlWorldOnly = false; var r3 = $('mlRes').textContent; out = r3 ? wzShort(r3, 130) : wzShort($('brMsg').textContent, 100); } }
  else if (key === 'fouten') { $('mlRes').textContent = ''; $('mlGo').click(); await wzWait(function () { return !mlTask; }); var r2 = $('mlRes').textContent; out = r2 ? wzShort(r2, 130) : wzShort($('brMsg').textContent, 100); }
  else if (key === 'evo') {
    var g0 = tm.gen, target = g0 + 10;
    if (running) $('trGo').click(); $('trGo').click();
    await wzWait(function () { return tm.gen >= target || !running; });
    if (running) $('trGo').click();
    out = 'generation ' + g0 + ' → ' + tm.gen + (tm.mode === 'win' ? ' (new approach)' : '');
  }
  clearInterval(tick); $('wzBar').style.width = '0'; $('wzProg').textContent = '';
  tm.wzLast = key; tm._cg = null;
  if (!wzStop && tm.brain) { var ea = await wzElo(tm); out += ' · Elo ' + (eb ? eb.v + ' → ' : '') + ea.v; }
  return out;
}
async function wzRun(keys, tm) {
  if (wzBusy) return; wzBusy = true; wzStop = false; wzBtns();
  try {
    for (var i = 0; i < keys.length && !wzStop; i++) { wzCtx = { i: i + 1, n: keys.length, auto: false }; var o = await wzStep(keys[i], tm); wzLog((wzStop ? '○ ' : '✓ ') + WZ[keys[i]].t + ': ' + o); }
  } catch (e) { wzLog('✗ Error: ' + (e && e.message ? e.message : e)); }
  wzHalt(); await wzIdle(function () { return !school && !mlTask && !cgTask && !dfTask && !running; });
  wzBusy = false; wzStop = false; wzBtns(); wzSync();
}
$('wzStop').onclick = function () { wzStop = true; wzHalt(); wzLog('○ Stopped.'); };
$('wizP').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-wz]') : null; if (!b || wzBusy) return; var tm = wzTeam(); if (!tm) return; wzRun([b.getAttribute('data-wz')], tm); });
$('wzAuto').onclick = async function () {
  if (wzBusy) return; var tm = wzTeam(); if (!tm) { msg('Create a team first.'); return; }
  wzBusy = true; wzStop = false; wzBtns(); var round = 0;
  try {
    while (!wzStop) {
      round++; wzLog('Round ' + round + ' starts.');
      var keys = []; if (!tm.brain) keys.push('school'); keys.push('hoeken'); keys.push('verdedigen'); if (wzLeer(tm) >= 30) keys.push('fouten'); if (lesCount(+$('size').value) >= 30) keys.push('wereld'); keys.push('evo');
      for (var i = 0; i < keys.length && !wzStop; i++) { wzCtx = { i: i + 1, n: keys.length, auto: true }; var o = await wzStep(keys[i], tm); wzLog((wzStop ? '○ ' : '✓ ') + WZ[keys[i]].t + ': ' + o); }
    }
  } catch (e) { wzLog('✗ Error: ' + (e && e.message ? e.message : e)); }
  wzHalt(); await wzIdle(function () { return !school && !mlTask && !cgTask && !dfTask && !running; }); wzBusy = false; wzStop = false; wzBtns(); wzSync();
};
$('wzTeam').onchange = function () { if (wzBusy) { wzSync(); return; } if (this.value.indexOf('adopt:') === 0) { var k = this.value.slice(6); wcAdopt(k); wzSync(); return; } $('trTeam').value = this.value; $('trTeam').dispatchEvent(new Event('change')); wzSync(); };
$('wzNew').onclick = function () { if (wzBusy) return; $('tmName').value = $('wzName').value; $('tmFrom').value = $('wzFrom').value; $('tmNew').click(); $('wzName').value = ''; wzSync(); };
wzInit = true; wzSync();
var delArm = 0;
$('tmDel').onclick = function () {
  var x = curTeam(); if (!x) return;
  if (Date.now() - delArm > 3000) { delArm = Date.now(); msg('Click again within 3 seconds to delete "' + x.name + '".'); return; }
  delArm = 0; teams = teams.filter(function (q) { return q !== x; }); resetTrain(); rebuildSelects(); persist('Team deleted.');
};
/* Interne competitie: de versies van het netwerk spelen onderling en tegen vaste referenties; de beste wordt het brein van het team. */
function internalLeague(tm) {
  var n = ev.n, cs = champs(), refs = [{ name: 'bot', br: C.SimpleBot }, { name: 'Aarhus (built-in)', br: cs[0] }, { name: 'Berlin (built-in)', br: cs[1] }, { name: 'Chicago (built-in)', br: cs[2] }];
  var cands = [{ name: 'saved', br: tm.brain }];
  (ev.top || [ev.best]).forEach(function (b, i) { cands.push({ name: i === 0 ? 'best gen ' + ev.gen : 'elite ' + (i + 1), br: b }); });
  ev.hof.slice(-2).forEach(function (b, i) { cands.push({ name: 'earlier ' + (i + 1), br: b }); });
  cands.forEach(function (x) { x.pts = 0; x.pl = 0; });
  var o = { turns: 12, chaos: 1, n: n }, ia, ib, r, k = 0;
  function game(H, A) { var res = C.playMatch(H.br, A.br, { turns: o.turns, chaos: 1, n: n, firstTeam: (k++) % 2 }), a = res.score[0], b = res.score[1]; if (H.pts != null) { H.pl++; H.pts += a > b ? 3 : a === b ? 1 : 0; } if (A.pts != null) { A.pl++; A.pts += b > a ? 3 : a === b ? 1 : 0; } }
  for (r = 0; r < 3; r++) for (ia = 0; ia < cands.length; ia++) {
    for (ib = 0; ib < cands.length; ib++) if (ia !== ib) game(cands[ia], cands[ib]);
    refs.forEach(function (R) { game(cands[ia], R); game(R, cands[ia]); });
  }
  var sorted = cands.slice().sort(function (a, b) { return b.pts - a.pts; }), win = sorted[0], saved = cands[0];
  $('trLeague').textContent = 'Internal league gen ' + ev.gen + ': ' + sorted.slice(0, 5).map(function (x) { return x.name + ' ' + x.pts; }).join(' · ');
  if (win !== saved && win.pts >= saved.pts + 8) { tm.brain = win.br.clone(); return 'League: ' + win.name + ' (' + win.pts + ' pts) beats saved (' + saved.pts + ') → new brain. '; }
  ev.reseed(tm.brain); return 'League: saved brain stays (' + saved.pts + ' pts, best other ' + (win === saved ? sorted[1].pts : win.pts) + '). ';
}
function wtsInfo(tm) {
  var el = $('trWts'); if (!el) return;
  if (!tm) { el.textContent = ''; return; }
  if (tm.mode !== 'win') { el.textContent = 'Approach: old (fixed sub-goals: territory gain, ball contact, shooting, blocking, no fouls).'; return; }
  var a = Math.max(0, 1 - tm.gen / 80), txt = 'Approach: new. Wins and goal difference always count in full; the sub-goals still count for ' + Math.round(a * 100) + '% and stop counting from generation 80.';
  if (ev && trainId === tm.id && ev.win && ev.rho > 0) txt += ' Learned from your own games (' + Math.round(ev.rho * 100) + '% certain): ' + C.WNAMES.map(function (nm, j) { return nm + ' ' + (ev.wts[j] >= 0 ? '+' : '') + ev.wts[j].toFixed(1) + (ev.wts[j] === 0 ? ' (does not help)' : ''); }).join(' · ') + '.';
  el.textContent = txt;
}
function onGen() {
  var tm = teamById(trainId); if (!tm) return;
  tm.gen++;
  var cand = ev.best, note = '';
  if (!tm.brain) { tm.brain = cand.clone(); note = 'First brain saved.'; }
  else if (ev.gen % 5 === 0) note = internalLeague(tm);
  var h = ev.hist[ev.hist.length - 1], keep = $('trTeam').value;
  rebuildSelects(); $('trTeam').value = keep; showTeamBrain();
  $('kGen').textContent = ev.gen + ' (team total ' + tm.gen + ')'; $('kBest').textContent = h.best.toFixed(2); $('kAvg').textContent = h.avg.toFixed(2);
  if (ev.gen % 5 === 0 || ev.gen === 1) { var r = C.benchmark(tm.brain, 24, { turns: 12, n: ev.n }); $('kBot').textContent = r.w + '-' + r.d + '-' + r.l; benchRow(tm, 'gen ' + tm.gen); }
  wtsInfo(tm);
  persist(note + 'Saved (' + tm.name + ', generation ' + tm.gen + ').');
  drawChart();
}
function trainSlice() {
  if (!running || !ev) return;
  var t0 = performance.now();
  while (performance.now() - t0 < 8) {
    if (!gen) { var tmg = teamById(trainId); ev.a = Math.max(0, 1 - (tmg ? tmg.gen : 0) / 80); gen = ev.runGeneration(); }
    var r = gen.next();
    if (r.done) { gen = null; prog = 0; onGen(); break; }
    prog = r.value;
  }
  $('trBar').style.width = (prog * 100).toFixed(0) + '%';
}
var ch = $('ch'), cx2 = ch.getContext('2d');
function drawChart() {
  var w = ch.width, h = ch.height; cx2.clearRect(0, 0, w, h);
  if (!ev || ev.hist.length < 2) { cx2.fillStyle = '#6f8397'; cx2.font = '12px system-ui'; cx2.fillText('Fitness per generation appears here', 10, 20); return; }
  var H2 = ev.hist, mx = -1e9, mn = 1e9;
  H2.forEach(function (q) { mx = Math.max(mx, q.best); mn = Math.min(mn, q.avg); }); if (mx - mn < 1) mx = mn + 1;
  [['avg', '#8fa3b8'], ['best', '#f2c14e']].forEach(function (s) {
    cx2.strokeStyle = s[1]; cx2.lineWidth = 2; cx2.beginPath();
    H2.forEach(function (q, i) { var x = 6 + i / (H2.length - 1) * (w - 12), y = h - 8 - (q[s[0]] - mn) / (mx - mn) * (h - 16); i ? cx2.lineTo(x, y) : cx2.moveTo(x, y); });
    cx2.stroke();
  });
  cx2.fillStyle = '#f2c14e'; cx2.font = '11px system-ui'; cx2.fillText('best', w - 70, 14); cx2.fillStyle = '#8fa3b8'; cx2.fillText('average', w - 70, 28);
}
$('brCopy').onclick = function () {
  var tx = $('brainTx'); if (!tx.value) { msg('This team has no brain yet.'); return; }
  tx.select(); var ok = false; try { ok = !!(navigator.clipboard && navigator.clipboard.writeText(tx.value)); } catch (e) {}
  msg(ok ? 'Copied.' : 'Select the text and copy it yourself.');
};
$('brLoad').onclick = function () {
  try {
    var a = JSON.parse($('brainTx').value);
    if (!validW(a)) throw 0;
    var x = curTeam();
    if (!x) { x = { id: 't' + Date.now().toString(36), name: 'Geïmporteerd', gen: 0, brain: null }; teams.push(x); }
    x.brain = C.Brain.fromArray(a); rebuildSelects(); $('trTeam').value = x.id; resetTrain(); showTeamBrain(); persist('Brain loaded into "' + x.name + '".');
  } catch (e) { msg('Invalid brain (expected ' + C.NW + ' numbers).'); }
};
drawChart();

/* ---------- lus ---------- */
var last = performance.now();
function loop(ts) {
  var dt = Math.min(0.05, (ts - last) / 1000); last = ts;
  update(dt); draw(); trainSlice();
  requestAnimationFrame(loop);
}
function idleBoard() {
  G.scen = null; G.n = +$('size').value; G.types = [$('selA').value, $('selB').value]; setCols(); G.brains = G.types.map(brainFor); G.recs = [null, null];
  G.m = new C.Match({ chaos: +$('chaos').value, turnsPer: +$('turns').value, firstTeam: 0, n: G.n });
  G.phase = 'idle'; G.note = ''; G.trail = []; G.drag = null; G.goalFlag = false;
  $('ovT').textContent = 'Ready to play'; $('ovP').textContent = 'Pick your settings and press Start game.'; $('ov').classList.add('on'); $('skipB').hidden = true;
  hud(); status('Press Start game.');
}
idleBoard();

/* ---------- competitie (uit en thuis) ---------- */
var lg = null;
function lgParts() {
  if (!wc || !wc.world) return [];
  var n = +($('lgSize') ? $('lgSize').value : 3), W = wc.world, all = [];
  wcRoster(n).forEach(function (d, di) { d.forEach(function (p) { var e = W.elo ? W.elo[p.key] : null; if (e != null) all.push({ key: p.key, name: p.name, elo: e, reg: di, type: p.key === 'bot' ? 'C' : 'NN' }); }); });
  all.sort(function (a, b) { return b.elo - a.elo; });
  return all.slice(0, 16);
}
function rebuildLeague() {
  var box = $('lgList'); if (!box || lg) return; box.innerHTML = '';
  var ps = lgParts();
  if (!ps.length) { box.innerHTML = '<div style="color:var(--mut)">No Elo ranking yet. First play a season in the World League; then the 16 teams with the highest Elo will appear here.</div>'; return; }
  var h = '<table class="lg" style="width:100%"><tr><th>#</th><th>Team</th><th>Division</th><th>Elo</th></tr>';
  ps.forEach(function (p, i) { h += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + (p.reg + 1) + '</td><td>' + Math.round(p.elo) + '</td></tr>'; });
  box.innerHTML = h + '</table>';
}
function lgBrain(key, n) {
  var cs = CH[n] || CH[3];
  return key === 'bot' ? C.SimpleBot : key === 'champ' ? cs[0] : key === 'champ2' ? cs[1] : key === 'champ3' ? cs[2] : key.indexOf('f:') === 0 ? wcFillerByName(key.slice(2)) : ((teamById(key.slice(5)) || {}).brain || new C.Brain());
}
function wcFillerByName(nm) { var f = wc.world.fillers.filter(function (x) { return x.name === nm; })[0]; return f ? wcFillerBrain(f) : new C.Brain(); }
function lgRender(tab) {
  var s = tab.slice().sort(function (a, b) { return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; });
  var T = $('lgT'); T.innerHTML = '';
  var hd = document.createElement('tr'); ['#', 'Team', 'Type', 'P', 'W', 'D', 'L', 'GF', 'GA', '+/-', 'Pts'].forEach(function (h) { var e = document.createElement('th'); e.textContent = h; hd.appendChild(e); }); T.appendChild(hd);
  s.forEach(function (x, i) {
    var r = document.createElement('tr'); if (i === 0 && x.pl > 0) r.className = 'top';
    [i + 1, x.name, x.type || 'NN', x.pl, x.w, x.d, x.l, x.gf, x.ga, x.gf - x.ga, x.pts].forEach(function (v) { var e = document.createElement('td'); e.textContent = v; r.appendChild(e); });
    T.appendChild(r);
  });
}
$('lgReset').onclick = function () { if (lg || poBusy) return; lgLastRun = null; $('lgPOBox').innerHTML = ''; $('lgT').innerHTML = ''; $('lgLast').textContent = ''; $('lgMsg').textContent = ''; $('lgBar').style.width = '0'; };
var lgRun = function (ps0) {
  var ps = ps0 || lgParts();
  if (ps.length < 2) { $('lgMsg').textContent = 'Choose at least 2 participants.'; return; }
  var R = Math.max(1, Math.min(20, Math.floor(+$('lgRounds').value) || 1)), n = +$('lgSize').value, turns = +$('lgTurns').value, chaos = +$('chaos').value, btn = $('lgGo');
  var tab = ps.map(function (p) { return { name: p.name, type: p.key === 'bot' ? 'C' : 'NN', br: lgBrain(p.key, n), pl: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
  var fx = [], r, i, j;
  for (r = 0; r < R; r++) for (i = 0; i < tab.length; i++) for (j = 0; j < tab.length; j++) if (i !== j) fx.push([i, j]);
  for (i = fx.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); var tmp = fx[i]; fx[i] = fx[j]; fx[j] = tmp; }
  lg = { stop: false }; btn.textContent = 'Stop league'; $('lgLast').textContent = '';
  var k = 0, total = fx.length, last = [];
  (function step() {
    var t0 = performance.now();
    while (performance.now() - t0 < 12 && k < total && !lg.stop) {
      var f = fx[k], H = tab[f[0]], A = tab[f[1]], res = C.playMatch(H.br, A.br, { turns: turns, chaos: chaos, n: n, firstTeam: k % 2 }), a = res.score[0], b = res.score[1];
      k++; H.pl++; A.pl++; H.gf += a; H.ga += b; A.gf += b; A.ga += a;
      if (a > b) { H.w++; A.l++; H.pts += 3; } else if (a < b) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
      last.unshift(H.name + ' ' + a + '–' + b + ' ' + A.name); if (last.length > 6) last.pop();
    }
    lgRender(tab); $('lgBar').style.width = (k / total * 100).toFixed(0) + '%';
    $('lgLast').textContent = 'Latest (home first): ' + last.join(' · ');
    if (lg.stop || k >= total) {
      $('lgMsg').textContent = (lg.stop ? 'Stopped after ' : 'Done: ') + k + ' of ' + total + ' matches (' + n + 'v' + n + ', ' + turns * 2 + ' flicks, ' + R + ' round' + (R > 1 ? 's' : '') + ', home and away).';
      var done = !lg.stop; lg = null; btn.textContent = 'Start league'; rebuildLeague();
      if (done) { lgLastRun = { tab: tab, n: n, turns: turns, chaos: chaos }; if (+$('lgPO').value) poGo(); } else { $('lgPOBox').innerHTML = ''; }
      return;
    }
    $('lgMsg').textContent = k + ' / ' + total + ' matches';
    setTimeout(step, 0);
  })();
};

/* ---------- Play-offs: top 4 of top 8 van de stand, knock-out met series ---------- */
var lgLastRun = null, poBusy = false;
function poOrder(N) { var o = [1]; while (o.length < N) { var m = o.length * 2 + 1, nx = []; o.forEach(function (s) { nx.push(s, m - s); }); o = nx; } return o; }
async function poGo() {
  if (poBusy || !lgLastRun || lg) return; var box = $('lgPOBox'), L = lgLastRun, size = +$('lgPO').value || 4, bo = +$('lgBo').value || 3;
  var s = L.tab.slice().sort(function (a, b) { return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; }).filter(function (x) { return x.pl > 0; });
  if (s.length < 2) return; var cnt = Math.min(size, s.length), N = 2; while (N < cnt) N *= 2; /* bracket groot genoeg voor iedereen; ontbrekende plekken = vrijloting voor de hoogste seeds */
  poBusy = true; $('lgPOGo').disabled = true; $('lgGo').disabled = true; box.innerHTML = '';
  var round = poOrder(N).map(function (sd) { return sd <= cnt ? s[sd - 1] : null; }), names = { 2: 'Final', 4: 'Semi-finals', 8: 'Quarter-finals', 16: 'Round of 16' }, html = '', champ = null, k = 0;
  try {
    while (round.length > 1) {
      var next = [], rl = round.length / 2, series = rl === 1 ? bo + 2 : bo, need = Math.ceil(series / 2), sec = '<div style="margin:8px 0 2px;color:var(--mut);font-size:12px">' + (names[round.length] || 'Round') + ' (' + (series === 1 ? '1 match' : 'best of ' + series) + ')</div>';
      for (var i = 0; i < round.length; i += 2) {
        var A = round[i], B = round[i + 1], wa = 0, wb = 0, games = [], g = 0;
        if (!A || !B) { var wz = A || B; next.push(wz); sec += '<div style="padding:3px 0;border-top:1px solid var(--line);color:var(--mut)"><b style="color:var(--fg,inherit)">' + wz.name.replace(/ \(built-in.*\)/, '') + '</b> bye (no opponent)</div>'; box.innerHTML = html + sec; continue; }
        while (wa < need && wb < need && g < series + 8) {
          var redA = g % 2 === 0, res = C.playMatch(redA ? A.br : B.br, redA ? B.br : A.br, { turns: L.turns, chaos: L.chaos, n: L.n, firstTeam: g % 2, sudden: true }), ga = redA ? res.score[0] : res.score[1], gb = redA ? res.score[1] : res.score[0];
          games.push(ga + '–' + gb + (res.ot ? ' OT' : '')); if (ga > gb) wa++; else if (gb > ga) wb++; g++;
          if (++k % 3 === 0) await eloTick();
        }
        var w = wa > wb ? A : wb > wa ? B : (s.indexOf(A) < s.indexOf(B) ? A : B); next.push(w);
        var sn = function (x) { return x.name.replace(/ \(built-in.*\)/, ''); };
        sec += '<div style="display:flex;gap:6px;align-items:baseline;white-space:nowrap;overflow:hidden;padding:3px 0;border-top:1px solid var(--line)"><span style="flex:0 1 auto;overflow:hidden;text-overflow:ellipsis">' + (w === A ? '<b>' + sn(A) + '</b>' : sn(A)) + '</span><span style="color:var(--mut)">' + wa + '–' + wb + '</span><span style="flex:0 1 auto;overflow:hidden;text-overflow:ellipsis">' + (w === B ? '<b>' + sn(B) + '</b>' : sn(B)) + '</span><span style="font-size:11px;color:var(--mut);overflow:hidden;text-overflow:ellipsis">' + games.join(' ') + '</span></div>';
        box.innerHTML = html + sec;
      }
      html += sec; round = next; box.innerHTML = html;
    }
    champ = round[0]; box.innerHTML = html + '<div style="margin-top:10px;padding:10px;border:1px solid #f2c94c;border-radius:10px;font-size:15px">🏆 Champion: <b>' + champ.name + '</b></div>';
  } catch (e) { box.innerHTML += '<div>Play-offs failed: ' + e.message + '</div>'; }
  poBusy = false; $('lgPOGo').disabled = false; $('lgGo').disabled = false;
}
$('lgPOGo').onclick = function () { if (!lgLastRun) { $('lgMsg').textContent = 'Play a league first.'; return; } poGo(); };

/* ---------- World League lessons learned (gedeelde leerpunten) ---------- */
function lesLoad() { try { var o = JSON.parse(localStorage.getItem('bv_les') || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function lesSave(o) { try { localStorage.setItem('bv_les', JSON.stringify(o)); return true; } catch (e) { return false; } }
function lesPut(o, n, arr) { var drop = 0; while (!lesSave((o[n] = arr, o)) && arr.length > 50) { var d = Math.ceil(arr.length * 0.2); arr = arr.slice(d); drop += d; } return drop; }
function lesPool(n) { var a = lesLoad()[n]; if (!Array.isArray(a)) return []; a = a.filter(function (e) { return e && Array.isArray(e.p) && e.n && e.k; }); var out = a.slice(), i, j, t; for (i = out.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = out[i]; out[i] = out[j]; out[j] = t; } return out.slice(0, 400); }
function lesCount(n) { var a = lesLoad()[n]; return Array.isArray(a) ? a.length : 0; }
function lesInfo() {
  var o = lesLoad(), n = +$('size').value, c = lesCount(n), el = $('lesInfo');
  if (el) el.textContent = c + ' lessons in the World League (' + n + ' vs ' + n + '); training uses 400 random ones (the pool keeps growing).';
  var el2 = $('wcLesInfo'); if (el2) el2.textContent = 'World League lessons learned: 3v3 ' + (Array.isArray(o[3]) ? o[3].length : 0) + ' · 5v5 ' + (Array.isArray(o[5]) ? o[5].length : 0) + ' lessons.';
}
/* ============ Wereldcompetitie ============ */
var WC_REG = [
  { n: 'Western & Northern Europe', c: ['Amsterdam', 'Aarhus', 'Berlin', 'Brussels', 'London', 'Paris', 'Dublin', 'Edinburgh', 'Antwerp', 'Rotterdam', 'Copenhagen', 'Stockholm', 'Oslo', 'Helsinki', 'Hamburg', 'Munich', 'Cologne', 'Manchester', 'Lyon', 'Zürich', 'Vienna'] },
  { n: 'Southern & Eastern Europe', c: ['Madrid', 'Barcelona', 'Lisbon', 'Rome', 'Milan', 'Florence', 'Naples', 'Athens', 'Budapest', 'Prague', 'Warsaw', 'Bucharest', 'Belgrade', 'Sofia', 'Kyiv', 'Zagreb', 'Bratislava', 'Valencia', 'Porto', 'Turin'] },
  { n: 'North America', c: ['Boston', 'Chicago', 'New York', 'Los Angeles', 'Toronto', 'Houston', 'Mexico City', 'Vancouver', 'Miami', 'Seattle', 'San Francisco', 'Montreal', 'Dallas', 'Atlanta', 'Denver', 'Philadelphia', 'Washington', 'Phoenix', 'Havana', 'Detroit'] },
  { n: 'South America', c: ['Buenos Aires', 'Rio de Janeiro', 'São Paulo', 'Lima', 'Bogotá', 'Santiago', 'Montevideo', 'Caracas', 'Quito', 'La Paz', 'Asunción', 'Medellín', 'Salvador', 'Brasília', 'Córdoba', 'Rosario', 'Curitiba', 'Cali', 'Valparaíso', 'Guayaquil'] },
  { n: 'Africa', c: ['Cairo', 'Lagos', 'Nairobi', 'Cape Town', 'Johannesburg', 'Casablanca', 'Accra', 'Addis Ababa', 'Dakar', 'Tunis', 'Algiers', 'Kinshasa', 'Dar es Salaam', 'Luanda', 'Abidjan', 'Khartoum', 'Marrakech', 'Kampala', 'Maputo', 'Harare'] },
  { n: 'Middle East & Central Asia', c: ['Dubai', 'Istanbul', 'Tehran', 'Riyadh', 'Doha', 'Baghdad', 'Jerusalem', 'Tel Aviv', 'Beirut', 'Amman', 'Ankara', 'Karachi', 'Tashkent', 'Almaty', 'Kuwait City', 'Abu Dhabi', 'Muscat', 'Baku', 'Tbilisi', 'Kabul'] },
  { n: 'South & East Asia', c: ['Mumbai', 'Delhi', 'Bangalore', 'Kolkata', 'Dhaka', 'Tokyo', 'Seoul', 'Beijing', 'Shanghai', 'Hong Kong', 'Osaka', 'Taipei', 'Shenzhen', 'Chengdu', 'Chennai', 'Hyderabad', 'Guangzhou', 'Nagoya', 'Busan', 'Colombo'] },
  { n: 'Southeast Asia & Oceania', c: ['Singapore', 'Bangkok', 'Jakarta', 'Manila', 'Kuala Lumpur', 'Hanoi', 'Ho Chi Minh City', 'Sydney', 'Melbourne', 'Auckland', 'Brisbane', 'Perth', 'Wellington', 'Denpasar', 'Yangon', 'Phnom Penh', 'Adelaide', 'Christchurch', 'Suva', 'Darwin'] }
];
var wc = { world: null, busy: false, stop: false, cur: null };
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function wcNorm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function wcRegOf(name) { var k = wcNorm(name), r, i; for (r = 0; r < WC_REG.length; r++) for (i = 0; i < WC_REG[r].c.length; i++) if (wcNorm(WC_REG[r].c[i]) === k) return r; return -1; }
function wcLoad() { try { var w = JSON.parse(localStorage.getItem('bv_world') || 'null'); if (w) w = nlMig('bv_world', w); if (w && w.fillers) w.fillers.forEach(function (f) { delete f._b; }); return w; } catch (e) { return null; } }
function wcSave() { try { lsPrio('bv_world', JSON.stringify(wc.world)); } catch (e) {} }
function wcSeasons() { try { return nlMig('bv_seasons', JSON.parse(localStorage.getItem('bv_seasons') || '[]') || []); } catch (e) { return []; } }
function wcSaveSeasons(a) { try { lsPrio('bv_seasons', JSON.stringify(a.slice(-30))); } catch (e) {} }
function wcReal() {
  var a = [{ key: 'champ', name: 'Aarhus', type: 'NN', kind: 'built-in' }, { key: 'champ2', name: 'Berlin', type: 'NN', kind: 'built-in' }, { key: 'champ3', name: 'Chicago', type: 'NN', kind: 'built-in' }, { key: 'bot', name: 'Singapore', type: 'C', kind: 'built-in' }];
  teams.forEach(function (x) { if (x.brain) a.push({ key: 'team:' + x.id, name: x.name, type: 'NN', kind: 'eigen' }); });
  return a;
}
function wcBuild(fresh) {
  var old = (!fresh && wc.world) || { fillers: [], assign: {}, season: (wc.world && wc.world.season) || 0 }, real = wcReal(), cnt = [0, 0, 0, 0, 0, 0, 0, 0], assign = {}, loose = [], i, r;
  if (fresh) old.season = (wc.world && wc.world.season) || 0;
  real.forEach(function (p) {
    var reg = old.assign[p.key]; if (reg == null) reg = wcRegOf(p.name);
    if (reg >= 0 && cnt[reg] < 16) { assign[p.key] = reg; cnt[reg]++; } else loose.push(p);
  });
  loose.forEach(function (p) { var best = 0; for (r = 1; r < 8; r++) if (cnt[r] < cnt[best] || (cnt[r] === cnt[best] && Math.random() < 0.3)) best = r; assign[p.key] = best; cnt[best]++; });
  var used = {}; real.forEach(function (p) { used[wcNorm(p.name)] = 1; });
  var fillers = []; old.fillers.forEach(function (f) { if (!used[wcNorm(f.name)] && cnt[f.reg] < 16) { fillers.push(f); used[wcNorm(f.name)] = 1; cnt[f.reg]++; } });
  for (r = 0; r < 8; r++) {
    var pool = WC_REG[r].c.filter(function (c) { return !used[wcNorm(c)]; }), k = 0;
    while (cnt[r] < 16) {
      var nm = pool.length ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : WC_REG[r].n.split(' ')[0] + ' FC ' + (++k);
      used[wcNorm(nm)] = 1; fillers.push({ name: nm, reg: r, base: Math.floor(Math.random() * 6), sig: Math.exp(Math.log(0.005) + Math.random() * (Math.log(0.15) - Math.log(0.005))), seed: Math.floor(Math.random() * 1e9) }); cnt[r]++;
    }
  }
  wc.world = { fillers: fillers, assign: assign, season: old.season, elo: old.elo || {} }; wcSave();
}
var wcBC = {};
function wcFillerBrain(f) {
  var ck = f.seed + ':' + f.base + ':' + f.sig; if (wcBC[ck]) return wcBC[ck];
  if (wc.world && wc.world.fw && Array.isArray(wc.world.fw[f.seed])) { wcBC[ck] = C.Brain.fromArray(wc.world.fw[f.seed]); return wcBC[ck]; }
  var bases = [CHAMP, CHAMP2, CHAMP3C, CHAMP5A, CHAMP5B, CHAMP5C], s = f.seed >>> 0, rg = function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, b = bases[f.base % 6];
  var arr = b.map(function (w) { return w + f.sig * Math.sqrt(-2 * Math.log(rg() + 1e-12)) * Math.cos(6.2831853 * rg()); });
  wcBC[ck] = C.Brain.fromArray(arr); return wcBC[ck];
}
function wcRoster(n) {
  var W = wc.world, divs = [[], [], [], [], [], [], [], []];
  wcReal().forEach(function (p) {
    var reg = W.assign[p.key]; if (reg == null) return;
    divs[reg].push({ key: p.key, name: p.name, type: p.type, kind: p.kind, reg: reg, brain: p.key.indexOf('team:') === 0 ? (teamById(p.key.slice(5)) || {}).brain : lgBrain(p.key, n) });
  });
  W.fillers.forEach(function (f) { divs[f.reg].push({ key: 'f:' + f.name, name: f.name, type: 'NN', kind: 'stad', reg: f.reg, brain: wcFillerBrain(f) }); });
  return divs.map(function (d) { return d.filter(function (p) { return p.brain; }).map(function (p) { var e = W.elo && W.elo[p.key]; p.elo = e != null ? e : 1500; return p; }); });
}
var wcL = { n: 0, dirty: {}, own: {} };
function wcLearnOne(P, side, ents, n) {
  if (!P || P.kind === 'built-in' || P.key === 'bot' || !P.brain || !P.brain.w) return;
  var mine = ents.filter(function (e) { return e.t === side && e.k !== 'w' && e.k !== 'z'; }), good = ents.filter(function (e) { return e.k === 'w'; }), blk = ents.filter(function (e) { return e.k === 'z'; }), rng = Math.random, i, j, t;
  var pick = function (a, k) { a = a.slice(); for (i = a.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, k); };
  mine = pick(mine, 10); good = pick(good, 6); blk = pick(blk, 4);
  if (!mine.length && !good.length && !blk.length) return;
  var S = C.Mistakes.build(mine, 2, 8, rng).concat(C.Mistakes.build(good, 1, 0, rng)).concat(C.Mistakes.build(blk, 1, 0, rng));
  if (!S.length) return;
  for (i = 0; i < 10; i++) { var st = C.Teacher.selfAtk(P.brain, n, rng); if (st) for (j = 0; j < st.length; j++) S.push(st[j]); }
  var it = C.Teacher.fit(P.brain, S, 6, rng, 0.002), r; while (!(r = it.next()).done) {}
  wcL.n++;
  if (P.key.indexOf('team:') === 0) wcL.own[P.key.slice(5)] = 1; else if (P.key.indexOf('f:') === 0) wcL.dirty[P.key] = 1;
}
function wcLearnPersist() {
  var W = wc.world, any = false, k;
  Object.keys(wcL.own).forEach(function (id) { var tm = teamById(id); if (tm) { tm._elo = null; tm._cg = null; any = true; } });
  if (any) saveTeams();
  var d = Object.keys(wcL.dirty);
  if (d.length && W) { W.fw = W.fw || {}; W.fillers.forEach(function (f) { if (wcL.dirty['f:' + f.name]) { var b = wcBC[f.seed + ':' + f.base + ':' + f.sig]; if (b) W.fw[f.seed] = Array.prototype.map.call(b.w, function (x) { return Math.round(x * 1e4) / 1e4; }); } }); wcSave(); }
  wcL.own = {}; wcL.dirty = {};
}
/* Elo zoals bij schaken per toernooi: tijdens een fase blijft de Elo vast; pas aan het eind van de fase (divisies, play-ins, elke play-off ronde) wordt hij bijgewerkt */
function wcEloAcc(A, B, ga, gb) { var ea = 1 / (1 + Math.pow(10, (B.elo - A.elo) / 400)), sa = ga > gb ? 1 : ga < gb ? 0 : 0.5; A.d = (A.d || 0) + (sa - ea); B.d = (B.d || 0) - (sa - ea); }
function wcEloApply(list, ph, x, ehp) {
  var seen = {};
  list.forEach(function (p) { if (seen[p.key]) return; seen[p.key] = 1; var b = p.elo; p.elo += 20 * (p.d || 0); p.d = 0; var a = ehp[p.key] || (ehp[p.key] = []); a.push([x + ph / 8, Math.round(p.elo * 10) / 10]); });
}
async function wcSeries(A, B, bo, o) {
  var gl = null, need = Math.ceil(bo / 2), wa = 0, wb = 0, games = [], g = 0, ea0 = Math.round(A.elo), eb0 = Math.round(B.elo);
  while (wa < need && wb < need && g < bo + 10) {
    var redA = g % 2 === 0, res = C.playMatch(redA ? A.brain : B.brain, redA ? B.brain : A.brain, { turns: o.turns, chaos: o.chaos, n: o.n, firstTeam: g % 2, sudden: true, rec: (o.les || o.learn) ? (gl = [], new C.Mistakes.Recorder({ log: gl, max: 600, keepT: true })) : null }), ga = redA ? res.score[0] : res.score[1], gb = redA ? res.score[1] : res.score[0];
    games.push(ga + '–' + gb + (res.ot ? ' OT' : '')); wcEloAcc(A, B, ga, gb);
    if (gl) { if (o.les) gl.forEach(function (e) { var z = Object.assign({}, e); delete z.t; o.les.push(z); }); if (o.learn && ga !== gb) { var sA = redA ? 0 : 1; if (ga < gb) wcLearnOne(A, sA, gl, o.n); else wcLearnOne(B, 1 - sA, gl, o.n); } } if (ga > gb) wa++; else if (gb > ga) wb++; g++;
    if (g % 2 === 0) await eloTick();
  }
  var w = wa > wb ? A : wb > wa ? B : (ea0 >= eb0 ? A : B);
  return { a: A.name, ea: ea0, ra: A.reg, b: B.name, eb: eb0, rb: B.reg, wa: wa, wb: wb, games: games, w: w.name, wr: w.reg, _w: w };
}
function wcProg(p, t) { $('wcBar').style.width = (p * 100).toFixed(0) + '%'; $('wcMsg').textContent = t; }
async function wcSeason() {
  var btn = $('wcGo');
  if (wc.busy) { wc.stop = true; return; }
  if (lg || poBusy || eloBusy || wzBusy) { $('wcMsg').textContent = 'Wait until the other task has finished.'; return; }
  if (!wc.world) wcBuild(false);
  wc.busy = true; wc.stop = false; btn.textContent = 'Stop season';
  var n = +$('wcSize').value, turns = +$('wcTurns').value, chaos = +$('chaos').value, o = { turns: turns, chaos: chaos, n: n, les: $('wcLes').checked ? [] : null, learn: $('wcLearn').checked }, cur = { n: n, turns: turns, tabs: [], divs: null };
  wc.cur = cur;
  try {
    var roster = wcRoster(n), d, i, j, k, total = 0, done = 0;
    roster.forEach(function (r) { total += r.length * (r.length - 1); });
    for (d = 0; d < 8 && !wc.stop; d++) {
      var tab = roster[d].map(function (p) { return { p: p, pl: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }), fx = [];
      for (i = 0; i < tab.length; i++) for (j = 0; j < tab.length; j++) if (i !== j) fx.push([i, j]);
      for (i = fx.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); var tmp = fx[i]; fx[i] = fx[j]; fx[j] = tmp; }
      for (k = 0; k < fx.length && !wc.stop; k++) {
        var H = tab[fx[k][0]], A = tab[fx[k][1]], dl = o.learn ? [] : null, res = C.playMatch(H.p.brain, A.p.brain, { turns: turns, chaos: chaos, n: n, firstTeam: k % 2, rec: dl ? new C.Mistakes.Recorder({ log: dl, max: 600, keepT: true }) : null }), a = res.score[0], b = res.score[1];
        if (dl && a !== b) { if (a < b) wcLearnOne(H.p, 0, dl, n); else wcLearnOne(A.p, 1, dl, n); }
        wcEloAcc(H.p, A.p, a, b); H.pl++; A.pl++; H.gf += a; H.ga += b; A.gf += b; A.ga += a;
        if (a > b) { H.w++; A.l++; H.pts += 3; } else if (a < b) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
        done++; if (done % 10 === 0) { wcProg(done / total * 0.8, 'Playing divisions: ' + WC_REG[d].n + ' (' + done + '/' + total + ')' + (wcL.n ? ' · ' + wcL.n + ' learning rounds' : '')); await eloTick(); }
      }
      tab.sort(function (x, y) { return y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf; });
      cur.tabs[d] = tab;
    }
    if (wc.stop) throw new Error('stop');
    var all = []; cur.tabs.forEach(function (t) { t.forEach(function (x) { all.push(x.p); }); });
    var sx = wc.world.season + 1, ehp = {}; all.forEach(function (p) { p.d = p.d || 0; var a0 = wc.world.eh && wc.world.eh[p.key]; if (!a0 || !a0.length) ehp[p.key] = [[sx - 0.5, Math.round(p.elo * 10) / 10]]; });
    wcEloApply(all, 0, sx, ehp);
    cur.tabs.forEach(function (t) { t.forEach(function (x, idx) { x.rank = idx + 1; }); });
    var winners = cur.tabs.map(function (t) { return t[0].p; }), runners = cur.tabs.map(function (t) { return t[1].p; });
    /* wildcards: 8 plekken verdeeld naar divisiesterkte (gemiddelde Elo), binnen een divisie de hoogst geëindigde teams vanaf nr. 3 */
    var avgs = cur.tabs.map(function (t) { return t.reduce(function (s, x) { return s + x.p.elo; }, 0) / t.length; }), mean = avgs.reduce(function (s, x) { return s + x; }, 0) / 8, wts = avgs.map(function (a) { return Math.exp((a - mean) / 50); }), sw = wts.reduce(function (s, x) { return s + x; }, 0), qs = wts.map(function (w) { return 8 * w / sw; }), slots = qs.map(Math.floor), left = 8 - slots.reduce(function (s, x) { return s + x; }, 0);
    qs.map(function (q, i) { return { i: i, f: q - Math.floor(q) }; }).sort(function (a, b) { return b.f - a.f; }).slice(0, left).forEach(function (x) { slots[x.i]++; });
    var wild = []; cur.tabs.forEach(function (t, di) { t.slice(2).map(function (x) { return x.p; }).slice(0, slots[di]).forEach(function (p) { wild.push(p); }); });
    cur.slots = slots;
    wild.forEach(function (p) { p.q = 'wild'; }); runners.forEach(function (p) { p.q = 'second'; }); winners.forEach(function (p) { p.q = 'win'; });
    var pool = runners.concat(wild).sort(function (x, y) { return y.elo - x.elo; }), pin = [], pw = [];
    wcProg(0.82, 'Play-ins…');
    for (i = 0; i < 8 && !wc.stop; i++) { var s1 = await wcSeries(pool[i], pool[15 - i], 3, o); pin.push(s1); pw.push(s1._w); }
    wcEloApply(pool, 1, sx, ehp);
    if (wc.stop) throw new Error('stop');
    var field = winners.concat(pw), rounds = [], bos = [3, 3, 5, 7], rn = ['Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'], champ = null;
    for (var r = 0; r < 4 && !wc.stop; r++) {
      field.sort(function (x, y) { return y.elo - x.elo; });
      var ser = [], nx = [], m = field.length;
      for (i = 0; i < m / 2; i++) { wcProg(0.85 + r * 0.04, rn[r] + '…'); var sr = await wcSeries(field[i], field[m - 1 - i], bos[r], o); ser.push(sr); nx.push(sr._w); }
      wcEloApply(field, 2 + r, sx, ehp);
      rounds.push({ name: rn[r], bo: bos[r], series: ser }); field = nx;
    }
    if (wc.stop) throw new Error('stop');
    champ = field[0];
    var dr = WC_REG.map(function (R, ri) { var t = cur.tabs[ri], avg = t.reduce(function (s, x) { return s + x.p.elo; }, 0) / t.length, pl = t.filter(function (x) { return x.p.q === 'second' || x.p.q === 'wild'; }).length; return { reg: ri, avg: Math.round(avg), places: pl + 1 }; });
    cur.elo = all.slice().sort(function (x, y) { return y.elo - x.elo; }); cur.playin = pin; cur.rounds = rounds; cur.champ = champ; cur.divRank = dr; cur.wild = wild;
    if (o.les && o.les.length) { var lo = lesLoad(), pl = (Array.isArray(lo[n]) ? lo[n] : []).concat(o.les), dr = lesPut(lo, n, pl); if (dr) cur.lesDrop = dr; } wc.world.eh = wc.world.eh || {}; Object.keys(ehp).forEach(function (k) { var a = (wc.world.eh[k] || []).concat(ehp[k]); wc.world.eh[k] = a.slice(-400); }); wc.world.season++; wc.world.elo = wc.world.elo || {}; all.forEach(function (p) { wc.world.elo[p.key] = Math.round(p.elo * 10) / 10; }); wcSave();
    var strip = function (s) { var z = Object.assign({}, s); delete z._w; return z; };
    var hist = wcSeasons(); hist.push({ no: wc.world.season, ts: Date.now(), n: n, turns: turns, champ: { name: champ.name, reg: champ.reg, elo: champ.elo }, winners: winners.map(function (p) { return { name: p.name, reg: p.reg, elo: p.elo }; }), playin: pin.map(strip), rounds: rounds.map(function (R) { return { name: R.name, bo: R.bo, series: R.series.map(strip) }; }), divRank: dr, tabs: cur.tabs.map(function (t) { return t.map(function (x) { return [x.p.key, x.p.name, x.pts, x.w, x.d, x.l, x.gf, x.ga]; }); }) }); wcSaveSeasons(hist);
    cur.no = wc.world.season; wcProg(1, 'Season ' + cur.no + ' done. Champion: ' + champ.name + '.' + ((cur.lesDrop || 0) + lsStat.dropped ? ' Storage full: ' + ((cur.lesDrop || 0) + lsStat.dropped) + ' oldest lessons released.' : '') + (lsStat.fail ? ' WARNING: saving the league failed (browser storage full).' : '')); $('wcView').value = 'playoff';
  } catch (e) { if (e.message === 'stop') { wcProg(0, 'Season stopped (not saved).'); wc.cur = null; } else { wcProg(0, 'Error: ' + e.message); wc.cur = null; } }
  var lrn = wcL.n; wcLearnPersist(); lg || rebuildLeague(); if (lrn) { $('wcMsg').textContent += ' · ' + lrn + ' learning rounds by losers.'; wcL.n = 0; }
  wc.busy = false; wc.stop = false; btn.textContent = 'Play season'; wcViews(); wcRender();
}
function wcViews() {
  var s = $('wcView'), v = s.value, h = '', i;
  for (i = 0; i < 8; i++) h += '<option value="d' + i + '">Division ' + (i + 1) + ': ' + WC_REG[i].n + '</option>';
  h += '<option value="elo">Elo ranking and division strength</option><option value="goat">GOAT ranking</option><option value="rise">Risers (Elo over seasons)</option><option value="fall">Fallers (Elo over seasons)</option><option value="team">Team details</option><option value="graf">Elo chart per team</option><option value="playin">Play-ins</option><option value="playoff">Play-offs (last season)</option><option value="hist">History (saved)</option>';
  s.innerHTML = h; s.value = v && s.querySelector('option[value="' + v + '"]') ? v : 'd0';
}
function wcTrainBtn(p) { return ' <button class="btn" style="padding:1px 8px;font-size:11px" data-adopt="' + esc(p.key) + '">Train</button>'; }
function wcCopyName(key, nm) { var want = key === 'champ' ? 'Amsterdam' : nm + ' 2'; if (teams.some(function (t) { return t.name === want; })) want = want + ' 2'; return want.slice(0, 20); }
function wcAdopt(key, quiet) {
  var W = wc.world, n = +$('wcSize').value, reg, x, nm, br = null, f, i;
  if (key.indexOf('team:') === 0) { x = teamById(key.slice(5)); }
  else if (key.indexOf('f:') === 0) {
    nm = key.slice(2); for (i = 0; i < W.fillers.length; i++) if (W.fillers[i].name === nm) f = W.fillers[i];
    if (!f) return; reg = f.reg; br = wcFillerBrain(f).clone();
    x = { id: 't' + Date.now().toString(36) + Math.floor(Math.random() * 999), name: nm, gen: 0, brain: br, col: [$('tmRim').value, $('tmMid').value], mode: 'win' };
    teams.push(x); tmRandCol(); W.fillers.splice(W.fillers.indexOf(f), 1); W.assign['team:' + x.id] = reg; if (W.elo && W.elo[key] != null) { W.elo['team:' + x.id] = W.elo[key]; delete W.elo[key]; } wcSave();
  } else {
    var src = wcReal().filter(function (p) { return p.key === key; })[0]; if (!src) return; reg = W.assign[key];
    if (key !== 'bot') { var b0 = lgBrain(key, n); br = b0 ? b0.clone() : null; }
    x = { id: 't' + Date.now().toString(36) + Math.floor(Math.random() * 999), name: wcCopyName(key, src.name), gen: 0, brain: br, col: [$('tmRim').value, $('tmMid').value], mode: 'win' };
    teams.push(x); tmRandCol(); W.assign['team:' + x.id] = reg; var nk = wcNorm(x.name); W.fillers = W.fillers.filter(function (f) { return wcNorm(f.name) !== nk; }); wcSave(); wcBuild(false);
  }
  if (!x) return null;
  rebuildSelects(); $('trTeam').value = x.id; resetTrain(); showTeamBrain(); persist('Team "' + x.name + '" is now an own team and can be trained.');
  wcViews(); wcRender(); if (!quiet) { var w = $('wizP'); if (w) { w.open = true; try { w.scrollIntoView(); } catch (e) {} } }
  return x;
}
function wcTag(p) { return p.kind === 'eigen' ? ' <span style="color:#f2c94c">★</span>' : p.kind === 'built-in' ? ' <span style="color:var(--mut)">●</span>' : ''; }
function wcSerLine(s) {
  var nm = function (x, won) { return won ? '<b>' + esc(x) + '</b>' : esc(x); };
  return '<div style="display:flex;gap:6px;align-items:baseline;white-space:nowrap;overflow:hidden;padding:3px 0;border-top:1px solid var(--line)"><span style="overflow:hidden;text-overflow:ellipsis">' + nm(s.a, s.w === s.a) + '</span><span style="color:var(--mut)">' + s.wa + '–' + s.wb + '</span><span style="overflow:hidden;text-overflow:ellipsis">' + nm(s.b, s.w === s.b) + '</span><span style="font-size:11px;color:var(--mut);overflow:hidden;text-overflow:ellipsis">' + esc(s.games.join(' ')) + '</span></div>';
}
function wcRounds(rounds, playin) {
  var h = '';
  if (playin) { h += '<div style="margin:8px 0 2px;color:var(--mut);font-size:12px">Play-ins (best of 3)</div>' + playin.map(wcSerLine).join(''); }
  rounds.forEach(function (R) { h += '<div style="margin:8px 0 2px;color:var(--mut);font-size:12px">' + R.name + ' (best of ' + R.bo + ')</div>' + R.series.map(wcSerLine).join(''); });
  return h;
}
function wcChartHtml(ser, name) {
  var h = '';
    if (ser.length < 2) h += '<div style="color:var(--mut)">No Elo history for this team yet. Play a season.</div>';
    else {
      var W0 = 400, H0 = 190, pl = 38, pr = 8, pt = 10, pb = 22, xs = ser.map(function (q) { return q[0]; }), ys = ser.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys.concat([1500])) - 15, y1 = Math.max.apply(null, ys.concat([1500])) + 15;
      var sx2 = function (x) { return pl + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (W0 - pl - pr); }, sy2 = function (y) { return pt + (1 - (y - y0) / (y1 - y0)) * (H0 - pt - pb); };
      var svg = '<svg viewBox="0 0 ' + W0 + ' ' + H0 + '" style="width:100%;background:rgba(255,255,255,.03);border-radius:8px"><line x1="' + pl + '" x2="' + (W0 - pr) + '" y1="' + sy2(1500) + '" y2="' + sy2(1500) + '" stroke="#6b7a90" stroke-dasharray="4 3" stroke-width="1"/>';
      [y0 + 15, (y0 + y1) / 2, y1 - 15].forEach(function (y) { svg += '<text x="' + (pl - 4) + '" y="' + (sy2(y) + 3) + '" fill="#8a97aa" font-size="10" text-anchor="end">' + Math.round(y) + '</text>'; });
      var s0 = Math.ceil(x0), k; for (k = s0; k <= x1; k++) svg += '<line x1="' + sx2(k) + '" x2="' + sx2(k) + '" y1="' + pt + '" y2="' + (H0 - pb) + '" stroke="#2a3648" stroke-width="1"/><text x="' + sx2(k) + '" y="' + (H0 - 8) + '" fill="#8a97aa" font-size="10" text-anchor="middle">S' + k + '</text>';
      svg += '<polyline fill="none" stroke="#f2c94c" stroke-width="2" points="' + ser.map(function (q) { return sx2(q[0]).toFixed(1) + ',' + sy2(q[1]).toFixed(1); }).join(' ') + '"/>';
      ser.forEach(function (q) { svg += '<circle cx="' + sx2(q[0]).toFixed(1) + '" cy="' + sy2(q[1]).toFixed(1) + '" r="2.2" fill="#f2c94c"/>'; });
      var lq = ser[ser.length - 1]; svg += '<text x="' + (sx2(lq[0]) - 4) + '" y="' + (sy2(lq[1]) - 6) + '" fill="#f2c94c" font-size="11" text-anchor="end">' + Math.round(lq[1]) + '</text></svg>';
      h += svg + '<div style="color:var(--mut);font-size:12px;margin-top:4px">' + esc(name) + ': start ' + Math.round(ys[0]) + ' → now ' + Math.round(lq[1]) + ' · highest ' + Math.round(Math.max.apply(null, ys)) + ' · lowest ' + Math.round(Math.min.apply(null, ys)) + '. Each point is an update moment (after divisions, play-ins and every play-off round); S1, S2… = season. The dotted line is 1500.</div>';
    }
  return h;
}
function wcRender() {
  var out = $('wcOut'), v = $('wcView').value, cur = wc.cur, h = '', W = wc.world;
  if (!W) { out.innerHTML = '<div style="color:var(--mut)">No world yet. Press "Redistribute teams".</div>'; return; }
  var tbl = function (head, rows) { return '<table class="lg" style="width:100%"><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + rows.join('') + '</table>'; };
  if (v.charAt(0) === 'd') {
    var d = +v.slice(1);
    if (cur && cur.tabs[d]) {
      h = tbl(['#', 'Team', 'P', 'W', 'D', 'L', 'GF', 'GA', 'Pts', 'Elo', '', ''], cur.tabs[d].map(function (x, i) { var q = x.p.q === 'win' ? '<span style="color:#f2c94c">play-offs</span>' : x.p.q === 'second' ? 'play-in' : x.p.q === 'wild' ? 'play-in (Elo)' : ''; return '<tr' + (i === 0 ? ' class="top"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(x.p.name) + wcTag(x.p) + '</td><td>' + x.pl + '</td><td>' + x.w + '</td><td>' + x.d + '</td><td>' + x.l + '</td><td>' + x.gf + '</td><td>' + x.ga + '</td><td>' + x.pts + '</td><td>' + Math.round(x.p.elo) + '</td><td>' + q + '</td><td>' + (x.p.key === 'bot' ? '' : wcTrainBtn(x.p)) + '</td></tr>'; }));
    } else {
      var rs = wcRoster(+$('wcSize').value)[d];
      h = '<div style="color:var(--mut);margin-bottom:4px">Teams in this division (no season played yet). ★ own team, ● built-in, rest = big cities.</div>' + tbl(['Team', 'Type', ''], rs.map(function (p) { return '<tr><td>' + esc(p.name) + wcTag(p) + '</td><td>' + p.type + '</td><td>' + wcTrainBtn(p) + '</td></tr>'; }));
    }
  } else if (v === 'elo') {
    var rs2 = [], ro = wcRoster(+$('wcSize').value), curE = {}, hasE = W.elo || {};
    if (cur && cur.elo) cur.elo.forEach(function (p) { curE[p.key] = p; });
    ro.forEach(function (d, di) { d.forEach(function (p) { var c0 = curE[p.key], e = c0 ? c0.elo : (hasE[p.key] != null ? hasE[p.key] : 1500); rs2.push({ p: p, reg: di, elo: e, q: c0 ? c0.q : '', played: c0 || hasE[p.key] != null }); }); });
    rs2.sort(function (a, b) { return b.elo - a.elo; });
    var ds = WC_REG.map(function (R, ri) { var l = rs2.filter(function (x) { return x.reg === ri; }); return { reg: ri, avg: Math.round(l.reduce(function (s, x) { return s + x.elo; }, 0) / (l.length || 1)), places: cur && cur.divRank ? cur.divRank[ri].places : null }; });
    h = '<div style="color:var(--mut);margin-bottom:4px">Elo only comes from played league matches (start 1500, is kept). Division strength = average Elo.' + (rs2.some(function (x) { return x.played; }) ? '' : ' No season played yet: everyone is at 1500.') + '</div>' + tbl(['Division', 'Avg. Elo'].concat(cur && cur.divRank ? ['Spots'] : []), ds.slice().sort(function (a, b) { return b.avg - a.avg; }).map(function (x) { return '<tr><td>' + WC_REG[x.reg].n + '</td><td>' + x.avg + '</td>' + (x.places != null ? '<td>' + x.places + '</td>' : '') + '</tr>'; }));
    h += '<div style="color:var(--mut);margin:10px 0 4px">Full Elo ranking (' + rs2.length + ' teams)</div>' + tbl(['#', 'Team', 'Division', 'Elo', 'Last season'], rs2.map(function (x, i) { var q = x.q === 'win' ? 'play-offs' : x.q === 'second' ? 'play-in' : x.q === 'wild' ? 'play-in (Elo)' : ''; return '<tr><td>' + (i + 1) + '</td><td><a href="#" data-gt="' + esc(x.p.key) + '" style="color:inherit;text-decoration:underline dotted">' + esc(x.p.name) + '</a>' + wcTag(x.p) + '</td><td>' + (x.reg + 1) + '</td><td>' + Math.round(x.elo) + '</td><td>' + q + '</td></tr>'; }));
  } else if (v === 'graf') {
    var gr = wcRoster(+$('wcSize').value), gl = [];
    gr.forEach(function (d, di) { d.forEach(function (p) { gl.push({ p: p, reg: di, e: W.elo && W.elo[p.key] != null ? W.elo[p.key] : 1500 }); }); });
    gl.sort(function (a, b) { return b.e - a.e; });
    if (!wc.gsel || !gl.some(function (x) { return x.p.key === wc.gsel; })) wc.gsel = gl[0] ? gl[0].p.key : null;
    var ser = (W.eh && W.eh[wc.gsel]) || [], sel = gl.filter(function (x) { return x.p.key === wc.gsel; })[0];
    h = '<select id="wcGT" style="width:100%;margin-bottom:6px">' + gl.map(function (x) { return '<option value="' + esc(x.p.key) + '"' + (x.p.key === wc.gsel ? ' selected' : '') + '>' + esc(x.p.name) + ' (div. ' + (x.reg + 1) + ', Elo ' + Math.round(x.e) + ')</option>'; }).join('') + '</select>';
    h += wcChartHtml(ser, sel ? sel.p.name : '');
  } else if (v === 'rise' || v === 'fall') {
    var DN = v === 'fall', SG = DN ? -1 : 1, NS = W.season || 0, rr = [], rost = wcRoster(+$('wcSize').value);
    rost.forEach(function (d, di) { d.forEach(function (p) {
      var eh = (W.eh && W.eh[p.key]) || [], E = [1500];
      if (eh.length && eh[0][0] < 1) E[0] = eh[0][1];
      for (var s = 1; s <= NS; s++) { var last = E[s - 1]; eh.forEach(function (pt) { if (Math.floor(pt[0]) === s) last = pt[1]; }); E.push(last); }
      var streak = 0; for (var s2 = NS; s2 >= 1 && SG * (E[s2] - E[s2 - 1]) > 0; s2--) streak++;
      var ds = []; for (var s3 = Math.max(1, NS - 3); s3 <= NS; s3++) ds.push(E[s3] - E[s3 - 1]);
      rr.push({ nm: p.name, reg: di, now: E[NS], streak: streak, gain: E[NS] - E[NS - streak], ds: ds });
    }); });
    rr.sort(function (a, b) { return b.streak - a.streak || SG * (b.gain - a.gain); });
    var good = rr.filter(function (x) { return x.streak >= 2; });
    h = '<div style="color:var(--mut);margin-bottom:6px">' + (NS < 2 ? 'Play at least 2 seasons to see ' + (DN ? 'fallers' : 'risers') + '.' : 'Teams whose Elo ' + (DN ? 'fell several seasons in a row' : 'rose several seasons in a row') + ' (Elo at the end of each season). Streak = number of seasons in a row ' + (DN ? 'down' : 'up') + '; Δ = ' + (DN ? 'loss' : 'gain') + ' since the start of the streak; last column = change per season (last 4).') + '</div>';
    if (NS >= 2) { var show = good.length ? good : rr.slice(0, 10); if (!good.length) h += '<div style="color:var(--mut);margin-bottom:6px">No team ' + (DN ? 'fell' : 'rose') + ' 2+ seasons in a row. These are the 10 closest.</div>';
      h += tbl(['#', 'Team', 'Streak', 'Δ', 'Elo', 'Per season'], show.slice(0, 30).map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.nm) + '</td><td>' + x.streak + '</td><td style="color:' + (DN ? '#eb5757' : '#6fcf97') + '">' + (x.gain >= 0 ? '+' : '') + Math.round(x.gain) + '</td><td>' + Math.round(x.now) + '</td><td style="font-size:11px">' + x.ds.map(function (d) { return (d >= 0 ? '+' : '') + Math.round(d); }).join(' ') + '</td></tr>'; })); }
  } else if (v === 'goat') {
    var hsg = wcSeasons(), G = {}, PT = [25, 12, 6, 2];
    function gg(nm, reg) { return G[nm] || (G[nm] = { nm: nm, reg: reg, t: 0, f: 0, s: 0, q: 0, pts: 0, n: 0 }); }
    hsg.forEach(function (s) {
      var best = {};
      (s.rounds || []).forEach(function (R, ri) { if (ri < 1) return; R.series.forEach(function (q) { [q.a, q.b].forEach(function (nm) { if (nm) best[nm] = ri; }); if (ri === 3 && q.w) best['\u0000w'] = q.w; }); });
      var wn = best['\u0000w']; delete best['\u0000w'];
      Object.keys(best).forEach(function (nm) {
        var o = gg(nm), ri = best[nm]; o.n++;
        if (ri >= 1) o.q++; if (ri >= 2) o.s++; if (ri >= 3) o.f++;
        if (nm === wn) { o.t++; o.pts += PT[0]; } else o.pts += PT[4 - ri];
      });
    });
    var gl = Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return b.pts - a.pts || b.t - a.t || b.f - a.f || b.s - a.s || b.q - a.q; });
    h = '<div style="color:var(--mut);margin-bottom:6px">All seasons together (' + hsg.length + '). Points per season for the best result: title 25, final 12, semi-final 6, quarter-final 2.</div>';
    h += gl.length ? tbl(['#', 'Team', 'Pts', '🏆', 'Fin', 'Semi', 'Quarter'], gl.map(function (o, i) { return '<tr><td>' + (i + 1) + '</td><td>' + (i === 0 ? '🐐 ' : '') + esc(o.nm) + '</td><td><b>' + o.pts + '</b></td><td>' + o.t + '</td><td>' + o.f + '</td><td>' + o.s + '</td><td>' + o.q + '</td></tr>'; })) + '<div style="color:var(--mut);margin-top:6px">Fin / Semi / Quarter = number of times reached (a title also counts as a final).</div>' : '<div style="color:var(--mut)">No play-offs played yet. Play a season first.</div>';
  } else if (v === 'team') {
    var tl = [], tr0 = wcRoster(+$('wcSize').value);
    tr0.forEach(function (d, di) { d.forEach(function (p) { tl.push({ p: p, reg: di, e: W.elo && W.elo[p.key] != null ? W.elo[p.key] : 1500 }); }); });
    tl.sort(function (a, b) { return b.e - a.e; });
    if (!wc.gsel || !tl.some(function (x) { return x.p.key === wc.gsel; })) wc.gsel = tl[0] ? tl[0].p.key : null;
    var me = tl.filter(function (x) { return x.p.key === wc.gsel; })[0], rank = tl.indexOf(me) + 1, nm = me.p.name;
    h = '<select id="wcGT" style="width:100%;margin-bottom:8px">' + tl.map(function (x, i) { return '<option value="' + esc(x.p.key) + '"' + (x.p.key === wc.gsel ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(x.p.name) + ' (Elo ' + Math.round(x.e) + ')</option>'; }).join('') + '</select>';
    h += '<div style="padding:10px;border:1px solid var(--line);border-radius:10px;margin-bottom:8px"><div style="font-size:16px"><b>' + esc(nm) + '</b>' + wcTag(me.p) + ' <span style="color:var(--mut);font-size:12px">' + (me.p.kind === 'eigen' ? 'own team' : me.p.kind === 'built-in' ? 'built-in (fixed)' : 'city team') + '</span></div><div style="color:var(--mut);margin-top:2px">Division ' + (me.reg + 1) + ': ' + WC_REG[me.reg].n + '</div><div style="margin-top:4px">Elo <b>' + Math.round(me.e) + '</b> · rank ' + rank + ' of ' + tl.length + ' · ' + (me.p.key === 'bot' ? 'rule-based bot' : 'neural network') + '</div>';
    var tmx = me.p.key.indexOf('team:') === 0 ? teamById(me.p.key.slice(5)) : null;
    if (tmx) { var nn = +$('wcSize').value, cnt = { v: 0, m: 0, k: 0, g: 0, f: 0, w: 0, z: 0 }; (tmx.ml || []).forEach(function (e) { if (e.n === nn && cnt[e.k] != null) cnt[e.k]++; }); h += '<div style="color:var(--mut);margin-top:4px">' + tmx.gen + ' generations trained · own lessons (' + nn + ' vs ' + nn + '): ' + cnt.v + ' ball losses, ' + cnt.m + ' missed, ' + cnt.k + ' chances, ' + cnt.g + ' goals conceded, ' + cnt.f + ' block fouls, ' + cnt.w + ' good goals, ' + cnt.z + ' good blocks</div>'; }
    h += '</div>' + wcChartHtml((W.eh && W.eh[wc.gsel]) || [], nm);
    var hs2 = wcSeasons(), rows2 = [], titles = 0, finals = 0;
    hs2.forEach(function (s) {
      var pos = '', pts = '', rec = '', gd = '', div = '';
      if (s.tabs) s.tabs.forEach(function (t, di) { t.forEach(function (x, idx) { if (x[0] === wc.gsel) { pos = idx + 1; pts = x[2]; rec = x[3] + '-' + x[4] + '-' + x[5]; gd = (x[6] - x[7] > 0 ? '+' : '') + (x[6] - x[7]); div = di + 1; } }); });
      var res = pos !== '' ? 'no play-offs' : '-', stage = -1, lastRound = '';
      (s.playin || []).forEach(function (q) { if (q.a === nm || q.b === nm) { stage = 0; res = q.w === nm ? 'play-in won' : 'play-in lost'; } });
      (s.rounds || []).forEach(function (R, ri) { R.series.forEach(function (q) { if (q.a === nm || q.b === nm) { stage = ri + 1; lastRound = R.name; res = q.w === nm ? (ri === 3 ? '🏆 champion' : R.name.toLowerCase() + ' won') : (ri === 3 ? 'final lost' : R.name.toLowerCase() + ' lost'); } }); });
      if (s.champ && s.champ.name === nm) titles++;
      if (stage === 4) finals++;
      if (pos !== '' || stage >= 0) rows2.push('<tr><td>' + s.no + '</td><td>' + div + '</td><td>' + pos + '</td><td>' + pts + '</td><td>' + rec + '</td><td>' + gd + '</td><td>' + res + '</td></tr>');
    });
    h += '<div style="margin:10px 0 4px">Seasons · <b>' + titles + '</b> title' + (titles === 1 ? '' : 's') + ' · ' + finals + ' final' + (finals === 1 ? '' : 's') + '</div>' + (rows2.length ? tbl(['Ssn', 'Div', '#', 'Pts', 'W-D-L', '+/-', 'Result'], rows2.reverse()) : '<div style="color:var(--mut)">No saved seasons for this team yet.</div>');
  } else if (v === 'playin') {
    h = cur && cur.playin ? '<div style="color:var(--mut);margin-bottom:4px">16 teams: the 8 number 2s and 8 wildcards, distributed by division strength (within a division the highest-finishing teams from 3rd place down). Highest Elo against lowest Elo, best of 3.</div>' + cur.playin.map(wcSerLine).join('') : '<div style="color:var(--mut)">Play a season first.</div>';
  } else if (v === 'playoff') {
    h = cur && cur.rounds ? '<div style="color:var(--mut);margin-bottom:4px">Season ' + cur.no + '</div>' + wcRounds(cur.rounds, cur.playin) + '<div style="margin-top:10px;padding:10px;border:1px solid #f2c94c;border-radius:10px;font-size:15px">🏆 Champion: <b>' + esc(cur.champ.name) + '</b> <span style="color:var(--mut);font-size:12px">(' + WC_REG[cur.champ.reg].n + ')</span></div>' : '<div style="color:var(--mut)">Play a season first.</div>';
  } else if (v === 'hist') {
    var hs = wcSeasons().slice().reverse();
    var cols = 'display:grid;grid-template-columns:2.6em minmax(0,1fr) minmax(0,1fr) 3.4em;gap:6px;align-items:baseline;white-space:nowrap;cursor:pointer', ell = 'overflow:hidden;text-overflow:ellipsis';
    h = hs.length ? '<div style="' + cols.replace('cursor:pointer', 'color:var(--mut);font-size:11px;padding:0 0 4px 12px') + '"><span>#</span><span>Champion</span><span>Finalist</span><span style="text-align:right">Final</span></div>' + hs.map(function (s) {
      var fin = s.rounds && s.rounds.length ? s.rounds[s.rounds.length - 1].series[0] : null, champW = fin ? (fin.w === fin.a) : true, opp = fin ? (champW ? fin.b : fin.a) : '', sc = fin ? (champW ? fin.wa + '–' + fin.wb : fin.wb + '–' + fin.wa) : '';
      return '<details style="margin:0;border-top:1px solid var(--line)"><summary style="' + cols + ';padding:5px 0 5px 12px;position:relative;list-style:none"><span style="position:absolute;left:0;color:var(--mut)">▸</span><span>' + s.no + '</span><span style="' + ell + '"><b>' + esc(s.champ.name) + '</b></span><span style="' + ell + ';color:var(--mut)">' + esc(opp) + '</span><span style="text-align:right;font-variant-numeric:tabular-nums">' + sc + '</span></summary><div style="color:var(--mut);font-size:12px;padding:0 0 4px 12px">' + WC_REG[s.champ.reg].n + ' · ' + s.n + ' vs ' + s.n + '</div>' + wcRounds(s.rounds, s.playin) + '</details>';
    }).join('') : '<div style="color:var(--mut)">No saved seasons yet.</div>';
  }
  out.innerHTML = h;
}

async function wcTrainDiv() {
  var btn = $('wcTrGo');
  if (wzBusy) { if (wc.trn) { wzStop = true; wzHalt(); wzLog('○ Division training stopped.'); } return; }
  if (wc.busy || lg || poBusy || eloBusy) { $('wcMsg').textContent = 'Wait until the other task has finished.'; return; }
  var d = +$('wcTrDiv').value, mode = $('wcTrMode').value, rounds = $('wcTrRounds').value === 'inf' ? 1 : +$('wcTrRounds').value, inf = $('wcTrRounds').value === 'inf', tms = [], pass = 0, n = +$('size').value, ro = wcRoster(n)[d], list = [], skipped = [];
  ro.forEach(function (p) { if (p.key === 'bot' || p.kind === 'built-in') { skipped.push(p.name); return; } list.push(p); });
  if (!list.length) { $('wcMsg').textContent = 'No trainable teams in this division.'; return; }
  wc.trn = true; wzBusy = true; wzStop = false; wzBtns(); btn.textContent = 'Stop division training';
  wzLog('Division ' + (d + 1) + ' (' + WC_REG[d].n + '): ' + list.length + ' teams to train' + (skipped.length ? '; skipped (fixed): ' + skipped.join(', ') : '') + '.');
  try {
    do {
    if (inf) wzLog('Continuous: round ' + (pass + 1) + ' over the whole division.');
    for (var i = 0; i < list.length && !wzStop; i++) {
      var p = list[i], tm = tms[i] || (p.key.indexOf('team:') === 0 ? teamById(p.key.slice(5)) : null);
      if (!tm) tm = wcAdopt(p.key, true);
      if (!tm) continue;
      tms[i] = tm;
      $('trTeam').value = tm.id; $('trTeam').dispatchEvent(new Event('change'));
      wzLog('— Team ' + (i + 1) + '/' + list.length + ': ' + tm.name);
      for (var r = 0; r < rounds && !wzStop; r++) {
        var keys = []; if (!tm.brain) keys.push('school');
        if (mode === 'all') { keys.push('hoeken'); keys.push('verdedigen'); if (wzLeer(tm) >= 30) keys.push('fouten'); if (lesCount(n) >= 30) keys.push('wereld'); keys.push('evo'); }
        else if (mode === 'quick') { keys.push('hoeken'); keys.push('verdedigen'); }
        else { if (lesCount(n) >= 30) keys.push('wereld'); else { wzLog('Too few World League lessons.'); break; } }
        for (var k = 0; k < keys.length && !wzStop; k++) { wzCtx = { i: k + 1, n: keys.length, auto: true }; wzCtx.tag = 'Team ' + (i + 1) + '/' + list.length; var o = await wzStep(keys[k], tm); wzLog((wzStop ? '○ ' : '✓ ') + tm.name + ' · ' + WZ[keys[k]].t + ': ' + o); }
      }
      $('wcMsg').textContent = 'Division training' + (inf ? ' (continuous, round ' + (pass + 1) + ')' : '') + ': ' + (i + 1) + '/' + list.length + ' teams done.';
    }
    pass++;
    } while (inf && !wzStop);
  } catch (e) { wzLog('✗ Error: ' + (e && e.message ? e.message : e)); }
  wzHalt(); await wzIdle(function () { return !school && !mlTask && !cgTask && !dfTask && !running; });
  wzBusy = false; wzStop = false; wc.trn = false; btn.textContent = 'Train whole division'; wzBtns(); wcViews(); wcRender(); wzSync();
}
$('wcTrGo').onclick = wcTrainDiv;
(function () { var s = $('wcTrDiv'), h = '', i; for (i = 0; i < 8; i++) h += '<option value="' + i + '">Division ' + (i + 1) + ': ' + WC_REG[i].n + '</option>'; s.innerHTML = h; })();
$('wcGo').onclick = function () { wcSeason().then(lesInfo); };
$('wcOut').addEventListener('change', function (e) { if (e.target && e.target.id === 'wcGT') { wc.gsel = e.target.value; wcRender(); } });
$('mlWorld').onchange = function () { lesInfo(); wzSync(); };
$('wcLesClear').onclick = function () { if (wc.busy) return; lesSave({}); lesInfo(); wcProg(0, 'World League lessons learned cleared.'); };
lesInfo();
$('wcOut').addEventListener('click', function (e) { var gt = e.target.closest ? e.target.closest('[data-gt]') : null; if (gt) { e.preventDefault(); wc.gsel = gt.getAttribute('data-gt'); $('wcView').value = 'team'; wcRender(); return; } var b = e.target.closest ? e.target.closest('[data-adopt]') : null; if (!b || wc.busy || wzBusy || lg) return; wcAdopt(b.getAttribute('data-adopt')); });
$('wcView').onchange = wcRender;
$('wcWorld').onclick = function () { if (wc.busy) return; wcBuild(false); wc.cur = null; wcProg(0, 'Teams distributed over 8 divisions.'); wcViews(); wcRender(); wzSync(); };
$('wcNew').onclick = function () { if (wc.busy) return; var s0 = wc.world ? wc.world.season : 0; wc.world = { fillers: [], assign: {}, season: s0 }; wcBuild(false); wc.cur = null; wcProg(0, 'New world created (new cities and strengths).'); wcViews(); wcRender(); wzSync(); };
(function () { var has = teams.some(function (t) { return t.name === 'Amsterdam'; }); if (!has) { var a2 = teams.filter(function (t) { return t.name === 'Amsterdam 2'; })[0]; if (a2) { a2.name = 'Amsterdam'; saveTeams(); rebuildSelects(); } } })();
wc.world = wcLoad(); if (!wc.world || !wc.world.fillers) { wc.world = null; wcBuild(false); } else { var nb = wc.world.fillers.length; wc.world.fillers = wc.world.fillers.filter(function (f) { return ['moskou', 'sintpetersburg'].indexOf(wcNorm(f.name)) < 0; }); if (wc.world.fillers.length !== nb) wcBuild(false); } wcViews(); wcRender(); wzSync();

$('lgGo').onclick = function () {
  if (lg) { lg.stop = true; return; }
  if (eloBusy || poBusy || wzBusy || wc.busy) { $('lgMsg').textContent = 'Wait until the other task has finished.'; return; }
  var ps = lgParts();
  if (ps.length < 16) { $('lgMsg').textContent = 'No complete Elo ranking yet. First play a season in the World League.'; return; }
  $('lgMsg').textContent = 'Top 16 League: ' + ps.map(function (p) { return p.name + ' ' + Math.round(p.elo); }).join(', ');
  lgRun(ps);
};
rebuildLeague();
window.__G = G; window.__beginTurn = beginTurn; // voor tests
requestAnimationFrame(loop);
})();
