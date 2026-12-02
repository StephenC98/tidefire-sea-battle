// Every ship, plane, shell and crate, drawn with canvas paths. Nothing is loaded from an image file.

import { COLORS } from './config.js';

function hullPath(g, L, h, bowRise = 8) {
  g.beginPath();
  g.moveTo(-L / 2, -h * 0.6);
  g.lineTo(L / 2 + bowRise, -h);
  g.lineTo(L / 2 - h * 0.8, h * 0.7);
  g.lineTo(-L / 2 + h * 0.6, h * 0.7);
  g.closePath();
}

function glowStroke(g, color, width, blur = 12) {
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
  g.restore();
}

function windows(g, x, y, count, gap, color = '#ffe66b') {
  g.fillStyle = color;
  for (let i = 0; i < count; i++) g.fillRect(x + i * gap, y, 3, 3);
}

function turret(g, x, y, r, angle, color) {
  g.fillStyle = COLORS.enemyDark;
  g.beginPath();
  g.arc(x, y, r, Math.PI, 0);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.stroke();
  g.save();
  g.translate(x, y - r * 0.4);
  g.rotate(angle);
  g.fillStyle = color;
  g.fillRect(0, -1.5, r * 2.2, 3);
  g.restore();
}

// Enemy ships sail facing their direction of travel; dir = 1 faces right.
export function drawEnemy(g, e, t) {
  g.save();
  g.translate(e.x, e.y + Math.sin(t * 2 + e.bobPhase) * 2 * e.scale);
  g.scale(e.scale * e.dir, e.scale);
  if (e.type !== 'bomber') g.rotate(Math.sin(t * 1.7 + e.bobPhase) * 0.03);
  const white = e.flash > 0;
  const trim = white ? '#ffffff' : e.elite ? '#d46bff' : COLORS.enemyTrim;
  const body = white ? '#ffffff' : COLORS.enemyDark;
  const red = white ? '#ffffff' : COLORS.enemy;
  const L = e.def.length;

  if (e.type === 'skiff') {
    hullPath(g, L, 9, 10);
    g.fillStyle = body;
    g.fill();
    glowStroke(g, red, 2.5);
    g.fillStyle = trim;
    g.fillRect(-8, -18, 22, 10);
    g.fillStyle = body;
    g.fillRect(-4, -16, 6, 5);
    g.fillStyle = red;
    g.fillRect(-L / 2 - 6, -6, 8, 8);
  } else if (e.type === 'gunboat') {
    hullPath(g, L, 12);
    g.fillStyle = body;
    g.fill();
    glowStroke(g, red, 3);
    g.fillStyle = '#3a1626';
    g.fillRect(-30, -28, 38, 18);
    g.strokeStyle = trim;
    g.lineWidth = 2;
    g.strokeRect(-30, -28, 38, 18);
    windows(g, -25, -22, 4, 8);
    g.fillStyle = trim;
    g.fillRect(-14, -44, 3, 16);
    turret(g, 28, -12, 8, -0.4, trim);
  } else if (e.type === 'destroyer') {
    hullPath(g, L, 14, 12);
    g.fillStyle = body;
    g.fill();
    glowStroke(g, red, 3);
    g.fillStyle = red;
    g.fillRect(-L / 2 + 10, -2, L - 30, 3);
    g.fillStyle = '#3a1626';
    g.fillRect(-40, -34, 60, 22);
    g.strokeStyle = trim;
    g.lineWidth = 2;
    g.strokeRect(-40, -34, 60, 22);
    windows(g, -34, -27, 6, 9);
    g.fillStyle = '#26101a';
    g.fillRect(-28, -50, 12, 16);
    g.fillRect(-6, -48, 12, 14);
    g.fillStyle = red;
    g.fillRect(-28, -50, 12, 4);
    g.fillRect(-6, -48, 12, 4);
    g.strokeStyle = trim;
    g.beginPath();
    g.moveTo(10, -34);
    g.lineTo(10, -66);
    g.moveTo(2, -58);
    g.lineTo(18, -58);
    g.stroke();
    turret(g, 46, -14, 9, -0.35, trim);
    turret(g, -58, -12, 8, -2.8, trim);
  } else if (e.type === 'sub') {
    const rise = e.surface; // 0 submerged .. 1 surfaced
    g.save();
    g.beginPath();
    g.rect(-L, -80, L * 2, 80 + 2);
    g.clip();
    g.translate(0, (1 - rise) * 22);
    g.beginPath();
    g.ellipse(0, 0, L / 2, 15, 0, Math.PI, 0);
    g.fillStyle = body;
    g.fill();
    glowStroke(g, red, 3);
    g.fillStyle = '#3a1626';
    g.beginPath();
    g.moveTo(-14, -12);
    g.lineTo(-10, -36);
    g.lineTo(14, -36);
    g.lineTo(20, -12);
    g.closePath();
    g.fill();
    g.strokeStyle = trim;
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = trim;
    g.fillRect(2, -54, 3, 18);
    g.fillRect(2, -54, 10, 3);
    g.fillStyle = white ? '#fff' : '#62f4ff';
    g.beginPath();
    g.arc(-30, -6, 3, 0, Math.PI * 2);
    g.arc(30, -6, 3, 0, Math.PI * 2);
    g.fill();
    g.restore();
  } else if (e.type === 'bomber') {
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(0, 0, L / 2, 9, 0, 0, Math.PI * 2);
    g.fill();
    glowStroke(g, red, 2.5);
    g.fillStyle = '#3a1626';
    g.beginPath();
    g.moveTo(-10, 0);
    g.lineTo(-26, 30);
    g.lineTo(-10, 30);
    g.lineTo(14, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = trim;
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.moveTo(-L / 2 + 6, -2);
    g.lineTo(-L / 2 - 4, -20);
    g.lineTo(-L / 2 + 14, -4);
    g.fillStyle = red;
    g.fill();
    g.fillStyle = '#9ff7ff';
    g.beginPath();
    g.ellipse(L / 2 - 14, -4, 8, 4, 0, 0, Math.PI * 2);
    g.fill();
    // spinning prop blur
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 2;
    g.beginPath();
    const p = Math.sin(t * 60) * 14;
    g.moveTo(L / 2 + 2, -p);
    g.lineTo(L / 2 + 2, p);
    g.stroke();
  } else if (e.type === 'ironmaw') {
    drawIronmaw(g, e, t, white);
  }
  g.restore();
}

function drawIronmaw(g, e, t, white) {
  const L = e.def.length;
  const body = white ? '#ffffff' : '#140910';
  const red = white ? '#ffffff' : '#ff2f5e';
  hullPath(g, L, 34, 26);
  g.fillStyle = body;
  g.fill();
  glowStroke(g, red, 5, 24);
  // Painted jaw at the bow.
  g.fillStyle = white ? '#fff' : '#ffe9e0';
  for (let i = 0; i < 7; i++) {
    const x = L / 2 - 70 + i * 11;
    g.beginPath();
    g.moveTo(x, -10);
    g.lineTo(x + 5, 6);
    g.lineTo(x + 10, -10);
    g.fill();
  }
  g.fillStyle = '#2a1020';
  g.fillRect(-120, -78, 170, 48);
  g.strokeStyle = '#ffb02e';
  g.lineWidth = 3;
  g.strokeRect(-120, -78, 170, 48);
  windows(g, -110, -66, 12, 13, '#ff5a1f');
  g.fillStyle = '#2a1020';
  g.fillRect(-70, -130, 60, 52);
  g.strokeRect(-70, -130, 60, 52);
  // Furnace core pulses brighter as it weakens.
  const pulse = 0.6 + 0.4 * Math.sin(t * (6 + (1 - e.hp / e.maxHp) * 10));
  g.save();
  g.shadowColor = '#ff2f5e';
  g.shadowBlur = 30 * pulse;
  g.fillStyle = white ? '#fff' : `rgba(255, ${80 + pulse * 120}, 60, 1)`;
  g.beginPath();
  g.arc(-40, -104, 13, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = '#1c0c14';
  g.fillRect(-150, -112, 22, 40);
  g.fillRect(70, -96, 22, 30);
  turret(g, 120, -36, 16, -0.5, '#ffb02e');
  turret(g, 160, -30, 12, -0.3, '#ffb02e');
  turret(g, -150, -34, 16, -2.7, '#ffb02e');
}

export function drawPlayer(g, p, t) {
  if (p.invuln > 0 && Math.floor(t * 18) % 2 === 0 && !p.dead) return;
  g.save();
  g.translate(p.x, p.y + Math.sin(t * 2.4) * 1.5);
  g.rotate(p.tilt);
  // Hull
  g.beginPath();
  g.moveTo(-54, -8);
  g.lineTo(58, -10);
  g.lineTo(44, 14);
  g.lineTo(-44, 14);
  g.closePath();
  g.fillStyle = COLORS.playerDark;
  g.fill();
  glowStroke(g, COLORS.player, 3, 18);
  g.fillStyle = COLORS.player;
  g.fillRect(-40, 2, 80, 3);
  // Cabin
  g.fillStyle = '#0f5c73';
  g.fillRect(-36, -26, 26, 18);
  g.strokeStyle = '#bdfcff';
  g.lineWidth = 2;
  g.strokeRect(-36, -26, 26, 18);
  g.fillStyle = '#eaffff';
  g.fillRect(-32, -21, 4, 4);
  g.fillRect(-24, -21, 4, 4);
  g.fillStyle = '#ffe14d';
  g.fillRect(-26, -38, 2, 12);
  g.fillRect(-26, -38, 9, 5);
  // Turret and barrel follow the aim.
  g.rotate(-p.tilt);
  g.translate(16, -12);
  g.save();
  g.rotate(p.aim);
  g.fillStyle = '#bdfcff';
  const recoil = p.recoil * 8;
  g.fillRect(-3, -40 + recoil, 6, 30);
  if (p.twin > 0) {
    g.fillRect(-11, -36 + recoil, 5, 26);
    g.fillRect(6, -36 + recoil, 5, 26);
  }
  g.restore();
  g.fillStyle = COLORS.playerDark;
  g.beginPath();
  g.arc(0, 0, 13, Math.PI, 0);
  g.fill();
  glowStroke(g, COLORS.player, 2, 10);
  g.restore();

  if (p.shield > 0) {
    g.save();
    g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 8);
    g.strokeStyle = '#7ef9ff';
    g.shadowColor = '#7ef9ff';
    g.shadowBlur = 20;
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(p.x, p.y - 8, 72, 44, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
}

export function drawShell(g, s) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = s.big ? '#8fd9ff' : COLORS.shell;
  g.shadowColor = COLORS.player;
  g.shadowBlur = 14;
  g.beginPath();
  g.arc(s.x, s.y, s.big ? 6 : 4, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function drawEnemyShot(g, b, t) {
  g.save();
  if (b.kind === 'torpedo') {
    g.translate(b.x, b.y);
    g.fillStyle = '#20131a';
    g.fillRect(-4, -14, 8, 26);
    g.fillStyle = Math.floor(t * 10) % 2 ? COLORS.danger : COLORS.torpedo;
    g.fillRect(-4, 8, 8, 5);
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-6, -16);
    g.lineTo(-10, -38);
    g.moveTo(6, -16);
    g.lineTo(10, -38);
    g.stroke();
  } else if (b.kind === 'bomb') {
    g.translate(b.x, b.y);
    g.fillStyle = '#20131a';
    g.beginPath();
    g.ellipse(0, 0, 6, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = COLORS.danger;
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = COLORS.danger;
    g.fillRect(-6, -14, 12, 3);
  } else {
    g.globalCompositeOperation = 'lighter';
    const r = b.r || 6;
    const grad = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r * 2.4);
    grad.addColorStop(0, '#fff6d0');
    grad.addColorStop(0.35, b.color || COLORS.enemyShell);
    grad.addColorStop(1, 'rgba(255,40,20,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(b.x, b.y, r * 2.4, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

const CRATE_LOOK = {
  twin: { color: '#2ff3ff', glyph: 'II' },
  shield: { color: '#7ef9ff', glyph: 'O' },
  repair: { color: '#5dff7a', glyph: '+' },
  salvo: { color: '#ffe14d', glyph: 'S' },
};

export function drawCrate(g, c, t) {
  const look = CRATE_LOOK[c.kind];
  g.save();
  g.translate(c.x, c.y + Math.sin(t * 4 + c.x) * 3);
  g.rotate(Math.sin(t * 2 + c.x) * 0.15);
  g.shadowColor = look.color;
  g.shadowBlur = 18;
  g.fillStyle = '#1b1426';
  g.fillRect(-14, -14, 28, 28);
  g.strokeStyle = look.color;
  g.lineWidth = 3;
  g.strokeRect(-14, -14, 28, 28);
  g.shadowBlur = 0;
  g.fillStyle = look.color;
  g.font = '900 16px Impact, "Arial Black", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(look.glyph, 0, 1);
  g.restore();
}

export function crateLabel(kind) {
  return { twin: 'TWIN GUNS', shield: 'SHIELD', repair: '+1 HULL', salvo: '+1 SALVO' }[kind];
}

export function crateColor(kind) {
  return CRATE_LOOK[kind].color;
}

// Small hull icon used by the HUD to count lives.
export function drawLifeIcon(g, x, y, filled) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.moveTo(-14, -2);
  g.lineTo(15, -3);
  g.lineTo(11, 5);
  g.lineTo(-11, 5);
  g.closePath();
  g.fillStyle = filled ? COLORS.player : 'rgba(255,255,255,0.12)';
  g.fill();
  g.fillRect(-8, -9, 8, 6);
  if (filled) {
    g.fillStyle = '#ffffff';
    g.fillRect(3, -11, 2, 8);
  }
  g.restore();
}
