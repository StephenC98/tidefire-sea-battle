// Heads-up display and the full-screen cards: title, wave banners, pause and game over.

import { VIEW, COLORS, PLAYER } from './config.js';
import { drawLifeIcon } from './sprites.js';
import { multiplier } from './game.js';

const { width: W, height: H } = VIEW;
const FONT = 'Impact, "Arial Black", "Segoe UI Black", sans-serif';

function label(g, text, x, y, size, color, align = 'center', stroke = 5) {
  g.font = `900 ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.lineWidth = stroke;
  g.strokeStyle = 'rgba(5,2,15,0.85)';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}

function glowLabel(g, text, x, y, size, color, glow) {
  g.save();
  g.shadowColor = glow;
  g.shadowBlur = 24;
  label(g, text, x, y, size, color, 'center', 8);
  g.restore();
}

export function drawHud(g, world) {
  // Top strip.
  const bar = g.createLinearGradient(0, 0, 0, 64);
  bar.addColorStop(0, 'rgba(4,2,14,0.85)');
  bar.addColorStop(1, 'rgba(4,2,14,0)');
  g.fillStyle = bar;
  g.fillRect(0, 0, W, 64);

  // Wave number, top left.
  label(g, 'WAVE', 18, 22, 14, '#9fe9ff', 'left', 4);
  label(g, String(world.wave).padStart(2, '0'), 18, 54, 34, COLORS.hudAccent, 'left', 6);

  // Score, top centre.
  label(g, 'SCORE', W / 2, 20, 14, '#9fe9ff', 'center', 4);
  glowLabel(g, String(world.score).padStart(7, '0'), W / 2, 54, 38, '#ffffff', '#ff4fd8');
  const mult = multiplier(world);
  if (mult > 1) label(g, `x${mult} CHAIN`, W / 2 + 132, 52, 20, mult >= 6 ? '#ff6bd5' : '#ffe14d', 'left', 4);
  label(g, `HI ${String(Math.max(world.best, world.score)).padStart(7, '0')}`, W / 2 - 132, 52, 16, '#9fe9ff', 'right', 4);

  // Lives, top right corner.
  label(g, 'LIVES', W - 18, 22, 14, '#9fe9ff', 'right', 4);
  for (let i = 0; i < PLAYER.maxLives; i++) {
    if (i >= Math.max(world.lives, PLAYER.startLives)) break;
    drawLifeIcon(g, W - 34 - i * 36, 44, i < world.lives);
  }

  // Salvo charges and power-ups along the shore, bottom left.
  label(g, 'SALVO', 18, H - 7, 14, '#9fe9ff', 'left', 4);
  for (let i = 0; i < PLAYER.maxSalvos; i++) {
    g.fillStyle = i < world.salvos ? COLORS.hudAccent : 'rgba(255,255,255,0.15)';
    g.beginPath();
    g.arc(80 + i * 20, H - 12, 6, 0, Math.PI * 2);
    g.fill();
  }
  const p = world.player;
  if (p.twin > 0) label(g, `TWIN ${p.twin.toFixed(1)}`, 160, H - 7, 14, '#2ff3ff', 'left', 4);
  if (p.shield > 0) label(g, 'SHIELD', 250, H - 7, 14, '#7ef9ff', 'left', 4);
  label(g, 'MOVE A/D  AIM MOUSE  FIRE CLICK/SPACE  SALVO RIGHT-CLICK/SHIFT', W - 14, H - 7, 12, 'rgba(200,240,255,0.55)', 'right', 3);

  if (world.boss) drawBossBar(g, world.boss);
}

function drawBossBar(g, boss) {
  const w = 420;
  const x = W / 2 - w / 2;
  const y = 72;
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(x - 2, y - 2, w + 4, 14);
  g.fillStyle = '#ff2f5e';
  g.fillRect(x, y, w * Math.max(0, boss.hp / boss.maxHp), 10);
  label(g, 'IRONMAW', W / 2, y + 30, 16, '#ff9db0', 'center', 4);
}

export function drawBanner(g, world) {
  const b = world.banner;
  if (!b) return;
  const k = b.life / b.max;
  const appear = Math.min(1, (1 - k) * 8);
  const fade = Math.min(1, k * 4);
  g.save();
  g.globalAlpha = fade;
  const y = H * 0.42;
  g.fillStyle = 'rgba(5,2,15,0.55)';
  g.fillRect(0, y - 58, W * appear, 96);
  g.fillStyle = b.color;
  g.fillRect(0, y - 58, W * appear, 3);
  g.fillRect(W - W * appear, y + 35, W * appear, 3);
  const scale = 1 + (1 - appear) * 0.6;
  g.translate(W / 2, y);
  g.scale(scale, scale);
  glowLabel(g, b.text, 0, 0, 60, b.color, b.color);
  label(g, b.sub, 0, 30, 22, '#ffffff', 'center', 5);
  g.restore();
}

export function drawTitle(g, world, t) {
  g.fillStyle = 'rgba(4,2,14,0.45)';
  g.fillRect(0, 0, W, H);
  const bob = Math.sin(t * 2) * 4;
  g.save();
  g.translate(W / 2, 200 + bob);
  g.rotate(-0.03);
  glowLabel(g, 'TIDEFIRE', 0, 0, 120, '#ffe14d', '#ff4f6d');
  g.restore();
  label(g, 'A   S E A   B A T T L E   W A V E   S H O O T E R', W / 2, 246, 18, '#7ef9ff', 'center', 4);

  const lines = [
    ['A / D  or  ARROWS', 'steer your gunboat'],
    ['MOUSE', 'aim the cannon'],
    ['CLICK  or  SPACE', 'fire'],
    ['RIGHT-CLICK  or  SHIFT', 'tidal salvo: clears the sky'],
  ];
  g.fillStyle = 'rgba(5,2,15,0.6)';
  g.fillRect(W / 2 - 250, 278, 500, 150);
  lines.forEach(([k, v], i) => {
    label(g, k, W / 2 - 14, 310 + i * 32, 20, '#ffffff', 'right', 4);
    label(g, v, W / 2 + 14, 310 + i * 32, 18, '#9fe9ff', 'left', 4);
  });
  label(g, 'Chain hits for up to x8.  Far ships pay double.  Graze shells for bonus.', W / 2, 452, 16, '#ffb3e6', 'center', 4);
  if (Math.floor(t * 2.2) % 2 === 0) glowLabel(g, 'CLICK OR PRESS SPACE TO SAIL', W / 2, 500, 28, '#ffffff', '#2ff3ff');
  if (world.best > 0) label(g, `HI SCORE ${String(world.best).padStart(7, '0')}`, W / 2, 540, 18, '#ffe14d', 'center', 4);
}

export function drawGameOver(g, world, t) {
  const k = Math.min(1, (world.overT || 0) * 2);
  g.fillStyle = `rgba(20,0,10,${0.6 * k})`;
  g.fillRect(0, 0, W, H);
  g.save();
  g.globalAlpha = k;
  glowLabel(g, 'FLEET LOST', W / 2, 190, 96, '#ff2f5e', '#ff2f5e');
  label(g, 'FINAL SCORE', W / 2, 250, 22, '#9fe9ff', 'center', 4);
  glowLabel(g, String(world.score).padStart(7, '0'), W / 2, 318, 72, '#ffffff', '#ff4fd8');
  if (world.isNewBest) glowLabel(g, 'NEW HIGH SCORE!', W / 2, 360, 26, '#ffe14d', '#ffe14d');
  else label(g, `HI SCORE ${String(world.best).padStart(7, '0')}`, W / 2, 360, 20, '#ffe14d', 'center', 4);
  label(g, `WAVE REACHED ${world.wave}     SHIPS SUNK ${world.kills}     BEST CHAIN ${world.bestChain}`, W / 2, 400, 18, '#ffffff', 'center', 4);
  label(g, `SUNK BY ${world.deathReason}`, W / 2, 432, 18, '#ff9db0', 'center', 4);
  if (Math.floor(t * 2.2) % 2 === 0) glowLabel(g, 'CLICK OR PRESS SPACE TO SAIL AGAIN', W / 2, 500, 26, '#ffffff', '#2ff3ff');
  g.restore();
}

export function drawPause(g) {
  g.fillStyle = 'rgba(4,2,14,0.6)';
  g.fillRect(0, 0, W, H);
  glowLabel(g, 'PAUSED', W / 2, H / 2, 72, '#ffffff', '#2ff3ff');
  label(g, 'P or ESC to resume   M to mute', W / 2, H / 2 + 40, 18, '#9fe9ff', 'center', 4);
}
