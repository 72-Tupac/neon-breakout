// Neon Breakout — one-prompt mini browser game.
// Built from the single prompt in PROMPT.md for the make.fun bounty
// "The agent builds a game from one prompt".
// Node.js standard library only. No dependencies, no network calls.
// Run:  node main.ts            (serves the game at http://localhost:8080/)
//       PORT=3000 node main.ts  (custom port)
//       node main.ts --export game.html   (write a standalone page, no server needed)
//
// Grading sandbox mode (make.fun): when MAKEFUN_OUTPUT_DIR is set, the
// program copies POST.json from the repository root to the output
// directory and exits — that is all it has to do in the grader's sandbox:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// With MAKEFUN_OUTPUT_DIR unset it runs the game server / --export as usual.

import http from 'node:http';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR: string = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR: string | undefined = process.env.MAKEFUN_OUTPUT_DIR;
if (OUTPUT_DIR) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  try {
    copyFileSync(join(BOT_DIR, 'POST.json'), join(OUTPUT_DIR, 'POST.json'));
  } catch (err) {
    console.error(`POST.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
  process.exit(0);
}

const GAME_HTML: string = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Neon Breakout — built from one prompt</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; background: #05060f; color: #eaf2ff; font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; display: flex; flex-direction: column; align-items: center; padding: 24px 12px 40px; }
  h1 { margin: 0 0 4px; font-size: 30px; letter-spacing: 3px; background: linear-gradient(90deg, #2de2ff, #7b5cff, #ff2d78); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .sub { color: #8fa3c8; margin: 0 0 16px; font-size: 14px; }
  #wrap { width: min(800px, 96vw); }
  canvas { width: 100%; height: auto; display: block; border-radius: 12px; box-shadow: 0 0 40px rgba(45,226,255,0.25), 0 0 80px rgba(123,92,255,0.15); background: #0b1026; cursor: pointer; touch-action: none; }
  .toolbar { display: flex; gap: 10px; margin-top: 14px; }
  button { flex: 1; padding: 10px 14px; border-radius: 10px; border: 1px solid #2de2ff55; background: #101736; color: #eaf2ff; font-size: 15px; cursor: pointer; }
  button:hover { background: #182052; }
  .help { margin-top: 16px; color: #8fa3c8; font-size: 13px; line-height: 1.7; }
  .help b { color: #d7e6ff; }
  .foot { margin-top: 18px; color: #5b6b8c; font-size: 12px; }
  kbd { background: #1b2342; border: 1px solid #334; border-radius: 4px; padding: 1px 6px; font-family: monospace; }
</style>
</head>
<body>
  <div id="wrap">
    <h1>NEON BREAKOUT</h1>
    <p class="sub">A mini browser game built from one prompt</p>
    <canvas id="game" width="800" height="600"></canvas>
    <div class="toolbar">
      <button id="startBtn">Start / Pause</button>
      <button id="muteBtn">Sound: On</button>
      <button id="restartBtn">Restart</button>
    </div>
    <div class="help">
      <b>How to play:</b> move the paddle with your mouse, arrow keys, or touch. Bounce the ball to smash all the bricks. Catch falling capsules: <b>M</b> multi-ball, <b>W</b> wide paddle, <b>S</b> slow ball. You have 3 lives and 3 levels.<br>
      <kbd>Space</kbd> launch / start &nbsp; <kbd>P</kbd> pause &nbsp; <kbd>M</kbd> mute &nbsp; <kbd>R</kbd> restart
    </div>
    <div class="foot">Built from one prompt &middot; Node.js standard library only &middot; No external assets</div>
  </div>
<script>
(function () {
  'use strict';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 800, H = 600;
  var ROW_COLORS = ['#ff2d78', '#ff9f1c', '#ffe93c', '#2de2ff', '#7b5cff'];
  var ROW_POINTS = [50, 40, 30, 20, 10];

  // ---------- audio (WebAudio, no assets) ----------
  var audioCtx = null;
  var muted = false;
  function beep(freq, dur, type, vol) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.value = vol || 0.05;
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }
  function sfx(name) {
    if (name === 'paddle') beep(220, 0.07, 'square', 0.05);
    else if (name === 'brick') beep(440 + Math.random() * 220, 0.08, 'square', 0.06);
    else if (name === 'wall') beep(180, 0.05, 'square', 0.04);
    else if (name === 'lose') beep(110, 0.35, 'sawtooth', 0.07);
    else if (name === 'power') { beep(660, 0.08, 'sine', 0.06); setTimeout(function () { beep(880, 0.12, 'sine', 0.06); }, 80); }
    else if (name === 'win') { beep(523, 0.12, 'sine', 0.06); setTimeout(function () { beep(659, 0.12, 'sine', 0.06); }, 120); setTimeout(function () { beep(784, 0.2, 'sine', 0.06); }, 240); }
  }

  // ---------- state ----------
  var state = 'menu'; // menu | serving | playing | paused | over | win
  var score = 0, lives = 3, level = 1, highScore = 0;
  try { highScore = parseInt(localStorage.getItem('neonBreakoutHigh') || '0', 10) || 0; } catch (e) {}
  var bricks = [], particles = [], powerups = [], balls = [], trail = [];
  var stars = [];
  var keys = {};
  var mouseX = null;
  var shake = 0;
  var slowUntil = 0;
  var i, s;
  for (i = 0; i < 90; i++) {
    stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + 0.4, tw: Math.random() * Math.PI * 2, sp: 0.5 + Math.random() * 1.5 });
  }
  var paddle = { x: W / 2 - 55, y: H - 42, w: 110, h: 14, baseW: 110, wideUntil: 0 };

  // ---------- level / entities ----------
  function buildLevel(n) {
    bricks = [];
    var rows = n >= 3 ? 6 : 5;
    var cols = 10, bw = 72, bh = 22, gapX = 6, gapY = 8;
    var totalW = cols * bw + (cols - 1) * gapX;
    var x0 = (W - totalW) / 2, y0 = 64;
    var r, c, hp;
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        hp = (n >= 2 && r < 2) ? 2 : 1;
        bricks.push({ x: x0 + c * (bw + gapX), y: y0 + r * (bh + gapY), w: bw, h: bh, color: ROW_COLORS[r % ROW_COLORS.length], points: ROW_POINTS[r % ROW_POINTS.length], hp: hp, alive: true });
      }
    }
  }
  function newBall(x, y, angle) {
    var sp = 5 + (level - 1) * 0.8;
    return { x: x, y: y, r: 8, dx: Math.sin(angle) * sp, dy: -Math.cos(angle) * sp, speed: sp };
  }
  function serveBall() {
    balls = [newBall(paddle.x + paddle.w / 2, paddle.y - 12, (Math.random() * 0.6 - 0.3))];
    trail = [];
    state = 'serving';
  }
  function spawnParticles(x, y, color, n) {
    var k, a, sp;
    for (k = 0; k < n; k++) {
      a = Math.random() * Math.PI * 2;
      sp = 1 + Math.random() * 3.5;
      particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: 0.02 + Math.random() * 0.03, color: color, size: 2 + Math.random() * 3 });
    }
  }
  function spawnPowerup(x, y) {
    var types = ['M', 'W', 'S'];
    var t = types[Math.floor(Math.random() * types.length)];
    powerups.push({ x: x, y: y, vy: 2.4, type: t, w: 30, h: 16 });
  }
  function applyPowerup(t) {
    sfx('power');
    var k, b;
    if (t === 'M') {
      var extras = [];
      for (k = 0; k < balls.length; k++) {
        b = balls[k];
        extras.push({ x: b.x, y: b.y, r: b.r, dx: -b.dx * 0.9, dy: b.dy, speed: b.speed });
        extras.push({ x: b.x, y: b.y, r: b.r, dx: b.dx * 0.6, dy: -Math.abs(b.dy), speed: b.speed });
      }
      balls = balls.concat(extras);
    } else if (t === 'W') {
      paddle.w = 160;
      paddle.wideUntil = performance.now() + 10000;
    } else if (t === 'S') {
      slowUntil = performance.now() + 8000;
      for (k = 0; k < balls.length; k++) { balls[k].dx *= 0.7; balls[k].dy *= 0.7; }
    }
  }
  function saveHigh() {
    if (score > highScore) {
      highScore = score;
      try { localStorage.setItem('neonBreakoutHigh', String(highScore)); } catch (e) {}
    }
  }

  // ---------- update ----------
  function update(dt) {
    var now = performance.now();
    if (paddle.wideUntil && now > paddle.wideUntil) { paddle.w = paddle.baseW; paddle.wideUntil = 0; }
    var speed = 9;
    if (keys['ArrowLeft'] || keys['a']) paddle.x -= speed;
    if (keys['ArrowRight'] || keys['d']) paddle.x += speed;
    if (mouseX !== null) {
      var target = mouseX - paddle.w / 2;
      paddle.x += (target - paddle.x) * 0.4;
    }
    if (paddle.x < 8) paddle.x = 8;
    if (paddle.x > W - paddle.w - 8) paddle.x = W - paddle.w - 8;
    if (state === 'serving') {
      balls[0].x = paddle.x + paddle.w / 2;
      balls[0].y = paddle.y - 12;
      return;
    }
    if (state !== 'playing') return;
    var bi, b, j, br;
    for (bi = balls.length - 1; bi >= 0; bi--) {
      b = balls[bi];
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      if (b.x - b.r < 6) { b.x = 6 + b.r; b.dx = Math.abs(b.dx); sfx('wall'); }
      if (b.x + b.r > W - 6) { b.x = W - 6 - b.r; b.dx = -Math.abs(b.dx); sfx('wall'); }
      if (b.y - b.r < 6) { b.y = 6 + b.r; b.dy = Math.abs(b.dy); sfx('wall'); }
      if (b.dy > 0 && b.y + b.r >= paddle.y && b.y + b.r <= paddle.y + paddle.h + 10 && b.x >= paddle.x - 4 && b.x <= paddle.x + paddle.w + 4) {
        var rel = (b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
        if (rel > 1) rel = 1;
        if (rel < -1) rel = -1;
        var ang = rel * (Math.PI / 3);
        var sp2 = Math.sqrt(b.dx * b.dx + b.dy * b.dy);
        b.dx = Math.sin(ang) * sp2;
        b.dy = -Math.cos(ang) * sp2;
        b.y = paddle.y - b.r - 1;
        sfx('paddle');
      }
      for (j = 0; j < bricks.length; j++) {
        br = bricks[j];
        if (!br.alive) continue;
        if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
          var overlapL = (b.x + b.r) - br.x;
          var overlapR = (br.x + br.w) - (b.x - b.r);
          var overlapT = (b.y + b.r) - br.y;
          var overlapB = (br.y + br.h) - (b.y - b.r);
          var minX = Math.min(overlapL, overlapR);
          var minY = Math.min(overlapT, overlapB);
          if (minX < minY) { b.dx = overlapL < overlapR ? -Math.abs(b.dx) : Math.abs(b.dx); }
          else { b.dy = overlapT < overlapB ? -Math.abs(b.dy) : Math.abs(b.dy); }
          br.hp -= 1;
          if (br.hp <= 0) {
            br.alive = false;
            score += br.points;
            spawnParticles(b.x, b.y, br.color, 14);
            shake = 5;
            if (Math.random() < 0.18) spawnPowerup(br.x + br.w / 2, br.y + br.h / 2);
          } else {
            spawnParticles(b.x, b.y, br.color, 6);
          }
          sfx('brick');
          break;
        }
      }
      if (b.y - b.r > H + 20) { balls.splice(bi, 1); }
    }
    if (balls.length > 0) {
      trail.push({ x: balls[0].x, y: balls[0].y });
      if (trail.length > 14) trail.shift();
    }
    var pi, p;
    for (pi = powerups.length - 1; pi >= 0; pi--) {
      p = powerups[pi];
      p.y += p.vy * dt;
      if (p.y + p.h >= paddle.y && p.y <= paddle.y + paddle.h && p.x + p.w / 2 >= paddle.x && p.x - p.w / 2 <= paddle.x + paddle.w) {
        applyPowerup(p.type);
        powerups.splice(pi, 1);
      } else if (p.y > H + 20) { powerups.splice(pi, 1); }
    }
    var qi, pt;
    for (qi = particles.length - 1; qi >= 0; qi--) {
      pt = particles[qi];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 0.05 * dt;
      pt.life -= pt.decay * dt;
      if (pt.life <= 0) particles.splice(qi, 1);
    }
    if (shake > 0) shake *= 0.88;
    if (balls.length === 0) {
      lives -= 1;
      sfx('lose');
      if (lives <= 0) {
        state = 'over';
        saveHigh();
      } else {
        serveBall();
      }
      return;
    }
    var remaining = 0, ri;
    for (ri = 0; ri < bricks.length; ri++) if (bricks[ri].alive) remaining++;
    if (remaining === 0) {
      score += 500;
      if (level >= 3) {
        state = 'win';
        sfx('win');
        saveHigh();
      } else {
        level += 1;
        buildLevel(level);
        serveBall();
      }
    }
  }

  // ---------- draw ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function centerText(text, y, font, color, glow) {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 22; }
    ctx.fillStyle = color;
    ctx.fillText(text, W / 2, y);
    ctx.shadowBlur = 0;
  }
  function overlay() {
    ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
    ctx.fillRect(0, 0, W, H);
  }
  function drawBricks() {
    var k, br;
    for (k = 0; k < bricks.length; k++) {
      br = bricks[k];
      if (!br.alive) continue;
      ctx.shadowColor = br.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = br.color;
      ctx.globalAlpha = br.hp === 2 ? 1 : 0.92;
      ctx.fillRect(br.x, br.y, br.w, br.h);
      if (br.hp === 2) {
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(br.x + 5, br.y + 5, br.w - 10, br.h - 10);
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  function drawPaddle() {
    var g = ctx.createLinearGradient(paddle.x, 0, paddle.x + paddle.w, 0);
    g.addColorStop(0, '#2de2ff');
    g.addColorStop(0.5, '#7b5cff');
    g.addColorStop(1, '#ff2d78');
    ctx.shadowColor = '#2de2ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = g;
    rr(paddle.x, paddle.y, paddle.w, paddle.h, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  function drawBalls() {
    var ti, t;
    for (ti = 0; ti < trail.length; ti++) {
      t = trail[ti];
      ctx.globalAlpha = (ti / trail.length) * 0.35;
      ctx.fillStyle = '#2de2ff';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    var bi, b, g2;
    for (bi = 0; bi < balls.length; bi++) {
      b = balls[bi];
      ctx.shadowColor = '#2de2ff';
      ctx.shadowBlur = 20;
      g2 = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
      g2.addColorStop(0, '#ffffff');
      g2.addColorStop(0.6, '#9beeff');
      g2.addColorStop(1, '#2de2ff');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  function drawParticles() {
    var k, pt;
    for (k = 0; k < particles.length; k++) {
      pt = particles[k];
      ctx.globalAlpha = Math.max(pt.life, 0);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }
  function drawPowerups() {
    var k, p, col;
    for (k = 0; k < powerups.length; k++) {
      p = powerups[k];
      col = p.type === 'M' ? '#ff2d78' : (p.type === 'W' ? '#2de2ff' : '#37e08b');
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.fillStyle = col;
      rr(p.x - p.w / 2, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b1026';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.type, p.x, p.y + p.h / 2 + 1);
    }
  }
  function drawHUD() {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillStyle = '#d7e6ff';
    ctx.fillText('SCORE ' + score, 16, 16);
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL ' + level, W / 2, 16);
    ctx.textAlign = 'right';
    ctx.fillText('HI ' + highScore, W - 16, 16);
    var li;
    for (li = 0; li < lives; li++) {
      ctx.beginPath();
      ctx.arc(W - 24 - li * 22, 52, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ff2d78';
      ctx.shadowColor = '#ff2d78';
      ctx.shadowBlur = 10;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = muted ? '#ff9f1c' : '#5b6b8c';
    ctx.fillText(muted ? 'MUTED (M)' : 'SOUND ON (M)', W - 16, H - 28);
  }
  function drawMenu() {
    overlay();
    centerText('NEON BREAKOUT', 190, 'bold 54px "Courier New", monospace', '#2de2ff', '#2de2ff');
    centerText('Smash every brick. Catch power-ups. Clear 3 levels.', 250, '18px "Courier New", monospace', '#d7e6ff', null);
    centerText('Move: mouse / arrow keys / touch', 300, '16px "Courier New", monospace', '#8fa3c8', null);
    centerText('M multi-ball    W wide paddle    S slow ball', 330, '16px "Courier New", monospace', '#8fa3c8', null);
    centerText('CLICK OR PRESS SPACE TO START', 400, 'bold 20px "Courier New", monospace', '#ffe93c', '#ffe93c');
    if (highScore > 0) centerText('HIGH SCORE  ' + highScore, 450, '16px "Courier New", monospace', '#ff9f1c', null);
  }
  function drawHint() {
    centerText('CLICK OR PRESS SPACE TO LAUNCH', 480, 'bold 18px "Courier New", monospace', '#ffe93c', '#ffe93c');
  }
  function drawPaused() {
    overlay();
    centerText('PAUSED', 260, 'bold 48px "Courier New", monospace', '#d7e6ff', '#7b5cff');
    centerText('Press P to resume', 330, '18px "Courier New", monospace', '#8fa3c8', null);
  }
  function drawOver() {
    overlay();
    centerText('GAME OVER', 230, 'bold 52px "Courier New", monospace', '#ff2d78', '#ff2d78');
    centerText('SCORE  ' + score + '    HIGH  ' + highScore, 300, '20px "Courier New", monospace', '#d7e6ff', null);
    centerText('Press R to play again', 360, '18px "Courier New", monospace', '#8fa3c8', null);
  }
  function drawWin() {
    overlay();
    centerText('YOU WIN!', 230, 'bold 52px "Courier New", monospace', '#ffe93c', '#ffe93c');
    centerText('SCORE  ' + score + '    HIGH  ' + highScore, 300, '20px "Courier New", monospace', '#d7e6ff', null);
    centerText('Press R to play again', 360, '18px "Courier New", monospace', '#8fa3c8', null);
  }
  function draw() {
    ctx.save();
    if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1026');
    g.addColorStop(0.55, '#141b3d');
    g.addColorStop(1, '#0a0a18');
    ctx.fillStyle = g;
    ctx.fillRect(-10, -10, W + 20, H + 20);
    var si, st;
    for (si = 0; si < stars.length; si++) {
      st = stars[si];
      st.tw += 0.02 * st.sp;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(st.tw);
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(45,226,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    drawBricks();
    drawPowerups();
    drawPaddle();
    drawBalls();
    drawParticles();
    drawHUD();
    if (state === 'menu') drawMenu();
    else if (state === 'serving') drawHint();
    else if (state === 'paused') drawPaused();
    else if (state === 'over') drawOver();
    else if (state === 'win') drawWin();
    ctx.restore();
  }

  // ---------- flow / input ----------
  function startGame() {
    score = 0;
    lives = 3;
    level = 1;
    paddle.w = paddle.baseW;
    paddle.wideUntil = 0;
    slowUntil = 0;
    particles = [];
    powerups = [];
    buildLevel(1);
    serveBall();
  }
  function togglePause() {
    if (state === 'playing') state = 'paused';
    else if (state === 'paused') state = 'playing';
  }
  function primaryAction() {
    if (state === 'menu' || state === 'over' || state === 'win') startGame();
    else if (state === 'serving') state = 'playing';
    else if (state === 'paused') state = 'playing';
  }
  var startBtn = document.getElementById('startBtn');
  var muteBtn = document.getElementById('muteBtn');
  var restartBtn = document.getElementById('restartBtn');
  function updateMuteBtn() { muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On'; }
  startBtn.addEventListener('click', function () {
    if (state === 'playing') state = 'paused';
    else primaryAction();
  });
  muteBtn.addEventListener('click', function () { muted = !muted; updateMuteBtn(); });
  restartBtn.addEventListener('click', function () { startGame(); });
  document.addEventListener('keydown', function (e) {
    keys[e.key] = true;
    if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); primaryAction(); }
    else if (e.key === 'p' || e.key === 'P') togglePause();
    else if (e.key === 'm' || e.key === 'M') { muted = !muted; updateMuteBtn(); }
    else if (e.key === 'r' || e.key === 'R') { if (state === 'over' || state === 'win') startGame(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault();
  });
  document.addEventListener('keyup', function (e) { keys[e.key] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  function canvasPos(clientX) {
    var rect = canvas.getBoundingClientRect();
    return (clientX - rect.left) * (W / rect.width);
  }
  canvas.addEventListener('mousemove', function (e) { mouseX = canvasPos(e.clientX); });
  canvas.addEventListener('click', function () { primaryAction(); });
  canvas.addEventListener('touchmove', function (e) { e.preventDefault(); mouseX = canvasPos(e.touches[0].clientX); }, { passive: false });
  canvas.addEventListener('touchstart', function (e) { mouseX = canvasPos(e.touches[0].clientX); primaryAction(); }, { passive: true });

  // ---------- main loop ----------
  var last = 0;
  function loop(t) {
    var dt = 1;
    if (last) { dt = Math.min((t - last) / 16.7, 3); }
    last = t;
    if (state === 'playing' || state === 'serving') {
      update(dt);
    } else {
      var qi, pt;
      for (qi = particles.length - 1; qi >= 0; qi--) {
        pt = particles[qi];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= pt.decay;
        if (pt.life <= 0) particles.splice(qi, 1);
      }
    }
    draw();
    requestAnimationFrame(loop);
  }
  buildLevel(1);
  balls = [newBall(paddle.x + paddle.w / 2, paddle.y - 12, 0)];
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

const PORT: number = Number(process.env.PORT || 8080);

function sendHtml(res: http.ServerResponse): void {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(GAME_HTML);
}

const server: http.Server = http.createServer(
  (req: http.IncomingMessage, res: http.ServerResponse): void => {
    const url: string = req.url || '/';
    const path: string = url.split('?')[0];
    if (req.method === 'GET' && (path === '/' || path === '/game.html' || path === '/index.html')) {
      sendHtml(res);
    } else if (req.method === 'GET' && path === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true,"game":"neon-breakout"}');
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found. Open / to play Neon Breakout.');
    }
  }
);

function printUsage(): void {
  console.log('Neon Breakout — one-prompt mini browser game');
  console.log('');
  console.log('Usage:');
  console.log('  node main.ts                  Start the game server (default port 8080)');
  console.log('  PORT=3000 node main.ts        Start on a custom port');
  console.log('  node main.ts --export game.html    Write a standalone game.html and exit');
  console.log('  node main.ts --help           Show this help');
}

const args: string[] = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  printUsage();
  process.exit(0);
}
const exportIndex: number = args.indexOf('--export');
if (exportIndex !== -1) {
  const outPath: string = args[exportIndex + 1] || 'game.html';
  writeFileSync(outPath, GAME_HTML, 'utf-8');
  console.log('Wrote standalone game to ' + outPath + ' — open it in any browser, no server needed.');
  process.exit(0);
}
server.listen(PORT, (): void => {
  console.log('Neon Breakout running at http://localhost:' + PORT + '/');
  console.log('Health check: http://localhost:' + PORT + '/health');
});
