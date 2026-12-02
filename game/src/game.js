// The rules: run state, waves, collisions, scoring chains, grazes, crates, lives and game over.

import { VIEW, PLAYER, CHAIN, SCORE, LANES, MOODS, CRATES, STEP } from './config.js';
import { createRng } from './rng.js';
import { createEffects } from './particles.js';
import { planWave, waveHeat, isBossWave } from './waves.js';
import { createPlayer, updatePlayer, fireSalvo, spawnEnemy, updateEnemies, updateProjectiles, spawnCrate, updateCrates } from './entities.js';
import { crateLabel, crateColor } from './sprites.js';
import { sfx, startMusic, stopMusic } from './audio.js';

const { width: W, height: H } = VIEW;

export function createWorld(seed = 1, { silent = false, demo = false } = {}) {
  const rng = createRng(seed);
  const world = {
    rng,
    fx: createEffects(createRng(seed * 7919 + 13)),
    silent,
    demo,
    mode: demo ? 'title' : 'play',
    t: 0,
    player: createPlayer(),
    enemies: [],
    shells: [],
    shots: [],
    crates: [],
    boss: null,
    score: 0,
    best: 0,
    wave: 0,
    lives: PLAYER.startLives,
    salvos: PLAYER.startSalvos,
    chain: 0,
    bestChain: 0,
    kills: 0,
    waveState: 'fight',
    waveTimer: 0,
    waveT: 0,
    spawns: [],
    spawnIndex: 0,
    waveHits: 0,
    heat: waveHeat(1),
    banner: null,
    deathReason: '',
    deathTimer: 0,
    lightning: null,
    lightningTimer: 3,
    events: [],
  };
  startWave(world, 1);
  return world;
}

export function mood(world) {
  return MOODS[(Math.max(1, world.wave) - 1) % MOODS.length];
}

export function multiplier(world) {
  return Math.min(CHAIN.maxMult, 1 + Math.floor(world.chain / CHAIN.perStep));
}

export function startWave(world, n) {
  world.wave = n;
  world.heat = waveHeat(n);
  world.spawns = planWave(n, world.rng);
  world.spawnIndex = 0;
  world.waveT = 0;
  world.waveHits = 0;
  world.waveState = 'fight';
  world.boss = null;
  if (isBossWave(n)) {
    world.banner = { text: 'WARNING', sub: 'IRONMAW RISES', life: 3, max: 3, color: '#ff2f5e' };
    if (!world.silent) sfx.bossWarn();
  } else {
    world.banner = { text: `WAVE ${n}`, sub: mood(world).name, life: 2.2, max: 2.2, color: '#ffe14d' };
  }
}

function addScore(world, points) {
  world.score += Math.round(points);
}

function hitEnemy(world, e, shell) {
  const sunkSub = e.type === 'sub' && e.surface < 0.45;
  if (sunkSub) return false; // dived: the shell passes over
  e.hp -= shell.big ? 2 : 1;
  e.flash = 0.08;
  world.chain++;
  world.bestChain = Math.max(world.bestChain, world.chain);
  world.fx.sparks(shell.x, shell.y, '#fff6a8', 8);
  if (!world.silent) sfx.hit();
  if (e.hp <= 0) killEnemy(world, e);
  return true;
}

function killEnemy(world, e) {
  const laneWorth = e.type === 'bomber' ? 1.8 : e.type === 'ironmaw' ? 1 : LANES[Math.max(0, e.lane)].worth;
  const mult = multiplier(world);
  const points = e.def.points * laneWorth * mult * (e.elite ? 2 : 1);
  addScore(world, points);
  world.kills++;
  const big = e.type === 'ironmaw' || e.type === 'destroyer';
  world.fx.explosion(e.x, e.y - 10 * e.scale, e.scale * (e.type === 'ironmaw' ? 2.2 : 1), big);
  world.fx.text(e.x, e.y - 40 * e.scale, `${Math.round(points)}${mult > 1 ? ` x${mult}` : ''}`, mult >= 4 ? '#ff6bd5' : '#ffe14d', 16 + mult * 2);
  if (e.type === 'ironmaw') {
    for (let i = 0; i < 6; i++) world.fx.explosion(e.x + world.rng.range(-150, 150), e.y - world.rng.range(0, 80), 1.2, true);
    world.banner = { text: 'IRONMAW SUNK', sub: `+${Math.round(points)}`, life: 2.5, max: 2.5, color: '#ff6bd5' };
    world.boss = null;
  }
  if (!world.silent) sfx.explode(big);
  e.dead = true;
  const dropChance = e.type === 'ironmaw' ? 1 : 0.1 + (world.kills % 9 === 0 ? 1 : 0);
  if (world.rng.chance(dropChance)) spawnCrate(world, e.x, e.y - 10, world.rng.pick(CRATES));
}

function breakChain(world) {
  if (world.chain >= CHAIN.perStep) world.fx.text(world.player.x, world.player.y - 70, 'CHAIN BROKEN', '#ff7a7a', 14);
  world.chain = 0;
}

function hitPlayer(world, b) {
  const p = world.player;
  if (p.invuln > 0 || p.dead) return;
  if (p.shield > 0) {
    p.shield = 0;
    p.invuln = 0.8;
    world.fx.shock(p.x, p.y - 8, '#7ef9ff', 400, 6, 0.5);
    if (!world.silent) sfx.hit();
    return;
  }
  world.waveHits++;
  breakChain(world);
  world.fx.explosion(p.x, p.y - 6, 1.3, true);
  world.fx.flashColor = '#ff2f5e';
  world.fx.flash = 0.6;
  if (!world.silent) sfx.playerHit();
  // Clear the shots around the wreck so a respawn is never an instant second death.
  world.shots = world.shots.filter((s) => Math.hypot(s.x - p.x, s.y - p.y) > 220);
  world.deathReason = b.source || 'ENEMY FIRE';
  world.fx.text(p.x, p.y - 80, `HIT BY ${world.deathReason}`, '#ff2f5e', 18);
  if (world.demo) {
    p.invuln = PLAYER.invulnTime;
    return;
  }
  world.lives--;
  if (world.lives <= 0) {
    p.dead = true;
    world.deathTimer = 1.4;
  } else {
    p.invuln = PLAYER.invulnTime;
  }
}

function collectCrate(world, c) {
  const p = world.player;
  if (c.kind === 'twin') p.twin = 10;
  if (c.kind === 'shield') p.shield = 1;
  if (c.kind === 'repair') world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
  if (c.kind === 'salvo') world.salvos = Math.min(PLAYER.maxSalvos, world.salvos + 1);
  addScore(world, SCORE.crate * multiplier(world));
  world.fx.text(c.x, c.y - 24, crateLabel(c.kind), crateColor(c.kind), 18);
  world.fx.shock(c.x, c.y, crateColor(c.kind), 220, 4, 0.4);
  if (!world.silent) sfx.pickup();
}

function resolveCollisions(world) {
  const p = world.player;

  // Player shells against ships, planes, torpedoes and bombs.
  for (const s of world.shells) {
    for (const e of world.enemies) {
      if (e.dead) continue;
      const half = (e.def.length / 2) * e.scale;
      const top = e.type === 'bomber' ? 14 : e.type === 'ironmaw' ? 120 : 40;
      if (Math.abs(s.x - e.x) < half && s.y > e.y - top * e.scale && s.y < e.y + 14 * e.scale) {
        if (hitEnemy(world, e, s)) {
          s.dead = true;
          break;
        }
      }
    }
    if (s.dead) continue;
    for (const b of world.shots) {
      if (b.hp && Math.hypot(s.x - b.x, s.y - b.y) < b.r + 8) {
        b.dead = true;
        s.dead = true;
        world.chain++;
        addScore(world, SCORE.torpedo * multiplier(world));
        world.fx.explosion(b.x, b.y, 0.45);
        if (!world.silent) sfx.explode(false);
        break;
      }
    }
    if (!s.dead && (s.y < -10 || s.x < -10 || s.x > W + 10)) {
      s.dead = true;
      breakChain(world);
    }
  }

  // Enemy fire against the player: a hit, or a graze that pays for flying close.
  if (!p.dead) {
    const cx = p.x;
    const cy = p.y - 8;
    for (const b of world.shots) {
      if (b.dead) continue;
      const d = Math.hypot(b.x - cx, (b.y - cy) * 1.4);
      if (d < PLAYER.hitRadius + b.r) {
        b.dead = true;
        hitPlayer(world, b);
      } else if (d < PLAYER.grazeRadius && !b.grazed && p.invuln <= 0) {
        b.grazed = true;
        addScore(world, SCORE.graze * multiplier(world));
        world.fx.sparks(b.x, b.y, '#7ef9ff', 6);
        world.fx.text(cx + (b.x < cx ? -40 : 40), cy - 40, 'GRAZE', '#7ef9ff', 13);
        if (!world.silent) sfx.graze();
      }
    }
    for (const c of world.crates) {
      if (Math.hypot(c.x - cx, c.y - cy) < 56) {
        c.dead = true;
        collectCrate(world, c);
      }
    }
  }

  for (const b of world.shots) {
    if (!b.dead && b.kind !== 'shell' && b.y > H - 26) {
      b.dead = true;
      world.fx.splash(b.x, b.y, 1);
    }
  }

  world.shells = world.shells.filter((s) => !s.dead);
  world.shots = world.shots.filter((b) => !b.dead);
  world.crates = world.crates.filter((c) => !c.dead);
  world.enemies = world.enemies.filter((e) => !e.dead);
}

function updateWave(world, dt) {
  world.waveT += dt;
  if (world.waveState === 'fight') {
    while (world.spawnIndex < world.spawns.length && world.spawns[world.spawnIndex].at <= world.waveT) {
      spawnEnemy(world, world.spawns[world.spawnIndex++]);
    }
    if (world.spawnIndex >= world.spawns.length && world.enemies.length === 0 && !world.player.dead) {
      world.waveState = 'clear';
      world.waveTimer = 3.2;
      const perfect = world.waveHits === 0;
      const bonus = SCORE.waveClear * world.wave + (perfect ? SCORE.perfectWave : 0);
      addScore(world, bonus);
      world.salvos = Math.min(PLAYER.maxSalvos, world.salvos + 1);
      world.banner = { text: `WAVE ${world.wave} CLEAR`, sub: `${perfect ? 'PERFECT  ' : ''}BONUS +${bonus}`, life: 3, max: 3, color: '#5dff7a', clear: true };
      for (const b of world.shots) world.fx.sparks(b.x, b.y, '#5dff7a', 5);
      world.shots.length = 0;
      world.fx.shock(W / 2, H / 2, '#5dff7a', 900, 6, 1);
      world.events.push('waveClear');
      if (!world.silent) sfx.waveClear();
    }
  } else if (world.waveState === 'clear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
  }
}

function updateWeather(world, dt) {
  world.lightningTimer -= dt;
  if (world.lightning) world.lightning.life -= dt;
  if (mood(world).name === 'STORM NIGHT' && world.lightningTimer <= 0) {
    const rng = world.rng;
    let x = rng.range(80, W - 80);
    const points = [];
    for (let y = 0; y <= VIEW.horizon; y += 18) {
      points.push([x, y]);
      x += rng.range(-22, 22);
    }
    world.lightning = { points, life: 0.3 };
    world.fx.flash = Math.max(world.fx.flash, 0.25);
    world.fx.flashColor = '#bfefff';
    world.lightningTimer = rng.range(2.5, 6);
  }
}

// One fixed simulation step. control = { move, aim, fire, salvo } from the player or the autopilot.
export function stepWorld(world, control, dt = STEP) {
  world.t += dt;
  if (world.mode === 'play' || world.mode === 'title') {
    updatePlayer(world, control, dt);
    if (control.salvo && world.salvos > 0 && !world.player.dead) {
      world.salvos--;
      fireSalvo(world);
    }
  }
  updateEnemies(world, dt);
  updateProjectiles(world, dt);
  updateCrates(world, dt);
  resolveCollisions(world);
  if (world.mode !== 'over') updateWave(world, dt);
  updateWeather(world, dt);
  world.fx.update(dt);
  if (world.banner) {
    world.banner.life -= dt;
    if (world.banner.life <= 0) world.banner = null;
  }
  if (world.player.dead && world.mode === 'play') {
    world.deathTimer -= dt;
    if (world.deathTimer <= 0) endRun(world);
  }
}

function endRun(world) {
  world.mode = 'over';
  world.overT = 0;
  world.isNewBest = world.score > world.best;
  world.best = Math.max(world.best, world.score);
  world.events.push('gameOver');
  if (!world.silent) {
    sfx.gameOver();
    stopMusic();
  }
}

export function beginRun(world) {
  if (!world.silent) {
    sfx.start();
    startMusic();
  }
}
