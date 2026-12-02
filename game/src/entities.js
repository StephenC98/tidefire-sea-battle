// The things that sail, fly and fire: player gunboat, enemy ships, shells, torpedoes, bombs and crates.

import { VIEW, LANES, PLAYER, ENEMY_TYPES } from './config.js';
import { sfx } from './audio.js';

const { width: W, height: H } = VIEW;

export function createPlayer() {
  return {
    x: W / 2,
    y: PLAYER.y,
    vx: 0,
    aim: 0,
    tilt: 0,
    cooldown: 0,
    recoil: 0,
    invuln: 0,
    shield: 0,
    twin: 0,
    dead: false,
  };
}

export function turretTip(p) {
  const tx = p.x + 16;
  const ty = p.y - 12;
  return { x: tx + Math.sin(p.aim) * 40, y: ty - Math.cos(p.aim) * 40, tx, ty };
}

// Aim, steer and fire from a control frame { move, aim, fire } that either a person or the autopilot fills.
export function updatePlayer(world, control, dt) {
  const p = world.player;
  if (p.dead) return;
  p.vx = control.move * PLAYER.speed;
  p.x = Math.max(PLAYER.minX, Math.min(PLAYER.maxX, p.x + p.vx * dt));
  p.tilt += (control.move * 0.06 - p.tilt) * Math.min(1, dt * 8);
  p.aim += (control.aim - p.aim) * Math.min(1, dt * 30);
  p.cooldown -= dt;
  p.recoil = Math.max(0, p.recoil - dt * 6);
  p.invuln = Math.max(0, p.invuln - dt);
  p.twin = Math.max(0, p.twin - dt);
  if (control.fire && p.cooldown <= 0) {
    fireCannon(world);
    p.cooldown = p.twin > 0 ? PLAYER.twinFireDelay : PLAYER.fireDelay;
  }
  if (Math.abs(p.vx) > 10 && world.rng.chance(0.5)) world.fx.wake(p.x - Math.sign(p.vx) * 50, p.y + 12, 1);
}

function fireCannon(world) {
  const p = world.player;
  const tip = turretTip(p);
  const angles = p.twin > 0 ? [p.aim - 0.07, p.aim, p.aim + 0.07] : [p.aim];
  for (const a of angles) {
    world.shells.push({ x: tip.x, y: tip.y, vx: Math.sin(a) * PLAYER.shellSpeed, vy: -Math.cos(a) * PLAYER.shellSpeed, big: false });
  }
  p.recoil = 1;
  world.fx.muzzle(tip.x, tip.y, p.aim);
  world.fx.addShake(0.8);
  if (!world.silent) sfx.cannon();
}

export function fireSalvo(world) {
  const p = world.player;
  const tip = turretTip(p);
  for (let i = 0; i < 13; i++) {
    const a = -1.0 + (i / 12) * 2.0;
    world.shells.push({ x: tip.tx, y: tip.ty, vx: Math.sin(a) * PLAYER.shellSpeed * 0.9, vy: -Math.cos(a) * PLAYER.shellSpeed * 0.9, big: true });
  }
  for (const b of world.shots) {
    world.fx.sparks(b.x, b.y, '#8fe8ff', 6);
    world.score += 10;
  }
  world.shots.length = 0;
  world.fx.shock(p.x, p.y - 10, '#7ef9ff', 900, 10, 0.9);
  world.fx.shock(p.x, p.y - 10, '#ffffff', 500, 4, 0.5);
  world.fx.flash = 0.35;
  world.fx.flashColor = '#7ef9ff';
  world.fx.addShake(14);
  if (!world.silent) sfx.salvo();
}

export function laneY(lane) {
  return LANES[Math.max(0, Math.min(LANES.length - 1, lane))];
}

export function spawnEnemy(world, spec) {
  const def = ENEMY_TYPES[spec.type];
  const rng = world.rng;
  let y;
  let scale;
  if (spec.type === 'bomber') {
    y = rng.range(70, 140);
    scale = 0.75;
  } else if (spec.type === 'ironmaw') {
    y = LANES[1].y + 30;
    scale = 0.85;
  } else {
    const lane = laneY(spec.lane);
    y = lane.y;
    scale = lane.scale;
  }
  const half = (def.length / 2) * scale + 20;
  const hpScale = spec.elite ? 2 : 1;
  const bossHp = def.hp + 25 * (Math.floor(world.wave / 5) - 1);
  const cd = def.cooldown || [3, 3];
  const e = {
    type: spec.type,
    def,
    lane: spec.lane,
    x: spec.dir > 0 ? -half : W + half,
    y,
    targetY: y,
    scale,
    targetScale: scale,
    dir: spec.dir,
    hp: spec.type === 'ironmaw' ? bossHp : (def.hp + (def.hp > 1 ? Math.floor(world.wave / 4) : 0)) * hpScale,
    maxHp: spec.type === 'ironmaw' ? bossHp : (def.hp + (def.hp > 1 ? Math.floor(world.wave / 4) : 0)) * hpScale,
    elite: spec.elite,
    cooldown: rng.range(cd[0] * 0.5, cd[1]),
    flash: 0,
    bobPhase: rng.range(0, 6),
    surface: spec.type === 'sub' ? 0 : 1,
    surfaceTimer: 0,
    pattern: 0,
    patternStep: 0,
  };
  world.enemies.push(e);
  if (spec.type === 'ironmaw') world.boss = e;
  return e;
}

function onScreen(e) {
  return e.x > 30 && e.x < W - 30;
}

export function updateEnemies(world, dt) {
  const heat = world.heat;
  for (const e of world.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    const half = (e.def.length / 2) * e.scale + 20;
    const speed = e.def.speed * heat.sailSpeed * (0.5 + e.scale * 0.5);

    if (e.type === 'ironmaw') {
      // Steams in, then patrols the middle of the sea.
      if (e.dir > 0 && e.x > W - 230) e.dir = -1;
      else if (e.dir < 0 && e.x < 230) e.dir = 1;
    } else if ((e.dir > 0 && e.x > W + half) || (e.dir < 0 && e.x < -half)) {
      // A ship that crosses the sea comes about one lane nearer to the shore: the threat closes in.
      e.dir = -e.dir;
      if (e.type !== 'bomber' && e.lane < LANES.length - 1) {
        e.lane++;
        e.targetY = LANES[e.lane].y;
        e.targetScale = LANES[e.lane].scale;
      }
    }
    e.x += e.dir * speed * dt;
    e.y += (e.targetY - e.y) * Math.min(1, dt * 2);
    e.scale += (e.targetScale - e.scale) * Math.min(1, dt * 2);

    if (e.type !== 'bomber' && world.rng.chance(0.6)) world.fx.wake(e.x - e.dir * (e.def.length / 2) * e.scale, e.y + 6 * e.scale, e.scale);

    if (e.type === 'sub') updateSubDive(e, dt);
    if (!e.def.fire || !onScreen(e)) continue;
    e.cooldown -= dt * heat.fireRate * (e.elite ? 1.4 : 1) * (0.6 + e.scale * 0.5);
    if (e.cooldown <= 0) {
      enemyFire(world, e);
      const cd = e.def.cooldown;
      e.cooldown = world.rng.range(cd[0], cd[1]);
    }
  }
}

function updateSubDive(e, dt) {
  // Subs run deep, surface to launch, then dive again. Shells pass over a dived sub.
  const want = e.surfaceTimer > 0 ? 1 : 0;
  e.surfaceTimer = Math.max(0, e.surfaceTimer - dt);
  e.surface += (want - e.surface) * Math.min(1, dt * 3);
  if (e.cooldown < 1.3) e.surfaceTimer = Math.max(e.surfaceTimer, 2.2);
}

function shot(world, e, x, y, angle, speed, extra = {}) {
  world.shots.push({ kind: 'shell', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 6, grazed: false, source: e.def.label, ...extra });
}

function aimAt(world, x, y) {
  const p = world.player;
  return Math.atan2(p.y - 10 - y, p.x - x);
}

function enemyFire(world, e) {
  const heat = world.heat;
  const gx = e.x + e.dir * (e.def.length * 0.25) * e.scale;
  const gy = e.y - 16 * e.scale;
  const base = 210 * heat.shotSpeed;
  if (e.type === 'gunboat') {
    shot(world, e, gx, gy, aimAt(world, gx, gy), base);
    if (e.elite) shot(world, e, gx, gy, aimAt(world, gx, gy) + 0.12, base * 0.9);
  } else if (e.type === 'destroyer') {
    const a = aimAt(world, gx, gy);
    const n = e.elite ? 5 : 3;
    for (let i = 0; i < n; i++) shot(world, e, gx, gy, a + (i - (n - 1) / 2) * 0.2, base * 0.9);
  } else if (e.type === 'sub') {
    world.shots.push({ kind: 'torpedo', x: e.x, y: e.y + 6, vx: 0, vy: 95 * heat.shotSpeed, r: 10, hp: 1, grazed: false, source: 'U-RAY TORPEDO' });
    if (!world.silent) sfx.torpedo();
    return;
  } else if (e.type === 'bomber') {
    world.shots.push({ kind: 'bomb', x: e.x, y: e.y + 10, vx: e.dir * 50, vy: 30, gravity: 150 * heat.shotSpeed, r: 9, hp: 1, grazed: false, source: 'SKY BOMB' });
    return;
  } else if (e.type === 'ironmaw') {
    ironmawPattern(world, e, base);
    return;
  }
  if (!world.silent) sfx.enemyFire();
}

// IRONMAW cycles through three readable attacks: aimed bursts, a wide fan, and a torpedo wall.
function ironmawPattern(world, e, base) {
  const step = e.patternStep++;
  const phase = Math.floor(step / 8) % 3;
  const gx = e.x + e.dir * 100 * e.scale;
  const gy = e.y - 40 * e.scale;
  if (phase === 0) {
    if (step % 8 < 5) shot(world, e, gx, gy, aimAt(world, gx, gy), base * 1.15, { r: 7, source: 'IRONMAW CANNON' });
  } else if (phase === 1) {
    if (step % 8 === 1 || step % 8 === 5) {
      const n = 11;
      for (let i = 0; i < n; i++) shot(world, e, e.x, gy, Math.PI / 2 + (i - (n - 1) / 2) * 0.17 + (step % 8 === 5 ? 0.085 : 0), base * 0.75, { r: 6, color: '#ff2f9e', source: 'IRONMAW FAN' });
    }
  } else if (step % 8 === 2) {
    for (let i = 0; i < 4; i++) {
      const x = 140 + i * 227 + world.rng.range(-40, 40);
      world.shots.push({ kind: 'torpedo', x, y: e.y + 20, vx: 0, vy: 110 * world.heat.shotSpeed, r: 10, hp: 1, grazed: false, source: 'IRONMAW TORPEDO' });
    }
    if (!world.silent) sfx.torpedo();
  }
  if (!world.silent) sfx.enemyFire();
}

export function updateProjectiles(world, dt) {
  for (const s of world.shells) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (world.rng.chance(0.7)) world.fx.trail(s.x, s.y, s.big ? '#8fd9ff' : '#bff9ff', s.big ? 4 : 2.5);
  }
  for (const b of world.shots) {
    if (b.gravity) b.vy += b.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.kind === 'shell' && world.rng.chance(0.5)) world.fx.trail(b.x, b.y, '#ff7a2e', 3);
    if (b.kind === 'torpedo' && world.rng.chance(0.5)) world.fx.wake(b.x, b.y - 18, 0.4);
  }
  world.shots = world.shots.filter((b) => b.y < H + 30 && b.x > -40 && b.x < W + 40);
}

export function spawnCrate(world, x, y, kind) {
  world.crates.push({ x, y, kind, vy: 55 });
}

export function updateCrates(world, dt) {
  for (const c of world.crates) c.y += c.vy * dt;
  world.crates = world.crates.filter((c) => c.y < H + 20);
}
