// Screenshot scenes: ?shot=title|battle|clear|over plays the real game with the autopilot at the helm,
// on a fixed seed and fixed time step, up to the named moment, then holds that frame.

import { STEP } from './config.js';
import { createWorld, stepWorld } from './game.js';
import { autopilotControl } from './autopilot.js';

// A run in play mode whose autopilot cannot lose lives while world.demo is set.
function sail(seed) {
  const world = createWorld(seed, { silent: true, demo: true });
  world.mode = 'play';
  return world;
}

function run(world, seconds, opts, until) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, autopilotControl(world, opts));
    if (world.mode === 'over') world.overT = (world.overT || 0) + STEP;
    if (until && until(world)) return true;
  }
  return false;
}

export function buildShotScene(name, seed) {
  if (name === 'title') {
    const world = createWorld(seed, { silent: true, demo: true });
    run(world, 8.3, {});
    return world;
  }
  if (name === 'battle') {
    // A veteran run: the autopilot sails waves 1-7, then the shot is taken mid-way through wave 8.
    // The run is deterministic, so it is sailed once to find wave 8's busiest moment and again to stop on it.
    const busiest = (w) => w.enemies.filter((e) => e.x > 60 && e.x < 900).length * 10 + w.shots.length * 3 + Math.min(300, w.fx.parts.length) / 30;
    const scout = sail(seed);
    run(scout, 900, {}, (w) => w.wave >= 8);
    let bestStep = 0;
    let bestScore = -1;
    for (let i = 1; i <= 40 / STEP && scout.wave === 8; i++) {
      run(scout, STEP, {});
      if (busiest(scout) > bestScore) {
        bestScore = busiest(scout);
        bestStep = i;
      }
    }
    const world = sail(seed);
    run(world, 900, {}, (w) => w.wave >= 8);
    run(world, bestStep * STEP, {});
    world.demo = false;
    return world;
  }
  if (name === 'clear') {
    const world = sail(seed);
    run(world, 900, {}, (w) => w.events.filter((e) => e === 'waveClear').length >= 3);
    run(world, 0.45, {});
    return world;
  }
  if (name === 'over') {
    // The autopilot sails safely to wave 4, then stops dodging and goes down fighting.
    const world = sail(seed);
    run(world, 900, {}, (w) => w.wave >= 4);
    world.demo = false;
    run(world, 900, { dodge: false }, (w) => w.mode === 'over');
    run(world, 1.2, { dodge: false });
    return world;
  }
  return null;
}
