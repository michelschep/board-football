/* Table football 3v3 - kern: fysica, regels, neuraal netwerk, neuro-evolutie. Geen DOM. */
(function (root) {
'use strict';
var W = 800, H = 480, GW = 210, NET = 60, PR = 19, BR = 9, POST = 5, RIM = 30;
var MP = 3, MB = 2.2, VMAX = 700, DT = 1 / 90;
var DAMP_P = 2.3, DAMP_B = 1.3, FR_P = 45, FR_B = 24, MAXSIM = 7;
var GY0 = (H - GW) / 2, GY1 = (H + GW) / 2;
var POSTS = [[0, GY0], [0, GY1], [W, GY0], [W, GY1]];

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(r) { var u = 0; while (u === 0) u = r(); var v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ---------- Wedstrijd ---------- */
function Match(o) {
  o = o || {};
  this.rng = o.rng || Math.random;
  this.chaos = o.chaos == null ? 1 : o.chaos;
  this.turnsPer = o.turnsPer || 20;
  this.score = [0, 0]; this.done = [0, 0];
  this.over = false; this.goal = -1; this.touched = -1; this.lastBallTeam = -1; this.t = 0; this.lastFlick = -1;
  this.foul = false; this.ballHitOpp = false; this.flickTeam = -1; this.streakId = -1; this.streak = 0; this.reason = ''; this.mode = 'attack'; this.snap = null;
  this.st = [{ atk: 0, blk: 0, skip: 0, foul: 0, lost: 0, fa: 0, fb: 0, fk: 0, gl: 0, og: 0, keep: 0, miss: 0 }, { atk: 0, blk: 0, skip: 0, foul: 0, lost: 0, fa: 0, fb: 0, fk: 0, gl: 0, og: 0, keep: 0, miss: 0 }];
  this.team = o.firstTeam != null ? o.firstTeam : (this.rng() < 0.5 ? 0 : 1);
  this.n = o.n || 3; this.nb = 2 * this.n; this.P = [];
  for (var i = 0; i < this.nb; i++) this.P.push({ x: 0, y: 0, vx: 0, vy: 0, r: PR, m: MP, team: i < this.n ? 0 : 1, id: i });
  this.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: BR, m: MB, id: this.nb };
  this.B = this.P.concat([this.ball]);
  this.layout();
}
Match.prototype.layout = function () {
  var n = this.n, base = n === 10 ? [[0.06, 0.5], [0.17, 0.25], [0.17, 0.5], [0.17, 0.75], [0.29, 0.14], [0.29, 0.38], [0.29, 0.62], [0.29, 0.86], [0.41, 0.34], [0.41, 0.66]] : n === 5 ? [[0.09, 0.5], [0.25, 0.28], [0.25, 0.72], [0.40, 0.38], [0.40, 0.62]] : [[0.12, 0.5], [0.33, 0.3], [0.33, 0.7]], j = n === 10 ? 4 : 8, r = this.rng;
  for (var i = 0; i < n; i++) {
    var p = this.P[i], q = this.P[i + n];
    p.x = base[i][0] * W + (r() - .5) * 2 * j; p.y = base[i][1] * H + (r() - .5) * 2 * j;
    q.x = W - base[i][0] * W + (r() - .5) * 2 * j; q.y = base[i][1] * H + (r() - .5) * 2 * j;
    p.vx = p.vy = q.vx = q.vy = 0;
  }
  this.ball.x = W / 2; this.ball.y = H / 2; this.ball.vx = this.ball.vy = 0;
  this.goal = -1;
};
/* Flick: richting + kracht (0..1). Ruis neemt toe met kracht: harder = minder precies. */
Match.prototype.flick = function (i, angle, power) {
  var c = this.chaos, r = this.rng;
  var sa = c * (0.01 + 0.07 * power);
  var a = angle + gauss(r) * sa;
  var pw = clamp(power * (1 + gauss(r) * c * 0.03), 0.03, 1.05);
  var p = this.P[i];
  p.vx = Math.cos(a) * pw * VMAX; p.vy = Math.sin(a) * pw * VMAX;
  this.touched = -1; this.lastBallTeam = -1; this.t = 0; this.lastFlick = i; this.lastAngle = angle; this.lastPow = power; this.flickTeam = p.team; this.foul = false; this.ballHitOpp = false;
  return { angle: a, power: pw };
};
Match.prototype.step = function (dt) {
  var B = this.B, n = B.length, nb = this.nb, i, j, b, ball = this.ball;
  for (i = 0; i < n; i++) {
    b = B[i]; b.x += b.vx * dt; b.y += b.vy * dt;
    var s = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (s > 0) {
      var ns = s * Math.exp(-(i === nb ? DAMP_B : DAMP_P) * dt) - (i === nb ? FR_B : FR_P) * dt;
      if (ns < 3) { b.vx = 0; b.vy = 0; } else { var f = ns / s; b.vx *= f; b.vy *= f; }
    }
  }
  for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
    var a = B[i], c = B[j], dx = c.x - a.x, dy = c.y - a.y, rr = a.r + c.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) continue;
    var d = Math.sqrt(d2) || 0.0001, nx = dx / d, ny = dy / d, im1 = 1 / a.m, im2 = 1 / c.m, is = im1 + im2, ov = rr - d;
    a.x -= nx * ov * im1 / is; a.y -= ny * ov * im1 / is; c.x += nx * ov * im2 / is; c.y += ny * ov * im2 / is;
    var vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
    if (vn < 0) {
      var e = j === nb ? 0.7 : 0.55, jj = -(1 + e) * vn / is;
      a.vx -= jj * im1 * nx; a.vy -= jj * im1 * ny; c.vx += jj * im2 * nx; c.vy += jj * im2 * ny;
      if (j === nb) {
        this.lastBallTeam = a.team;
        if (a.id === this.lastFlick && this.touched < 0 && !this.foul) this.touched = a.team;
        else if (a.team !== this.flickTeam && this.touched >= 0) this.ballHitOpp = true;
      } else if ((a.id === this.lastFlick || c.id === this.lastFlick) && this.touched < 0) {
        var oth = a.id === this.lastFlick ? c : a;
        if (oth.team !== this.flickTeam) this.foul = true;
      }
    }
  }
  // doelpalen (statische cirkels)
  for (i = nb; i < n; i++) { /* alleen de bal botst tegen de palen; spelers lopen er langs */
    b = B[i];
    for (j = 0; j < 0; j++) { /* palen botsen niet meer: de bal kan er vrij langs */
      var px = POSTS[j][0], py = POSTS[j][1], ddx = b.x - px, ddy = b.y - py, rr2 = b.r + POST;
      var dd2 = ddx * ddx + ddy * ddy;
      if (dd2 < rr2 * rr2) {
        var dd = Math.sqrt(dd2) || 0.0001, ux = ddx / dd, uy = ddy / dd;
        b.x = px + ux * rr2; b.y = py + uy * rr2;
        var vv = b.vx * ux + b.vy * uy;
        if (vv < 0) { var ee = i === nb ? 0.7 : 0.3; b.vx -= (1 + ee) * vv * ux; b.vy -= (1 + ee) * vv * uy; }
      }
    }
  }
  // wanden spelers
  for (i = 0; i < nb; i++) { /* spelers mogen in de bruine rand (RIM px buiten het veld) en in het doel (net); de bal niet in de rand */
    b = B[i]; var pr = b.r, gy0 = GY0, gy1 = GY1, nearM = b.y > gy0 - pr && b.y < gy1 + pr;
    var lx = nearM ? pr - NET : pr - RIM, hx = nearM ? W + NET - pr : W + RIM - pr;
    if (b.x < lx) { b.x = lx; if (b.vx < 0) b.vx *= -0.35; }
    if (b.x > hx) { b.x = hx; if (b.vx > 0) b.vx *= -0.35; }
    if (b.y < pr - RIM) { b.y = pr - RIM; if (b.vy < 0) b.vy *= -0.35; }
    if (b.y > H + RIM - pr) { b.y = H + RIM - pr; if (b.vy > 0) b.vy *= -0.35; }
    /* zijwanden van het net: voorbij de doellijn blijft een speler in of buiten de doelmond */
    if (b.x < pr || b.x > W - pr) {
      if (b.y > gy0 - pr && b.y < gy0 + pr) { var ty0 = b.y < gy0 ? gy0 - pr : gy0 + pr; b.y = ty0; b.vy *= -0.35; }
      if (b.y > gy1 - pr && b.y < gy1 + pr) { var ty1 = b.y < gy1 ? gy1 - pr : gy1 + pr; b.y = ty1; b.vy *= -0.35; }
    }
    if (nearM && (b.x < pr - RIM || b.x > W + RIM - pr)) { /* diep in het net: alleen als echt in de doelmond */
      if (!(b.y >= gy0 + pr - 0.01 && b.y <= gy1 - pr + 0.01)) { if (b.x < 0) b.x = Math.max(b.x, pr - RIM); else b.x = Math.min(b.x, W + RIM - pr); }
    }
  }
  // wanden bal + doelmonden
  b = ball; var r = b.r, eW = 0.55;
  if (b.x < 0 || b.x > W) {
    // in het net
    if (b.y < GY0 + r) { b.y = GY0 + r; if (b.vy < 0) b.vy *= -0.4; }
    if (b.y > GY1 - r) { b.y = GY1 - r; if (b.vy > 0) b.vy *= -0.4; }
    if (b.x < -NET + r) { b.x = -NET + r; if (b.vx < 0) { b.vx = 0; b.vy *= 0.5; } }
    if (b.x > W + NET - r) { b.x = W + NET - r; if (b.vx > 0) { b.vx = 0; b.vy *= 0.5; } }
  } else {
    var inM = b.y > GY0 && b.y < GY1;
    if (b.y < r) { b.y = r; if (b.vy < 0) b.vy *= -eW; }
    if (b.y > H - r) { b.y = H - r; if (b.vy > 0) b.vy *= -eW; }
    if (!inM) {
      if (b.x < r) { b.x = r; if (b.vx < 0) b.vx *= -eW; }
      if (b.x > W - r) { b.x = W - r; if (b.vx > 0) b.vx *= -eW; }
    }
  }
  if (this.goal < 0) {
    if (ball.x < -BR) this.goal = 1; else if (ball.x > W + BR) this.goal = 0;
    if (this.goal >= 0) { /* bal rolt na het doelpunt nog een stuk het net in */
      var gdx = this.goal === 1 ? -1 : 1, gsp = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      if (ball.vx * gdx < 20) { ball.vx = gdx * 60; ball.vy *= 0.3; }
      else if (gsp < 60) { var gf = 60 / gsp; ball.vx *= gf; ball.vy *= gf; }
    }
  }
};
Match.prototype.settled = function () {
  for (var i = 0; i < this.B.length; i++) { var b = this.B[i]; if (b.vx !== 0 || b.vy !== 0) return false; }
  return true;
};
Match.prototype.simulate = function () {
  this.t = 0;
  for (;;) {
    this.step(DT); this.t += DT;
    if (this.goal >= 0 || this.t > MAXSIM) break;
    if (this.t > 0.12 && this.settled()) break;
  }
};
/* Subbuteo-balbezit: je blijft aan zet zolang je geflickte speler de bal raakt en de bal daarna geen tegenstander raakt.
   Bezit gaat over bij: missed, bal raakt tegenstander, overtreding (tegenstander geraakt vóór de bal) of doelpunt.
   Dezelfde speler mag maximaal 3 flicks achter elkaar. */
Match.prototype.blocked = function (i) { return i === this.streakId && this.streak >= 3; };
Match.prototype.endTurn = function () {
  var t = this.team, g = this.goal, next;
  this.done[t]++; this.st[t].atk++;
  if (g >= 0) { this.score[g]++; this.layout(); next = 1 - g; this.reason = 'goal'; }
  else if (this.foul) { next = 1 - t; this.reason = 'foul'; this.st[t].foul++; this.st[t].fa++; }
  else if (this.touched !== t) { next = 1 - t; this.reason = 'miss'; this.st[t].miss++; }
  else if (this.ballHitOpp) { next = 1 - t; this.reason = 'opp'; }
  else { next = t; this.reason = 'keep'; }
  if (next !== t && g < 0) this.st[t].lost++;
  if (g >= 0) { var con = 1 - g, lt = this.lastBallTeam >= 0 ? this.lastBallTeam : t; /* eigen doelpunt = laatste baltoucher is de ploeg die dit doel verdedigt */ if (lt === con || this.flickTeam === con) this.st[con].og++; else this.st[g].gl++; } else if (next === t) this.st[t].keep++;
  if (next === t) { if (this.lastFlick === this.streakId) this.streak++; else { this.streakId = this.lastFlick; this.streak = 1; } }
  else { this.streakId = -1; this.streak = 0; }
  this.team = next;
  if (this.done[0] + this.done[1] >= 2 * this.turnsPer) this.over = true;
  this.mode = (this.reason === 'keep' && !this.over) ? 'block' : 'attack';
  return g;
};
/* Blokflick: na elke aanvalsflick waarna de aanvaller bezit houdt, mag de verdediger één eigen speler flicken.
   Die mag de bal en de aanvallers niet raken en niet verschuiven; anders wordt het blok teruggedraaid (overtreding). */
Match.prototype.flickBlock = function (i, angle, power) {
  this.snap = this.B.map(function (b) { return [b.x, b.y]; });
  return this.flick(i, angle, power);
};
Match.prototype.endBlock = function () {
  var hitAtk = !!this.foul, hitBall = this.touched >= 0, B = this.B, k, ai = this.team === 0 ? 0 : this.n;
  if (this.snap) {
    var mv = function (b, s) { return Math.abs(b.x - s[0]) + Math.abs(b.y - s[1]) > 0.8; };
    if (mv(this.ball, this.snap[this.nb])) hitBall = true;
    for (k = 0; k < this.n; k++) if (mv(B[ai + k], this.snap[ai + k])) hitAtk = true;
    var bad0 = hitAtk || hitBall;
    if (bad0) for (k = 0; k < B.length; k++) { B[k].x = this.snap[k][0]; B[k].y = this.snap[k][1]; B[k].vx = 0; B[k].vy = 0; }
  }
  var bad = hitAtk || hitBall, df = this.st[1 - this.team]; df.blk++; if (bad) { df.foul++; if (hitBall) df.fb++; else df.fk++; }
  this.snap = null; this.mode = 'attack'; this.reason = bad ? 'blockfoul' : 'block';
  return !bad;
};
Match.prototype.skipBlock = function () { this.st[1 - this.team].skip++; this.snap = null; this.mode = 'attack'; this.reason = 'noblock'; };

/* ---------- Brein (neuraal netwerk) ---------- */
var NIN = 20, NH = 16, NOUT = 5, NW = NIN * NH + NH + NOUT * NH + NOUT, OLD_NW = 19 * 16 + 16 + 4 * 16 + 4;
function Brain(w) {
  this.w = w || Brain.randomWeights(Math.random, 0.6);
  this.h = new Float64Array(NH); this.o = new Float64Array(NOUT); this.inp = new Float64Array(NIN);
}
Brain.randomWeights = function (rng, s) { var w = new Float64Array(NW); for (var i = 0; i < NW; i++) w[i] = gauss(rng) * s; w[NW - 1] = 1; return w; };
/* Oude brein (19 inputs, 4 outputs, alleen aanval) -> nieuw formaat; blok-invoer 0, blok-uitgang "sla over". */
Brain.upgrade = function (old) {
  if (old.length === NW) return Float64Array.from(old);
  var w = new Float64Array(NW), j, i, q;
  for (j = 0; j < NH; j++) { for (i = 0; i < 19; i++) w[j * NIN + i] = old[j * 19 + i]; w[j * NIN + 19] = 0; }
  var o1 = 19 * NH, n1 = NIN * NH;
  for (j = 0; j < NH; j++) w[n1 + j] = old[o1 + j];
  var o2 = 19 * NH + NH, n2 = NIN * NH + NH;
  for (q = 0; q < 4; q++) for (j = 0; j < NH; j++) w[n2 + q * NH + j] = old[o2 + q * NH + j];
  for (j = 0; j < NH; j++) w[n2 + 4 * NH + j] = 0;
  for (q = 0; q < 4; q++) w[n2 + NOUT * NH + q] = old[o2 + 4 * NH + q];
  w[n2 + NOUT * NH + 4] = 1;
  return w;
};
Brain.prototype.forward = function () {
  var w = this.w, x = this.inp, h = this.h, o = this.o, i, j, q, s;
  for (j = 0; j < NH; j++) { s = w[NIN * NH + j]; var b = j * NIN; for (i = 0; i < NIN; i++) s += w[b + i] * x[i]; h[j] = Math.tanh(s); }
  var off = NIN * NH + NH;
  for (q = 0; q < NOUT; q++) { s = w[off + NOUT * NH + q]; for (j = 0; j < NH; j++) s += w[off + q * NH + j] * h[j]; o[q] = s; }
};
/* Invoer per kandidaat-speler. Gespiegeld frame: de actieve ploeg valt altijd naar rechts aan, dus één brein speelt beide kanten.
   mode-invoer: 0 = aanvalsflick, 1 = blokflick (dan zijn de kandidaten de verdedigers). */
Brain.features = function (m, team, blk) {
  var mir = team === 1, P = m.P, ball = m.ball, nn = m.n, sg = mir ? -1 : 1;
  var bxn = (mir ? W - ball.x : ball.x) / W * 2 - 1, byn = ball.y / H * 2 - 1;
  var gx = team === 0 ? W : 0, gdx = gx - ball.x, gdy = H / 2 - ball.y, gl = Math.sqrt(gdx * gdx + gdy * gdy) || 1;
  var ux = gdx / gl, uy = gdy / gl;
  var oi = team === 0 ? nn : 0, mi = team === 0 ? 0 : nn, k, q;
  var nbd = 1e9, onbx = 0, onby = 0;
  for (q = 0; q < nn; q++) {
    var op = P[oi + q], d = (op.x - ball.x) * (op.x - ball.x) + (op.y - ball.y) * (op.y - ball.y);
    if (d < nbd) { nbd = d; onbx = ((mir ? W - op.x : op.x) / W * 2 - 1) - bxn; onby = (op.y / H * 2 - 1) - byn; }
  }
  var cands = [];
  for (k = 0; k < nn; k++) {
    var c = P[mi + k], cx = (mir ? W - c.x : c.x) / W * 2 - 1, cy = c.y / H * 2 - 1, inp = new Float64Array(NIN);
    var ncd = 1e9, ocx = 0, ocy = 0;
    for (q = 0; q < nn; q++) {
      var op2 = P[oi + q], dd = (op2.x - c.x) * (op2.x - c.x) + (op2.y - c.y) * (op2.y - c.y);
      if (dd < ncd) { ncd = dd; ocx = ((mir ? W - op2.x : op2.x) / W * 2 - 1) - cx; ocy = (op2.y / H * 2 - 1) - cy; }
    }
    var vx = ball.x - c.x, vy = ball.y - c.y, vl = Math.sqrt(vx * vx + vy * vy) || 1; vx /= vl; vy /= vl;
    inp[0] = cx; inp[1] = cy; inp[2] = bxn; inp[3] = byn; inp[4] = bxn - cx; inp[5] = byn - cy;
    inp[6] = vl / W; inp[7] = 1 - bxn; inp[8] = -byn; inp[9] = bxn + 1; inp[10] = onbx; inp[11] = onby; inp[12] = ocx; inp[13] = ocy;
    inp[14] = ux * sg; inp[15] = uy; inp[16] = vx * sg; inp[17] = vy; inp[18] = vx * ux + vy * uy; inp[19] = blk ? 1 : 0;
    cands.push({ id: mi + k, inp: inp });
  }
  return { cands: cands, ux: ux, uy: uy, px: mir ? uy : -uy, py: mir ? -ux : ux };
};
/* Geeft {i, angle, power} of, bij een blokflick waarbij het netwerk besluit niet te blokken, null. */
Brain.prototype.decide = function (m, team) {
  var blk = m.mode === 'block', F = Brain.features(m, team, blk), ball = m.ball, o = this.o;
  var best = -1e9, bi = -1, bo1 = 0, bo2 = 0, bo3 = 0, bo4 = 0, k;
  for (k = 0; k < F.cands.length; k++) {
    var cd = F.cands[k];
    if (!blk && m.blocked(cd.id)) continue;
    this.inp.set(cd.inp); this.forward();
    if (o[0] > best) { best = o[0]; bi = cd.id; bo1 = o[1]; bo2 = o[2]; bo3 = o[3]; bo4 = o[4]; }
  }
  if (blk && bo4 > 0) return null;
  var c2 = m.P[bi], ta = Math.tanh(bo1) * 170, tb = Math.tanh(bo2) * 170;
  var tx = ball.x + F.ux * ta + F.px * tb, ty = ball.y + F.uy * ta + F.py * tb;
  return { i: bi, angle: Math.atan2(ty - c2.y, tx - c2.x), power: 0.12 + 0.88 / (1 + Math.exp(-bo3)) };
};
Brain.prototype.clone = function () { return new Brain(new Float64Array(this.w)); };
Brain.prototype.toJSON = function () { return Array.prototype.map.call(this.w, function (v) { return Math.round(v * 1000) / 1000; }); };
Brain.fromArray = function (a) { return new Brain(Brain.upgrade(a)); };

/* Simpele heuristiek-bot: kiest de speler die het best achter de bal staat en schiet op doel. */
var SimpleBot = {
  decide: function (m, team, rng) {
    rng = rng || Math.random;
    var gx = team === 0 ? W : 0, ball = m.ball, mi = team === 0 ? 0 : m.n, P = m.P;
    var ty = H / 2 + (rng() - .5) * GW * 0.6, dx = gx - ball.x, dy = ty - ball.y, dl = Math.sqrt(dx * dx + dy * dy), ux = dx / dl, uy = dy / dl;
    var bestS = -1e9, bi = mi, bcos = 0, bl = 0, bvx = 0, bvy = 0;
    for (var k = 0; k < m.n; k++) {
      if (m.blocked(mi + k)) continue;
      var c = P[mi + k], bx = ball.x - c.x, by = ball.y - c.y, l = Math.sqrt(bx * bx + by * by) || 1, vx = bx / l, vy = by / l;
      var cs = vx * ux + vy * uy, sc = cs * 2 - l / W;
      if (sc > bestS) { bestS = sc; bi = mi + k; bcos = cs; bl = l; bvx = vx; bvy = vy; }
    }
    var c0 = P[bi];
    if (bcos > 0.9) return { i: bi, angle: Math.atan2(bvy, bvx), power: clamp(0.55 + bl / 600, 0.6, 1) };
    var tx = ball.x - ux * (PR + BR + 16), tyy = ball.y - uy * (PR + BR + 16);
    var ex = tx - c0.x, ey = ty === 0 ? 0 : tyy - c0.y, el = Math.sqrt(ex * ex + ey * ey);
    return { i: bi, angle: Math.atan2(ey, ex), power: clamp(el / 230, 0.12, 0.85) };
  }
};

/* Heuristiek voor de blokflick (voor alle AI-teams): zet een speler op de lijn bal -> eigen doel. */
function segDist(px, py, ax, ay, bx, by) {
  var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return Math.sqrt((px - ax - t * dx) * (px - ax - t * dx) + (py - ay - t * dy) * (py - ay - t * dy));
}
function blockDecide(m, dt) {
  var n = m.n, P = m.P, ball = m.ball, mi = dt === 0 ? 0 : n, ai = dt === 0 ? n : 0, gx = dt === 0 ? 0 : W;
  var ux = gx - ball.x, uy = H / 2 - ball.y, ul = Math.sqrt(ux * ux + uy * uy) || 1;
  if (ul > 0.7 * W) return null;
  ux /= ul; uy /= ul;
  var D = Math.min(78, ul * 0.6 + 20), tx = clamp(ball.x + ux * D, PR + 2, W - PR - 2), ty = clamp(ball.y + uy * D, PR + 2, H - PR - 2);
  var best = null, bc = 1e9, k, q, f;
  for (k = 0; k < n; k++) {
    f = P[mi + k]; var c = Math.sqrt((f.x - tx) * (f.x - tx) + (f.y - ty) * (f.y - ty));
    if (c < 26) return null;
  }
  for (k = 0; k < n; k++) {
    f = P[mi + k]; var cost = Math.sqrt((f.x - tx) * (f.x - tx) + (f.y - ty) * (f.y - ty));
    if (cost > 300 || cost >= bc) continue;
    var ok = segDist(ball.x, ball.y, f.x, f.y, tx, ty) > PR + BR + 5 && Math.sqrt((tx - ball.x) * (tx - ball.x) + (ty - ball.y) * (ty - ball.y)) > PR + BR + 8;
    for (q = 0; q < n && ok; q++) { var a = P[ai + q]; if (segDist(a.x, a.y, f.x, f.y, tx, ty) < 2 * PR + 5) ok = false; }
    if (ok) { bc = cost; best = f; }
  }
  if (!best) return null;
  return { i: best.id, angle: Math.atan2(ty - best.y, tx - best.x), power: clamp((bc + 10) / 300, 0.1, 0.95), tx: tx, ty: ty };
}

/* Hoe open is het doel vanaf de bal? (9 stralen naar de doelmond, geblokkeerd door een verdediger) */
function openness(m, att) {
  var gx = att === 0 ? W : 0, n = m.n, di = att === 0 ? n : 0, ball = m.ball, open = 0, s, k;
  for (s = 0; s < 9; s++) {
    var ty = GY0 + 6 + (GY1 - GY0 - 12) * s / 8, bl = false;
    for (k = 0; k < n && !bl; k++) { var f = m.P[di + k]; if (segDist(f.x, f.y, ball.x, ball.y, gx, ty) < PR + BR - 2) bl = true; }
    if (!bl) open++;
  }
  return open / 9;
}

/* ---------- Training ---------- */
function playMatch(bA, bB, o) {
  o = o || {};
  var rng = o.rng || Math.random;
  var m = new Match({ rng: rng, chaos: o.chaos == null ? 1 : o.chaos, turnsPer: o.turns || 10, firstTeam: o.firstTeam, n: o.n });
  if (o.setup) o.setup(m);
  var touch = [0, 0], adv = [0, 0], nt = [0, 0], fouls = [0, 0], bgain = [0, 0], bfoul = [0, 0], shot = [0, 0], slide = [0, 0], guard = 0;
  var ot = false, otN = 0, lim = o.sudden ? 5000 : 1800;
  while (guard++ < lim) {
    if (m.over) { if (o.sudden && m.score[0] === m.score[1]) { m.over = false; m.turnsPer += 100; ot = true; } else break; }
    if (ot) { if (m.score[0] !== m.score[1]) break; otN++; if (otN > 250) m.chaos = Math.max(m.chaos, 2); if (otN > 700) m.chaos = Math.max(m.chaos, 3); } /* sudden death: eerste doelpunt beslist; bij een patstelling loopt de ruis op */
    if (m.mode === 'block') {
      var dtm = 1 - m.team, bbr = dtm === 0 ? bA : bB;
      if (o.rec) o.rec.before(m);
      var bd = bbr === SimpleBot ? blockDecide(m, dtm) : bbr.decide(m, dtm, rng);
      if (bd) {
        var o0 = openness(m, m.team);
        m.flickBlock(bd.i, bd.angle, bd.power); m.simulate();
        if (m.endBlock()) bgain[dtm] += (o0 - openness(m, m.team)) - 0.05; else bfoul[dtm]++;
      } else m.skipBlock();
      if (o.rec) o.rec.after(m, -1);
      continue;
    }
    var tm = m.team, br = tm === 0 ? bA : bB, d = br.decide(m, tm, rng);
    if (o.rec) o.rec.before(m);
    var gxx = tm === 0 ? W : 0, pre = (tm === 0 ? m.ball.x : W - m.ball.x) / W, opn = pre > 0.55 ? openness(m, tm) : 0, dg0 = Math.hypot(gxx - m.ball.x, H / 2 - m.ball.y);
    var pp = m.P[d.i], px0 = pp.x, py0 = pp.y;
    m.flick(d.i, d.angle, d.power); m.simulate();
    slide[tm] += Math.hypot(pp.x - px0, pp.y - py0) / W;
    if (opn >= 0.3) shot[tm] += m.goal === tm ? 1 : Math.max(0, (dg0 - Math.hypot(gxx - m.ball.x, H / 2 - m.ball.y)) / W);
    if (m.touched === tm) touch[tm]++;
    if (m.foul) fouls[tm]++;
    var a = (tm === 0 ? m.ball.x : W - m.ball.x) / W * 2 - 1;
    adv[tm] += clamp(a, -1, 1); nt[tm]++;
    var gl9 = m.endTurn();
    if (o.rec) o.rec.after(m, gl9);
  }
  return { ot: ot, score: m.score.slice(), touch: touch, adv: adv, nt: nt, fouls: fouls, bgain: bgain, bfoul: bfoul, shot: shot, slide: slide };
}
function fitnessOf(r, s) {
  var gd = r.score[s] - r.score[1 - s], n = Math.max(1, r.nt[s]);
  return 3 * gd + (gd > 0 ? 2 : gd === 0 ? 0.5 : 0) + 0.8 * r.adv[s] / n + 0.5 * r.touch[s] / n - 0.6 * r.fouls[s] / n + 2 * r.bgain[s] / n - 0.6 * r.bfoul[s] / n + 1.5 * r.shot[s] / n - 1.5 * r.slide[s] / n;
}

/* ---------- nieuwe aanpak: het team leert zelf welke subdoelen bijdragen aan winst ---------- */
var WNAMES = ['territory gain', 'ball contact', 'fouls', 'block gain', 'block fouls', 'shooting at goal', 'lots of movement'];
var WPRIOR = [0.8, 0.5, -0.6, 2, -0.6, 1.5, -1.5], WSIGN = [1, 1, -1, 1, -1, 1, -1];
function winFeat(r, s) { var n = Math.max(1, r.nt[s]); return [r.adv[s] / n, r.touch[s] / n, r.fouls[s] / n, r.bgain[s] / n, r.bfoul[s] / n, r.shot[s] / n, r.slide[s] / n]; }
/* resultaat telt altijd volledig; de subdoelen tellen mee met gewicht a (loopt terug naar 0) */
function fitnessWin(r, s, w, a) {
  var gd = r.score[s] - r.score[1 - s], f = winFeat(r, s), sub = 0, j;
  for (j = 0; j < f.length; j++) sub += w[j] * f[j];
  return 3 * gd + (gd > 0 ? 2 : gd === 0 ? 0.5 : 0) + a * sub;
}
/* regressie (ridge) van doelsaldo op de subdoelen; wat niet helpt om te winnen krijgt gewicht 0 */
function learnWeights(recs) {
  var N = recs.length, K = WPRIOR.length, j, k, i;
  if (N < 60) return { w: WPRIOR.slice(), rho: 0 };
  var mu = new Array(K).fill(0), sd = new Array(K).fill(0), ym = 0;
  for (i = 0; i < N; i++) { ym += recs[i].g; for (j = 0; j < K; j++) mu[j] += recs[i].f[j]; }
  ym /= N; for (j = 0; j < K; j++) mu[j] /= N;
  for (i = 0; i < N; i++) for (j = 0; j < K; j++) sd[j] += Math.pow(recs[i].f[j] - mu[j], 2);
  for (j = 0; j < K; j++) sd[j] = Math.sqrt(sd[j] / N);
  var A = [], b = new Array(K).fill(0);
  for (j = 0; j < K; j++) { A.push(new Array(K).fill(0)); }
  for (i = 0; i < N; i++) {
    var z = []; for (j = 0; j < K; j++) z.push(sd[j] > 1e-9 ? (recs[i].f[j] - mu[j]) / sd[j] : 0);
    for (j = 0; j < K; j++) { b[j] += z[j] * (recs[i].g - ym); for (k = 0; k < K; k++) A[j][k] += z[j] * z[k]; }
  }
  for (j = 0; j < K; j++) A[j][j] += N * 0.1;
  for (i = 0; i < K; i++) { // Gauss-eliminatie
    var piv = A[i][i]; for (k = i + 1; k < K; k++) { var fct = A[k][i] / piv; for (j = i; j < K; j++) A[k][j] -= fct * A[i][j]; b[k] -= fct * b[i]; }
  }
  var beta = new Array(K).fill(0);
  for (i = K - 1; i >= 0; i--) { var sm = b[i]; for (j = i + 1; j < K; j++) sm -= A[i][j] * beta[j]; beta[i] = sm / A[i][i]; }
  var rho = Math.min(1, N / 1500), w = [];
  for (j = 0; j < K; j++) {
    var wr = sd[j] > 1e-9 ? 3 * beta[j] / sd[j] : 0;
    if (wr * WSIGN[j] < 0) wr = 0;
    wr = clamp(wr, -4 * Math.abs(WPRIOR[j]), 4 * Math.abs(WPRIOR[j]));
    w.push((1 - rho) * WPRIOR[j] + rho * wr);
  }
  return { w: w, rho: rho };
}

/* ---------- scenario's: korte standaardsituaties, genoom is altijd team 0 (valt aan naar rechts) ---------- */
var BASIC = ['basic_close', 'basic_mid', 'basic_far', 'basic_side', 'basic_angle', 'basic_turn'];
var KINDS = BASIC.concat(['finish', 'build', 'duel', 'defend', 'setpiece', 'shoot_open', 'shoot_keeper', 'shoot_angle', 'shoot_long', 'counter', 'corner', 'clear']);
var SC_TURNS = { corners: 2, basic_angle: 2, basic_close: 2, basic_mid: 2, basic_far: 2, basic_side: 2, basic_turn: 2, finish: 3, build: 4, duel: 3, defend: 4, setpiece: 3, shoot_open: 2, shoot_keeper: 2, shoot_angle: 2, shoot_long: 2, counter: 3, corner: 3, clear: 3 };
function scenarioSetup(kind, rng) {
  return function (m) {
    if (kind === 'corners') { var cm = Corners.make(m.n, Math.floor(rng() * Corners.N), rng, 4, m.chaos); for (var ci = 0; ci < m.P.length; ci++) { m.P[ci].x = cm.P[ci].x; m.P[ci].y = cm.P[ci].y; m.P[ci].vx = m.P[ci].vy = 0; } m.ball.x = cm.ball.x; m.ball.y = cm.ball.y; m.ball.vx = m.ball.vy = 0; m.goal = -1; m.team = 0; return; }
    var n = m.n, P = m.P, ball = m.ball, r = rng, i, ours = P.slice(0, n), opps = P.slice(n, 2 * n);
    function put(p, x, y) { p.x = x; p.y = y; p.vx = p.vy = 0; }
    function rnd(a, b) { return a + (b - a) * r(); }
    ball.vx = ball.vy = 0; m.goal = -1;
    var bx, by;
    for (i = 0; i < n; i++) { put(ours[i], rnd(0.2, 0.5) * W, rnd(0.12, 0.88) * H); put(opps[i], rnd(0.5, 0.8) * W, rnd(0.12, 0.88) * H); }
    if (kind === 'finish') {
      bx = rnd(0.68, 0.88) * W; by = rnd(0.2, 0.8) * H;
      put(ours[0], bx - 55, by + rnd(-20, 20)); put(opps[n - 1], W - 40, H / 2 + rnd(-30, 30));
      for (i = 0; i < n - 1; i++) put(opps[i], rnd(0.62, 0.92) * W, rnd(0.12, 0.88) * H);
    } else if (kind === 'build') {
      bx = rnd(0.12, 0.37) * W; by = rnd(0.2, 0.8) * H;
      put(ours[0], bx - 45, by + rnd(-20, 20));
      for (i = 0; i < n; i++) put(opps[i], rnd(0.5, 0.9) * W, rnd(0.12, 0.88) * H);
    } else if (kind === 'duel') {
      bx = rnd(0.35, 0.65) * W; by = rnd(0.25, 0.75) * H;
      put(ours[0], bx - 40, by + rnd(-15, 15)); put(opps[0], bx + 40, by + rnd(-15, 15));
      for (i = 1; i < n; i++) { put(ours[i], rnd(0.08, 0.3) * W, rnd(0.12, 0.88) * H); put(opps[i], rnd(0.7, 0.92) * W, rnd(0.12, 0.88) * H); }
    } else if (kind === 'defend') {
      bx = rnd(0.12, 0.42) * W; by = rnd(0.2, 0.8) * H;
      put(opps[0], bx + 45, by + rnd(-20, 20));
      for (i = 1; i < n; i++) put(opps[i], rnd(0.3, 0.65) * W, rnd(0.12, 0.88) * H);
      put(ours[0], 0.06 * W + 20, H / 2 + rnd(-30, 30));
      for (i = 1; i < n; i++) put(ours[i], rnd(0.1, 0.35) * W, rnd(0.12, 0.88) * H);
      m.team = 1;
    } else if (kind.indexOf('basic') === 0) {
      if (kind === 'basic_close') { bx = rnd(0.84, 0.92) * W; by = rnd(0.3, 0.7) * H; }
      else if (kind === 'basic_mid') { bx = rnd(0.65, 0.82) * W; by = rnd(0.2, 0.8) * H; }
      else if (kind === 'basic_far') { bx = rnd(0.4, 0.65) * W; by = rnd(0.2, 0.8) * H; }
      else if (kind === 'basic_side') { bx = rnd(0.7, 0.88) * W; by = r() < 0.5 ? rnd(0.1, 0.25) * H : rnd(0.75, 0.9) * H; }
      else if (kind === 'basic_angle') { bx = rnd(0.6, 0.85) * W; by = rnd(0.15, 0.85) * H; }
      else { bx = rnd(0.6, 0.85) * W; by = rnd(0.25, 0.75) * H; }
      if (kind === 'basic_turn') { var ang = rnd(0, 6.283); put(ours[0], bx + Math.cos(ang) * 60, by + Math.sin(ang) * 60); }
      else {
        var ux0 = W - bx, uy0 = H / 2 - by, ul = Math.sqrt(ux0 * ux0 + uy0 * uy0) || 1, th = (kind === 'basic_angle' ? (r() < 0.5 ? -1 : 1) * rnd(0.45, 0.95) : rnd(-0.17, 0.17)), cs = Math.cos(th), sn = Math.sin(th), dd = rnd(42, 56);
        put(ours[0], bx - (ux0 / ul * cs - uy0 / ul * sn) * dd, by - (ux0 / ul * sn + uy0 / ul * cs) * dd);
      }
      for (i = 1; i < n; i++) put(ours[i], rnd(0.2, 0.45) * W, rnd(0.12, 0.88) * H);
      for (i = 0; i < n; i++) put(opps[i], rnd(0.03, 0.2) * W, (0.12 + 0.76 * (i + 0.5) / n) * H);
    } else if (kind === 'shoot_open' || kind === 'shoot_keeper' || kind === 'shoot_angle' || kind === 'shoot_long') {
      if (kind === 'shoot_open') { bx = rnd(0.55, 0.82) * W; by = rnd(0.2, 0.8) * H; }
      else if (kind === 'shoot_keeper') { bx = rnd(0.6, 0.85) * W; by = rnd(0.2, 0.8) * H; }
      else if (kind === 'shoot_angle') { bx = rnd(0.78, 0.9) * W; by = r() < 0.5 ? rnd(0.1, 0.25) * H : rnd(0.75, 0.9) * H; }
      else { bx = rnd(0.4, 0.55) * W; by = rnd(0.2, 0.8) * H; }
      put(ours[0], bx - 45, by + rnd(-20, 20));
      for (i = 0; i < n; i++) put(opps[i], rnd(0.2, 0.45) * W, rnd(0.12, 0.88) * H);
      if (kind !== 'shoot_open' && kind !== 'shoot_long') put(opps[n - 1], W - 40, H / 2 + rnd(-35, 35));
      if (kind === 'shoot_long') put(opps[0], bx + 130, H / 2 + rnd(-60, 60));
    } else if (kind === 'counter') {
      bx = rnd(0.4, 0.6) * W; by = rnd(0.25, 0.75) * H;
      put(ours[0], bx - 45, by + rnd(-15, 15)); if (n > 1) put(ours[1], bx + 90, by + rnd(-120, 120));
      put(opps[0], 0.8 * W, H / 2 + rnd(-80, 80)); put(opps[n - 1], W - 40, H / 2 + rnd(-30, 30));
      for (i = 1; i < n - 1; i++) put(opps[i], rnd(0.3, 0.5) * W, rnd(0.12, 0.88) * H);
    } else if (kind === 'corner') {
      bx = W - 36; by = r() < 0.5 ? 38 : H - 38;
      put(ours[0], bx - 50, by + (by < H / 2 ? 12 : -12));
      for (i = 1; i < n; i++) put(ours[i], rnd(0.8, 0.93) * W, rnd(0.3, 0.7) * H);
      put(opps[n - 1], W - 40, H / 2 + rnd(-25, 25));
      for (i = 0; i < n - 1; i++) put(opps[i], rnd(0.82, 0.94) * W, rnd(0.25, 0.75) * H);
    } else if (kind === 'clear') {
      bx = rnd(0.12, 0.22) * W; by = rnd(0.2, 0.8) * H;
      put(ours[0], bx - 38, by + rnd(-15, 15));
      for (i = 0; i < n; i++) put(opps[i], rnd(0.28, 0.45) * W, rnd(0.12, 0.88) * H);
    } else {
      bx = rnd(0.55, 0.78) * W; by = rnd(0.15, 0.85) * H;
      put(ours[0], bx - 45, by + (H / 2 - by) * 0.1);
      var wy = by + (H / 2 - by) * 0.3;
      put(opps[0], bx + 75, wy - 26); put(opps[1], bx + 75, wy + 26);
      put(opps[n - 1], W - 40, H / 2 + rnd(-30, 30));
      for (i = 2; i < n - 1; i++) put(opps[i], rnd(0.6, 0.92) * W, rnd(0.12, 0.88) * H);
    }
    if (kind !== 'defend') m.team = 0;
    ball.x = bx; ball.y = by;
    var all = P.concat([ball]), it, a, b2, dx, dy, d, min, push;
    for (it = 0; it < 60; it++) {
      for (a = 0; a < all.length; a++) for (b2 = a + 1; b2 < all.length; b2++) {
        dx = all[b2].x - all[a].x; dy = all[b2].y - all[a].y; d = Math.sqrt(dx * dx + dy * dy) || 0.01; min = all[a].r + all[b2].r + 3;
        if (d < min) { push = (min - d) / 2; dx /= d; dy /= d; all[a].x -= dx * push; all[a].y -= dy * push; all[b2].x += dx * push; all[b2].y += dy * push; }
      }
      for (a = 0; a < all.length; a++) { all[a].x = clamp(all[a].x, all[a].r + 2, W - all[a].r - 2); all[a].y = clamp(all[a].y, all[a].r + 2, H - all[a].r - 2); }
    }
  };
}
function scenarioFit(kind, r) {
  var gd = r.score[0] - r.score[1], n = Math.max(1, r.nt[0]), adv = r.adv[0] / n, tc = r.touch[0] / n, fl = r.fouls[0] / n + 1.5 * r.slide[0] / n;
  if (kind === 'finish') return 4 * gd + 0.5 * adv + 0.5 * tc - 0.6 * fl;
  if (kind === 'build') return 1.5 * gd + 1.5 * adv + 0.5 * tc - 0.8 * fl;
  if (kind === 'duel') return 3 * gd + adv + tc - 0.6 * fl;
  if (kind === 'defend') return 4 * gd + 3 * r.bgain[0] - r.bfoul[0] + 0.5 * adv;
  if (kind.indexOf('shoot') === 0 || kind.indexOf('basic') === 0) return 5 * gd + 2 * adv + 0.5 * tc + 2 * r.shot[0] / n;
  if (kind === 'clear') return 3 * gd + 3 * adv + tc - fl;
  if (kind === 'counter' || kind === 'corner') return 3 * gd + adv + tc - 0.6 * fl + r.shot[0] / n;
  return 3 * gd + adv + tc - 0.6 * fl;
}
function playScenario(bA, bB, kind, o) {
  o = o || {};
  return playMatch(bA, bB, { rng: o.rng, turns: SC_TURNS[kind], chaos: 1, n: o.n, firstTeam: kind === 'defend' ? 1 : 0, setup: scenarioSetup(kind, o.rng || Math.random) });
}
function benchmark(brain, n, o) {
  o = o || {}; var w = 0, d = 0, l = 0, gd = 0;
  for (var k = 0; k < n; k++) {
    var s = k % 2, r = s ? playMatch(SimpleBot, brain, o) : playMatch(brain, SimpleBot, o), g = r.score[s] - r.score[1 - s];
    gd += g; if (g > 0) w++; else if (g === 0) d++; else l++;
  }
  return { w: w, d: d, l: l, gd: gd, n: n };
}
function Evolver(o) {
  o = o || {};
  this.n = o.n || 3; this.N = o.size || 40; this.M = o.matches || 4; this.turns = o.turns || 10; this.rng = o.rng || Math.random;
  this.gen = 0; this.pop = []; this.hof = []; this.hist = []; this.opps = o.opponents || [];
  this.win = !!o.win; this.a = 1; this.wts = WPRIOR.slice(); this.recs = []; this.rho = 0;
  for (var i = 0; i < this.N; i++) this.pop.push(new Brain(Brain.randomWeights(this.rng, 0.6)));
  if (o.seedBrain) { for (var s2 = 1; s2 < this.N; s2++) { var w2 = new Float64Array(o.seedBrain.w); if (s2 > 2) for (var q2 = 0; q2 < NW; q2++) if (this.rng() < 0.15) w2[q2] += gauss(this.rng) * 0.1; this.pop[s2] = new Brain(w2); } this.pop[0] = o.seedBrain.clone(); }
  this.best = this.pop[0]; this.bestFit = 0;
}
Evolver.prototype.reseed = function (sb) {
  for (var s2 = 1; s2 < this.N; s2++) { var w2 = new Float64Array(sb.w); if (s2 > 2) for (var q2 = 0; q2 < NW; q2++) if (this.rng() < 0.15) w2[q2] += gauss(this.rng) * 0.1; this.pop[s2] = new Brain(w2); }
  this.pop[0] = sb.clone(); this.best = this.pop[0];
};
Evolver.prototype.runGeneration = function* () {
  var N = this.N, M = this.M, rng = this.rng, fit = new Float64Array(N), i, k, j, mode = this.mode || 'match', S = this.S || 10, kinds = KINDS;
  if (mode === 'basic') { mode = 'scen'; kinds = BASIC; }
  var genRecs = [], units = (mode !== 'scen' ? M : 0) + (mode !== 'match' ? S : 0), done = 0, self = this;
  function pick(f, i2) {
    if (f < 0.4 || (f < 0.55 && !self.opps.length) || (f < 0.7 && !self.hof.length)) { var j2; do { j2 = Math.floor(rng() * N); } while (j2 === i2); return self.pop[j2]; }
    if (f < 0.55) return self.opps[Math.floor(rng() * self.opps.length)];
    if (f < 0.7) return self.hof[Math.floor(rng() * self.hof.length)];
    return SimpleBot;
  }
  for (i = 0; i < N; i++) {
    var tot = 0, stot = 0;
    if (mode !== 'scen') for (k = 0; k < M; k++) {
      var opp;
      if (k >= M - 2) opp = SimpleBot;
      else if (k === M - 3 && this.hof.length) opp = this.hof[Math.floor(rng() * this.hof.length)];
      else if ((k === 1 || k === 2) && this.opps.length) opp = this.opps[Math.floor(rng() * this.opps.length)];
      else { do { j = Math.floor(rng() * N); } while (j === i); opp = this.pop[j]; }
      var side = k % 2, op = { rng: rng, turns: this.turns, chaos: 1, n: this.n };
      var r = side === 0 ? playMatch(this.pop[i], opp, op) : playMatch(opp, this.pop[i], op);
      if (this.win) { tot += fitnessWin(r, side, this.wts, this.a); genRecs.push({ f: winFeat(r, side), g: r.score[side] - r.score[1 - side] }); } else tot += fitnessOf(r, side);
      yield (i * units + (++done % units || units)) / (N * units);
    }
    if (mode !== 'match') for (k = 0; k < S; k++) {
      var kind = kinds[(k + i) % kinds.length], so = pick(k / S, i);
      stot += scenarioFit(kind, playScenario(this.pop[i], so, kind, { rng: rng, n: this.n }));
      yield (i * units + (++done % units || units)) / (N * units);
    }
    done = 0;
    fit[i] = mode === 'match' ? tot / M : mode === 'scen' ? stot / S : 0.5 * tot / M + 0.5 * stot / S;
  }
  if (this.win && genRecs.length) { this.recs.push(genRecs); if (this.recs.length > 6) this.recs.shift(); var lw = learnWeights([].concat.apply([], this.recs)); this.wts = lw.w; this.rho = lw.rho; }
  var idx = []; for (i = 0; i < N; i++) idx.push(i);
  idx.sort(function (a, b) { return fit[b] - fit[a]; });
  var avg = 0; for (i = 0; i < N; i++) avg += fit[i]; avg /= N;
  this.best = this.pop[idx[0]]; this.bestFit = fit[idx[0]];
  this.top = idx.slice(0, 4).map(function (q) { return self.pop[q].clone(); });
  this.hist.push({ best: fit[idx[0]], avg: avg });
  if (this.gen % 3 === 0) { this.hof.push(this.best.clone()); if (this.hof.length > 8) this.hof.shift(); }
  var sigma = Math.max(0.04, 0.3 * Math.pow(0.985, this.gen)), next = [], E = Math.max(2, N >> 3);
  for (i = 0; i < E; i++) next.push(this.pop[idx[i]]);
  var half = N >> 1, tour = function () { var a = Math.floor(rng() * half), b = Math.floor(rng() * half); return idx[Math.min(a, b)]; };
  while (next.length < N) {
    if (rng() < 0.05) { next.push(new Brain(Brain.randomWeights(rng, 0.6))); continue; }
    var pa = this.pop[tour()].w, pb = this.pop[tour()].w, cw = new Float64Array(NW);
    for (i = 0; i < NW; i++) {
      var v = rng() < 0.5 ? pa[i] : pb[i];
      if (rng() < 0.12) v += gauss(rng) * sigma;
      cw[i] = v;
    }
    next.push(new Brain(cw));
  }
  this.pop = next; this.gen++;
};


/* ---------- Trainer: rekent zelf de beste aanvalsflick uit (zoeken met simulatie) en leert die aan het netwerk (supervised) ---------- */
var Teacher = (function () {
  function atanh(x) { return 0.5 * Math.log((1 + x) / (1 - x)); }
  function logit(p) { return Math.log(p / (1 - p)); }
  function copy(m) {
    var c = new Match({ n: m.n, chaos: 0, rng: Math.random, turnsPer: 50, firstTeam: 0 }), i;
    for (i = 0; i < m.P.length; i++) { c.P[i].x = m.P[i].x; c.P[i].y = m.P[i].y; c.P[i].vx = c.P[i].vy = 0; }
    c.ball.x = m.ball.x; c.ball.y = m.ball.y; c.ball.vx = c.ball.vy = 0; c.team = 0; c.streakId = m.streakId; c.streak = m.streak; c.mode = 'attack';
    return c;
  }
  var TY = [0, -0.35, 0.35], PW = [0.25, 0.35, 0.5, 0.65, 0.8, 1.0];
  function teach(m, tys, opt) {
    var ball = m.ball, n = m.n, best = null, i, a, b, TYs = tys || TY, maxA = opt && opt.maxAng || 1.25, PWs = opt && opt.pws || PW;
    for (i = 0; i < n; i++) {
      if (m.blocked(i)) continue;
      var p = m.P[i];
      for (a = 0; a < TYs.length; a++) {
        var Ty = H / 2 + TYs[a] * GW, ux = W - ball.x, uy = Ty - ball.y, ul = Math.sqrt(ux * ux + uy * uy), nx = ux / ul, ny = uy / ul;
        var qx = ball.x - nx * (PR + BR), qy = ball.y - ny * (PR + BR), bx = ball.x - p.x, by = ball.y - p.y, bl = Math.sqrt(bx * bx + by * by) || 1;
        if (Math.acos(clamp((bx * nx + by * ny) / bl, -1, 1)) > maxA) continue;
        var ang = Math.atan2(qy - p.y, qx - p.x);
        for (b = 0; b < PWs.length; b++) {
          var pw = PWs[b], c = copy(m), sp = c.P[i], x0 = sp.x, y0 = sp.y;
          c.flick(i, ang, pw); c.simulate();
          var goal = c.goal === 0, own = c.goal === 1;
          var s = (goal ? 10 : 0) - (own ? 10 : 0) + (c.touched === 0 ? 2 : -2) - (c.foul ? 3 : 0) - (c.ballHitOpp ? 1 : 0) + 3 * (c.ball.x / W) - 1.5 * Math.sqrt((sp.x - x0) * (sp.x - x0) + (sp.y - y0) * (sp.y - y0)) / W - 0.3 * pw;
          if (!best || s > best.s) best = { s: s, i: i, pw: pw, qx: qx, qy: qy, goal: goal };
        }
      }
    }
    return best;
  }
  function stateFor(n, rng, kinds) {
    if (rng() < 0.6) { var k = kinds[Math.floor(rng() * kinds.length)], m = new Match({ n: n, chaos: 0, rng: rng, turnsPer: 10, firstTeam: 0 }); scenarioSetup(k, rng)(m); return m; }
    var m2 = new Match({ n: n, chaos: 1, rng: rng, turnsPer: 25 }), steps = Math.floor(rng() * 30), g = 0;
    while (!m2.over && g++ < 400) {
      if (m2.mode === 'block') { m2.skipBlock(); continue; }
      if (steps <= 0 && m2.team === 0) return m2;
      var d = SimpleBot.decide(m2, m2.team, rng); m2.flick(d.i, d.angle, d.power); m2.simulate(); m2.endTurn(); steps--;
    }
    return null;
  }
  function buildAtk(m, t) {
    var F = Brain.features(m, 0, false), ball = m.ball, out = [];
    F.cands.forEach(function (cd) {
      var T = new Float64Array(5), M = new Float64Array(5);
      if (cd.id === t.i) {
        var ta = (t.qx - ball.x) * F.ux + (t.qy - ball.y) * F.uy, tb = (t.qx - ball.x) * F.px + (t.qy - ball.y) * F.py;
        T[0] = 1.5; T[1] = atanh(clamp(ta / 170, -.97, .97)); T[2] = atanh(clamp(tb / 170, -.97, .97)); T[3] = logit(clamp((t.pw - 0.12) / 0.88, .03, .97)); M[0] = M[1] = M[2] = M[3] = 3;
      } else { T[0] = -1.5; M[0] = 3; }
      out.push([cd.inp, T, M]);
    });
    return out;
  }
  /* geeft lijst voorbeelden [invoer, doel, gewicht] voor één toestand, of null */
  function sample(n, rng) {
    var kinds = KINDS.filter(function (k) { return k !== 'defend'; }), m = stateFor(n, rng, kinds);
    if (!m) return null;
    var t = teach(m); if (!t) return null;
    return buildAtk(m, t);
  }
  /* ---- blok: zoek met simulatie de plek die het doel het meest afdekt (beslisser = team 0, aanvaller = team 1) ---- */
  function copyB(m) {
    var c = new Match({ n: m.n, chaos: 0, rng: Math.random, turnsPer: 50, firstTeam: 1 }), i;
    for (i = 0; i < m.P.length; i++) { c.P[i].x = m.P[i].x; c.P[i].y = m.P[i].y; c.P[i].vx = c.P[i].vy = 0; }
    c.ball.x = m.ball.x; c.ball.y = m.ball.y; c.ball.vx = c.ball.vy = 0; c.team = 1; c.mode = 'block';
    return c;
  }
  var BD = [30, 45, 60, 80, 105], BL = [-40, -20, 0, 20, 40], BP = [0.2, 0.3, 0.42, 0.56, 0.72];
  function teachBlock(m) {
    var n = m.n, ball = m.ball, o0 = openness(m, 1), best = null, ux = 0 - ball.x, uy = H / 2 - ball.y, ul = Math.sqrt(ux * ux + uy * uy) || 1, i, a, b, d;
    ux /= ul; uy /= ul; var px = -uy, py = ux;
    for (i = 0; i < n; i++) {
      var f = m.P[i];
      for (a = 0; a < BD.length; a++) for (b = 0; b < BL.length; b++) {
        var tx = clamp(ball.x + ux * BD[a] + px * BL[b], PR + 2, W - PR - 2), ty = clamp(ball.y + uy * BD[a] + py * BL[b], PR + 2, H - PR - 2);
        if (Math.sqrt((tx - f.x) * (tx - f.x) + (ty - f.y) * (ty - f.y)) > 330) continue;
        var ang = Math.atan2(ty - f.y, tx - f.x);
        for (d = 0; d < BP.length; d++) {
          var c = copyB(m), sp = c.P[i];
          c.flickBlock(i, ang, BP[d]); c.simulate();
          var mv = Math.sqrt((sp.x - f.x) * (sp.x - f.x) + (sp.y - f.y) * (sp.y - f.y));
          if (!c.endBlock()) continue;
          var gain = o0 - openness(c, 1), s = gain - 0.3 * mv / W;
          if (!best || s > best.s) best = { s: s, gain: gain, i: i, pw: BP[d], qx: tx, qy: ty };
        }
      }
    }
    if (!best || best.gain < 0.06) return { skip: true };
    return best;
  }
  function buildBlk(m, t) {
    var F = Brain.features(m, 0, true), ball = m.ball, out = [];
    F.cands.forEach(function (cd) {
      var T = new Float64Array(5), M = new Float64Array(5);
      if (t.skip) { T[4] = 1.5; M[4] = 3; }
      else if (cd.id === t.i) {
        var ta = (t.qx - ball.x) * F.ux + (t.qy - ball.y) * F.uy, tb = (t.qx - ball.x) * F.px + (t.qy - ball.y) * F.py;
        T[0] = 1.5; T[1] = atanh(clamp(ta / 170, -.97, .97)); T[2] = atanh(clamp(tb / 170, -.97, .97)); T[3] = logit(clamp((t.pw - 0.12) / 0.88, .03, .97)); T[4] = -1.5; M[0] = M[1] = M[2] = M[3] = M[4] = 3;
      } else { T[0] = -1.5; M[0] = 3; }
      out.push([cd.inp, T, M]);
    });
    return out;
  }
  /* log-regel -> Match in het gespiegelde frame (beslisser = team 0) */
  function toMatch(e, jit, rng) {
    var n = e.n, m = new Match({ n: n, chaos: 0, rng: Math.random, turnsPer: 50, firstTeam: 0 }), i, j = jit || 0;
    for (i = 0; i < 2 * n; i++) { m.P[i].x = clamp(e.p[2 * i] + (j ? (rng() - .5) * 2 * j : 0), PR + 2, W - PR - 2); m.P[i].y = clamp(e.p[2 * i + 1] + (j ? (rng() - .5) * 2 * j : 0), PR + 2, H - PR - 2); m.P[i].vx = m.P[i].vy = 0; }
    m.ball.x = clamp(e.p[4 * n] + (j ? (rng() - .5) * 2 * j : 0), BR + 2, W - BR - 2); m.ball.y = clamp(e.p[4 * n + 1] + (j ? (rng() - .5) * 2 * j : 0), BR + 2, H - BR - 2); m.ball.vx = m.ball.vy = 0;
    if (e.b) { m.team = 1; m.mode = 'block'; } else { m.team = 0; m.mode = 'attack'; m.streakId = e.sid; m.streak = e.st; }
    return m;
  }
  /* label één logregel met de beste actie. Geeft lijst voorbeelden of null. jit = positie-ruis (px) voor extra varianten. */
  function fromEntry(e, jit, rng) {
    if (e.k === 'w' && e.a && !e.b) { var mw = toMatch(e, 0, rng); return buildAtk(mw, { i: e.a[0], qx: e.a[1], qy: e.a[2], pw: e.a[3] }); }
    if (e.k === 'z' && e.a && e.b) { var mz = toMatch(e, 0, rng); return buildBlk(mz, { i: e.a[0], qx: e.a[1], qy: e.a[2], pw: e.a[3] }); }
    var m = toMatch(e, jit, rng);
    if (e.b) return buildBlk(m, teachBlock(m));
    var t = teach(m); if (!t) return null;
    if (e.k === 'k' && !t.goal) return null;
    return buildAtk(m, t);
  }
  /* Adam; generator die per epoch (en regelmatig daartussen) een voortgang teruggeeft */
  function* fit(brain, samples, epochs, rng, lr0) {
    var w = brain.w, NWt = w.length, m1 = new Float64Array(NWt), v1 = new Float64Array(NWt), step = 0, B = 64, idx = [], i, ep, s0, b, j, q, k;
    for (i = 0; i < samples.length; i++) idx.push(i);
    var h = new Float64Array(NH), dO = new Float64Array(NOUT), dH = new Float64Array(NH), g = new Float64Array(NWt), off = NIN * NH + NH;
    for (ep = 0; ep < epochs; ep++) {
      for (i = idx.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); var tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp; }
      var lr = (lr0 || 0.006) * (1 - 0.9 * ep / epochs);
      for (s0 = 0; s0 < idx.length; s0 += B) {
        g.fill(0); var bs = Math.min(B, idx.length - s0);
        for (b = 0; b < bs; b++) {
          var sm = samples[idx[s0 + b]], x = sm[0], t = sm[1], mk = sm[2];
          for (j = 0; j < NH; j++) { var z = w[NIN * NH + j]; for (i = 0; i < NIN; i++) z += w[j * NIN + i] * x[i]; h[j] = Math.tanh(z); }
          for (q = 0; q < NOUT; q++) { var z2 = w[off + NOUT * NH + q]; for (j = 0; j < NH; j++) z2 += w[off + q * NH + j] * h[j]; dO[q] = 2 * mk[q] * (z2 - t[q]); }
          for (q = 0; q < NOUT; q++) { g[off + NOUT * NH + q] += dO[q]; for (j = 0; j < NH; j++) g[off + q * NH + j] += dO[q] * h[j]; }
          for (j = 0; j < NH; j++) { var z3 = 0; for (q = 0; q < NOUT; q++) z3 += w[off + q * NH + j] * dO[q]; dH[j] = z3 * (1 - h[j] * h[j]); }
          for (j = 0; j < NH; j++) { g[NIN * NH + j] += dH[j]; for (i = 0; i < NIN; i++) g[j * NIN + i] += dH[j] * x[i]; }
        }
        step++;
        for (k = 0; k < NWt; k++) { var gk = g[k] / bs; m1[k] = 0.9 * m1[k] + 0.1 * gk; v1[k] = 0.999 * v1[k] + 0.001 * gk * gk; w[k] -= lr * (m1[k] / (1 - Math.pow(0.9, step))) / (Math.sqrt(v1[k] / (1 - Math.pow(0.999, step))) + 1e-8); }
      }
      yield (ep + 1) / epochs;
    }
  }
  /* label een aanvalsstand: {goal, s}; s = voorbeelden of null */
  function labelAtk(m, tys, opt) { var t = teach(m, tys, opt); if (!t) return { goal: false, s: null }; return { goal: !!t.goal, s: buildAtk(m, t) }; }
  /* 'zelf-voorbeelden': wat het brein nu doet in een stand, als doel (om niets te vergeten). blk=true: blokstand */
  function selfOf(brain, m, blk) {
    var F = Brain.features(m, 0, blk), out = [];
    F.cands.forEach(function (cd) { brain.inp.set(cd.inp); brain.forward(); out.push([cd.inp, new Float64Array(brain.o), new Float64Array([2, 2, 2, 2, 2])]); });
    return out;
  }
  /* één normale aanvalsstand (uit scenario's en potjes) -> zelf-voorbeelden, of null */

  /* ---------- Gevoel: met echte flick-ruis (zachter = nauwkeuriger) het beste vermogen zoeken ---------- */
  var PWS = [0.12, 0.18, 0.25, 0.35, 0.5, 0.65, 0.8, 1.0];
  function evalNoisy(m, i, ang, pw, K, rg) {
    var tot = 0, g = 0, k;
    for (k = 0; k < K; k++) {
      var c = copy(m), sp = c.P[i], x0 = sp.x, y0 = sp.y; c.chaos = 1; c.rng = rg;
      c.flick(i, ang, pw); c.simulate();
      var goal = c.goal === 0, own = c.goal === 1;
      tot += (goal ? 10 : 0) - (own ? 10 : 0) + (c.touched === 0 ? 2 : -2) - (c.foul ? 3 : 0) - (c.ballHitOpp ? 1 : 0) + 3 * (c.ball.x / W) - 1.5 * Math.sqrt((sp.x - x0) * (sp.x - x0) + (sp.y - y0) * (sp.y - y0)) / W;
      if (goal) g++;
    }
    return { s: tot / K, g: g / K };
  }
  function teachSoft(m, rg, K) {
    var ball = m.ball, n = m.n, best = null, i, a, b;
    for (i = 0; i < n; i++) {
      if (m.blocked(i)) continue;
      var p = m.P[i];
      for (a = 0; a < TY.length; a++) {
        var Ty = H / 2 + TY[a] * GW, ux = W - ball.x, uy = Ty - ball.y, ul = Math.sqrt(ux * ux + uy * uy), nx = ux / ul, ny = uy / ul;
        var qx = ball.x - nx * (PR + BR), qy = ball.y - ny * (PR + BR), bx = ball.x - p.x, by = ball.y - p.y, bl = Math.sqrt(bx * bx + by * by) || 1;
        if (Math.acos(clamp((bx * nx + by * ny) / bl, -1, 1)) > 1.25) continue;
        var ang = Math.atan2(qy - p.y, qx - p.x);
        for (b = 0; b < PWS.length; b++) {
          var e = evalNoisy(m, i, ang, PWS[b], K || 5, rg);
          if (!best || e.s > best.s) best = { s: e.s, i: i, pw: PWS[b], qx: qx, qy: qy, goal: e.g > 0.5, g: e.g };
        }
      }
    }
    return best;
  }
  function softState(n, rng) { return stateFor(n, rng, KINDS.filter(function (k) { return k !== 'defend'; })); }
  function softLabel(n, rng) { var m = softState(n, rng); if (!m) return null; var t = teachSoft(m, rng, 5); if (!t) return null; return { pw: t.pw, s: buildAtk(m, t) }; }
  /* meting: vaste standen, het besluit van het brein, gemiddelde score met ruis (zelfde ruis voor oud/nieuw) + gemiddelde kracht */
  function softMeasure(brain, n, count) {
    var s0 = 4242, rg = function () { s0 = (s0 * 1664525 + 1013904223) >>> 0; return s0 / 4294967296; }, cnt = count || 300, tot = 0, goals = 0, pw = 0, k, done = 0;
    for (k = 0; k < cnt; k++) {
      var m = softState(n, rg); if (!m) continue;
      var d = brain.decide(m, 0), sd = s0, ra = function () { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }, p = m.P[d.i];
      var e = evalNoisy(m, d.i, d.angle, d.power, 6, ra); tot += e.s; goals += e.g; pw += d.power; done++;
    }
    return { score: tot / done, goal: goals / done, power: pw / done };
  }
  function selfAtk(brain, n, rng) { var m = stateFor(n, rng, KINDS.filter(function (k) { return k !== 'defend'; })); return m ? selfOf(brain, m, false) : null; }
  function blockSamples(m, t) { return buildBlk(m, t); }
  return { blockSamples: blockSamples, sample: sample, fit: fit, fromEntry: fromEntry, teachBlock: teachBlock, teach: teach, toMatch: toMatch, labelAtk: labelAtk, selfOf: selfOf, selfAtk: selfAtk, softLabel: softLabel, softMeasure: softMeasure, softState: softState, teachSoft: teachSoft };
})();

/* ---------- Foutenlog: standen waarin een team een fout maakte (tegendoelpunt, ball losses, gemiste kans, blokfout) ---------- */
var Mistakes = (function () {
  var MAXLOG = 240;
  function snap(m, team) {
    var n = m.n, mir = team === 1, p = [], k, blk = m.mode === 'block';
    for (k = 0; k < n; k++) { var a = m.P[(mir ? n : 0) + k]; p.push(Math.round(mir ? W - a.x : a.x), Math.round(a.y)); }
    for (k = 0; k < n; k++) { var b = m.P[(mir ? 0 : n) + k]; p.push(Math.round(mir ? W - b.x : b.x), Math.round(b.y)); }
    p.push(Math.round(mir ? W - m.ball.x : m.ball.x), Math.round(m.ball.y));
    var e = { n: n, b: blk ? 1 : 0, p: p, sid: -1, st: 0, k: '', o: 0 };
    if (!blk) {
      if (m.streakId >= 0 && m.team === team) { e.sid = mir ? m.streakId - n : m.streakId; e.st = m.streak; }
      var pre = (mir ? W - m.ball.x : m.ball.x) / W; e.o = pre > 0.5 ? Math.round(openness(m, team) * 100) / 100 : 0;
    }
    return e;
  }
  function Recorder(o) { o = o || {}; this.log = o.log || []; this.only = o.only || null; this.max = o.max || MAXLOG; this.side = o.side == null ? null : o.side; this.keepT = !!o.keepT; this.hist = [[], []]; this.pz = [null, null]; this.cur = null; this.seq = 0; this.ids = {}; this.total = 0; }
  /* aanroepen vlak voor een beslissing (aanvalsflick of blokflick) */
  Recorder.prototype.before = function (m) {
    var t = m.mode === 'block' ? 1 - m.team : m.team;
    if (this.side != null && t !== this.side) { this.cur = null; return; }
    var e = snap(m, t); e.t = t; e.id = this.seq++;
    this.cur = e; var h = this.hist[t]; h.push(e); if (h.length > 4) h.shift();
  };
  Recorder.prototype.add = function (e, k) {
    if (this.ids[e.id] || (this.only && this.only[e.t] === false)) return;
    this.ids[e.id] = 1; this.total++;
    var r = { n: e.n, b: e.b, p: e.p, sid: e.sid, st: e.st, k: k }; if (e.a) r.a = e.a; if (this.keepT) r.t = e.t; this.log.push(r);
    if (this.log.length > this.max) this.log.shift();
  };
  /* aanroepen na endTurn (g = teruggegeven doelteam of -1) of na endBlock */
  Recorder.prototype.after = function (m, g) {
    var e = this.cur, r = m.reason, h, k; this.cur = null;
    if (e) {
      var t = e.t;
      if (!e.b) {
        var pz = this.pz[1 - t]; this.pz[1 - t] = null; if (pz && (r === 'miss' || r === 'opp' || r === 'foul')) this.add(pz, 'z'); /* goede blok: de aanvaller verloor daarna de bal */
        if (r === 'miss') this.add(e, 'm');
        else if (r === 'opp' || r === 'foul') this.add(e, 'v');
        else if (r === 'goal' && g === 1 - t) this.add(e, 'g');
        else if (r === 'goal' && g === t && m.lastBallTeam !== 1 - t && m.lastAngle != null && m.P[m.lastFlick] && m.P[m.lastFlick].team === t) {
          var nn = e.n, mir = t === 1, li = mir ? m.lastFlick - nn : m.lastFlick, an = mir ? Math.PI - m.lastAngle : m.lastAngle, dx = Math.cos(an), dy = Math.sin(an), px = e.p[2 * li], py = e.p[2 * li + 1], bx = e.p[4 * nn], by = e.p[4 * nn + 1], ds = Math.max(0, (bx - px) * dx + (by - py) * dy);
          e.a = [li, Math.round(px + dx * ds), Math.round(py + dy * ds), Math.round(m.lastPow * 1000) / 1000]; this.add(e, 'w');
        }
        else if (r !== 'goal' && e.o >= 0.3) this.add(e, 'k');
      } else if (r === 'blockfoul') this.add(e, 'f');
      else if (r === 'block' && m.lastAngle != null && m.P[m.lastFlick]) { var bn = e.n, bm = t === 1, bp = m.P[m.lastFlick]; e.a = [bm ? m.lastFlick - bn : m.lastFlick, Math.round(bm ? W - bp.x : bp.x), Math.round(bp.y), Math.round(m.lastPow * 1000) / 1000]; this.pz[t] = e; }
    }
    if (r === 'goal' && g >= 0) {
      h = this.hist[1 - g];
      for (k = Math.max(0, h.length - 3); k < h.length; k++) this.add(h[k], 'g');
      this.hist = [[], []];
    }
  };
  /* trainingsset uit een log: elke regel 'rep' keer (met positie-ruis), gelabeld door de Trainer */
  function build(log, rep, jit, rng) {
    var out = [], i, r, s, j;
    for (i = 0; i < log.length; i++) for (r = 0; r < rep; r++) {
      s = Teacher.fromEntry(log[i], r === 0 || log[i].k === 'w' || log[i].k === 'z' ? 0 : jit, rng); if (!s) { if (r === 0) break; continue; }
      for (j = 0; j < s.length; j++) out.push(s[j]);
    }
    return out;
  }

  /* staten uit potjes van simpele bots (voor reguliere trainingsvoorbeelden); blok-staat: beslisser = team 0 */
  function entriesFromPlay(nn, count, rng, wantBlock) {
    var out = [], g = 0;
    while (out.length < count && g++ < 4000) {
      var m = new Match({ n: nn, chaos: 1, rng: rng, turnsPer: 25 }), guard = 0, steps = Math.floor(rng() * 40);
      while (!m.over && guard++ < 400) {
        if (m.mode === 'block') { if (wantBlock && steps <= 0 && m.team === 1) { out.push(snap(m, 0)); break; } m.skipBlock(); continue; }
        if (!wantBlock && steps <= 0 && m.team === 0) { out.push(snap(m, 0)); break; }
        var d = SimpleBot.decide(m, m.team, rng); m.flick(d.i, d.angle, d.power); m.simulate(); m.endTurn(); steps--;
      }
    }
    return out;
  }
  /* één potje van 'brain' (kant 'side') tegen 'opp'; vult recorder met mistakes and vis met een deel van de bezochte staten */
  function playGame(brain, opp, side, nn, rng, rec, vis, turns) {
    var m = new Match({ rng: rng, chaos: 1, turnsPer: turns || 12, n: nn, firstTeam: rng() < 0.5 ? 0 : 1 }), br = side === 0 ? [brain, opp] : [opp, brain], g = 0;
    while (!m.over && g++ < 1800) {
      var t = m.mode === 'block' ? 1 - m.team : m.team, b = br[t];
      if (vis && side === t && rng() < 0.35) vis.push(snap(m, t));
      if (m.mode === 'block') {
        var bd = b === SimpleBot ? blockDecide(m, t) : b.decide(m, t, rng);
        if (side === t) rec.before(m);
        if (bd) { m.flickBlock(bd.i, bd.angle, bd.power); m.simulate(); m.endBlock(); } else m.skipBlock();
        if (side === t) rec.after(m, -1); else rec.after(m, -1);
        continue;
      }
      if (side === t) rec.before(m);
      var d = b.decide(m, t, rng); m.flick(d.i, d.angle, d.power); m.simulate(); var gl = m.endTurn();
      rec.after(m, gl);
    }
  }
  return { Recorder: Recorder, build: build, MAXLOG: MAXLOG, snap: snap, entriesFromPlay: entriesFromPlay, playGame: playGame };
})();

/* ---------- From all angles: 5 lijnen x 10 balposities x 30 spelerplekken = 1500 afmaak-situaties, verdedigers ver weg ---------- */

/* ---------- Defend: verdedigen vanuit veel standen. Aanvaller (team 1) heeft de bal in de helft van de verdediger (team 0, doel links),
   de verdediger mag één blokflick doen. Meting = gemiddelde 'doelopening' die het blok wegneemt (overtreding telt -0.15). ---------- */
var Defend = (function () {
  var XS = [90, 160, 240, 330, 430], NY = 8, NS = XS.length * NY, NP = 20, N = NS * NP;
  function make(n, c, rng, jit) {
    var r = rng || Math.random, s = Math.floor(c / NP) % NS, li = Math.floor(s / NY), j = s % NY, i, P, m = new Match({ n: n, chaos: 0, rng: r, turnsPer: 50, firstTeam: 1 });
    var bx = XS[li] + (jit ? (r() - .5) * 2 * jit : 0), by = clamp(30 + j * (H - 60) / (NY - 1) + (jit ? (r() - .5) * 2 * jit : 0), BR + 2, H - BR - 2);
    P = m.P; function put(q, x, y) { q.x = clamp(x, PR + 2, W - PR - 2); q.y = clamp(y, PR + 2, H - PR - 2); q.vx = q.vy = 0; }
    m.ball.x = bx; m.ball.y = by; m.ball.vx = m.ball.vy = 0; m.goal = -1;
    // aanvaller 0 (team 1 = indices n..2n-1) staat vlak achter de bal (kant van het middenveld), de rest van de aanvallers verspreid
    var ang = (c % NP) / NP * Math.PI * 2, d = 36 + 40 * r();
    put(P[n], bx + Math.cos(ang) * d, by + Math.sin(ang) * d);
    for (i = 1; i < n; i++) put(P[n + i], (0.15 + 0.6 * r()) * W, (0.1 + 0.8 * r()) * H);
    for (i = 0; i < n; i++) put(P[i], (0.03 + 0.5 * r()) * W, (0.1 + 0.8 * r()) * H);
    var all = P.concat([m.ball]), it, a, b, dx, dy, dd, min, push;
    for (it = 0; it < 40; it++) {
      for (a = 0; a < all.length; a++) for (b = a + 1; b < all.length; b++) {
        dx = all[b].x - all[a].x; dy = all[b].y - all[a].y; dd = Math.sqrt(dx * dx + dy * dy) || 0.01; min = all[a].r + all[b].r + 3;
        if (dd < min) { push = (min - dd) / 2; dx /= dd; dy /= dd; if (all[a] !== m.ball) { all[a].x -= dx * push; all[a].y -= dy * push; } if (all[b] !== m.ball) { all[b].x += dx * push; all[b].y += dy * push; } }
      }
      for (a = 0; a < all.length; a++) { all[a].x = clamp(all[a].x, all[a].r + 2, W - all[a].r - 2); all[a].y = clamp(all[a].y, all[a].r + 2, H - all[a].r - 2); }
    }
    m.team = 1; m.mode = 'block';
    return m;
  }
  function pick(count, rng) { var a = [], i, j, t; for (i = 0; i < N; i++) a.push(i); for (i = a.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, Math.min(count, N)); }
  function label(n, c, rng, jit) { var m = make(n, c, rng, jit), t = Teacher.teachBlock(m); return { skip: !!t.skip, s: Teacher.blockSamples(m, t) }; }
  /* score van één besluit van het netwerk in stand m (beslisser = team 0) */
  function score(brain, m) {
    var o0 = openness(m, 1), d = brain.decide(m, 0);
    if (!d) return 0;
    var c = new Match({ n: m.n, chaos: 0, rng: Math.random, turnsPer: 50, firstTeam: 1 }), i;
    for (i = 0; i < m.P.length; i++) { c.P[i].x = m.P[i].x; c.P[i].y = m.P[i].y; c.P[i].vx = c.P[i].vy = 0; }
    c.ball.x = m.ball.x; c.ball.y = m.ball.y; c.ball.vx = c.ball.vy = 0; c.team = 1; c.mode = 'block';
    c.flickBlock(d.i, d.angle, d.power); c.simulate();
    if (!c.endBlock()) return -0.15;
    return o0 - openness(c, 1);
  }
  /* vaste set standen (seed) -> meting is herhaalbaar. Geeft {total, rate per balpositie} */
  function measure(brain, n, count) {
    var s0 = 12345, rg = function () { s0 = (s0 * 1664525 + 1013904223) >>> 0; return s0 / 4294967296; }, cnt = count || 300, tot = 0, per = new Array(NS).fill(0), pc = new Array(NS).fill(0), k;
    for (k = 0; k < cnt; k++) { var c = Math.floor(rg() * N), s = Math.floor(c / NP) % NS, v = score(brain, make(n, c, rg, 6)); tot += v; per[s] += v; pc[s]++; }
    return { total: tot / cnt, rate: per.map(function (x, i) { return pc[i] ? x / pc[i] : 0; }) };
  }

  /* echte uitkomst: kans dat de aanvaller (netwerk att, team 1) na het besluit van brain direct scoort. Vaste standen -> herhaalbaar. Lager = beter. */
  function goalRate(brain, n, att, count) {
    var s0 = 777, rg = function () { s0 = (s0 * 1664525 + 1013904223) >>> 0; return s0 / 4294967296; }, cnt = count || 1500, g = 0, k, i;
    for (k = 0; k < cnt; k++) {
      var m = make(n, Math.floor(rg() * N), rg, 6), d = brain.decide(m, 0), c = new Match({ n: n, chaos: 0, rng: Math.random, turnsPer: 50, firstTeam: 1 });
      for (i = 0; i < m.P.length; i++) { c.P[i].x = m.P[i].x; c.P[i].y = m.P[i].y; c.P[i].vx = c.P[i].vy = 0; }
      c.ball.x = m.ball.x; c.ball.y = m.ball.y; c.ball.vx = c.ball.vy = 0; c.team = 1; c.mode = 'block';
      if (d) { c.flickBlock(d.i, d.angle, d.power); c.simulate(); c.endBlock(); } else c.skipBlock();
      var a = att.decide(c, 1); if (!a) continue;
      c.flick(a.i, a.angle, a.power); c.simulate(); if (c.goal === 1) g++;
    }
    return g / cnt;
  }
  return { goalRate: goalRate, XS: XS, NY: NY, NS: NS, NP: NP, N: N, make: make, pick: pick, label: label, score: score, measure: measure };
})();
var Corners = (function () {
  var XS = [450, 530, 610, 690, 770], NY = 10, NP = 30, NS = XS.length * NY, TYC = [0, -0.25, 0.25, -0.42, 0.42], DIST = [44, 70, 110];
  function spot(s) { var li = Math.floor(s / NY), j = s % NY; return { x: XS[li], y: 30 + j * (H - 60) / (NY - 1) }; }
  /* stand voor combinatie c (0..1499): speler 0 staat op plek p rond de bal, de rest ver weg links. jit = positieruis in px */
  function make(n, c, rng, jit, chaos) {
    var s = Math.floor(c / NP) % NS, p = c % NP, sp = spot(s), m = new Match({ n: n, chaos: chaos == null ? 1 : chaos, rng: rng || Math.random, turnsPer: 2, firstTeam: 0 }), r = rng || Math.random, j = jit || 0, i, P = m.P;
    function put(q, x, y) { q.x = clamp(x, PR + 2, W - PR - 2); q.y = clamp(y, PR + 2, H - PR - 2); q.vx = q.vy = 0; }
    var bx = sp.x + (j ? (r() - .5) * 2 * j : 0), by = clamp(sp.y + (j ? (r() - .5) * 2 * j : 0), BR + 2, H - BR - 2);
    m.ball.x = bx; m.ball.y = by; m.ball.vx = m.ball.vy = 0; m.goal = -1;
    var away = Math.atan2(H / 2 - by, W - bx) + Math.PI, ang = away + (-150 + Math.floor(p / 3) * (300 / 9)) * Math.PI / 180, d = DIST[p % 3];
    put(P[0], bx + Math.cos(ang) * d, by + Math.sin(ang) * d);
    for (i = 1; i < n; i++) put(P[i], (0.05 + 0.25 * r()) * W, (0.12 + 0.76 * r()) * H);
    for (i = 0; i < n; i++) put(P[n + i], (0.05 + 0.25 * r()) * W, (0.12 + 0.76 * r()) * H);
    var all = P.concat([m.ball]), it, a, b, dx, dy, dd, min, push;
    for (it = 0; it < 40; it++) {
      for (a = 0; a < all.length; a++) for (b = a + 1; b < all.length; b++) {
        dx = all[b].x - all[a].x; dy = all[b].y - all[a].y; dd = Math.sqrt(dx * dx + dy * dy) || 0.01; min = all[a].r + all[b].r + 3;
        if (dd < min) { push = (min - dd) / 2; dx /= dd; dy /= dd; if (all[a] !== m.ball) { all[a].x -= dx * push; all[a].y -= dy * push; } if (all[b] !== m.ball) { all[b].x += dx * push; all[b].y += dy * push; } }
      }
      for (a = 0; a < all.length; a++) { all[a].x = clamp(all[a].x, all[a].r + 2, W - all[a].r - 2); all[a].y = clamp(all[a].y, all[a].r + 2, H - all[a].r - 2); }
    }
    m.team = 0; m.mode = 'attack';
    return m;
  }
  function pick(count, rng) { var a = [], i, j, t; for (i = 0; i < NS * NP; i++) a.push(i); for (i = a.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return count >= a.length ? a : a.slice(0, count); }
  /* label een combinatie met de Trainer: {goal, s} */
  function label(n, c, rng, jit) { return Teacher.labelAtk(make(n, c, rng, jit, 0), TYC); }
  /* hoe vaak scoort het netwerk met de eerste flick? per balpositie een percentage */
  function measure(brain, n, idx, rng, chaos, jit) {
    var hit = new Array(NS).fill(0), cnt = new Array(NS).fill(0), k;
    for (k = 0; k < idx.length; k++) {
      var c = idx[k], s = Math.floor(c / NP) % NS, m = make(n, c, rng, jit || 0, chaos == null ? 1 : chaos), d = brain.decide(m, 0);
      cnt[s]++; if (!d) continue;
      m.flick(d.i, d.angle, d.power); m.simulate(); if (m.goal === 0) hit[s]++;
    }
    var th = 0, tc = 0; for (k = 0; k < NS; k++) { th += hit[k]; tc += cnt[k]; }
    return { rate: hit.map(function (h, i) { return cnt[i] ? h / cnt[i] : 0; }), total: tc ? th / tc : 0 };
  }

  var ALL = []; for (var q = 0; q < NS * NP; q++) ALL.push(q);
  return { XS: XS, NY: NY, NP: NP, NS: NS, N: NS * NP, spot: spot, make: make, pick: pick, label: label, measure: measure, ALL: ALL };
})();

var api = { RIM: RIM, W: W, H: H, GW: GW, NET: NET, PR: PR, BR: BR, POST: POST, VMAX: VMAX, DT: DT, GY0: GY0, GY1: GY1, NW: NW,
  Match: Match, Brain: Brain, SimpleBot: SimpleBot, Evolver: Evolver, playMatch: playMatch, playScenario: playScenario, scenarioSetup: scenarioSetup, scenarioFit: scenarioFit, KINDS: KINDS, Teacher: Teacher, Mistakes: Mistakes, Corners: Corners, Defend: Defend, Defend: Defend, BASIC: BASIC, SC_TURNS: SC_TURNS, fitnessOf: fitnessOf, WNAMES: WNAMES, WPRIOR: WPRIOR,
  benchmark: benchmark, blockDecide: blockDecide, openness: openness, OLD_NW: OLD_NW, mulberry32: mulberry32, gauss: gauss };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
