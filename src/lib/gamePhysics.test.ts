import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aabbOverlap,
  createRunnerState,
  requestJump,
  stepRunner,
} from './gamePhysics';

test('aabbOverlap respects collision padding', () => {
  const a = { x: 10, y: 10, w: 20, h: 20 };
  const touchingEdge = { x: 28, y: 10, w: 20, h: 20 };
  const clearlyOverlapping = { x: 18, y: 18, w: 20, h: 20 };

  assert.equal(aabbOverlap(a, touchingEdge, 3), false);
  assert.equal(aabbOverlap(a, clearlyOverlapping, 3), true);
});

test('requestJump transitions ready state to playing and launches player upward', () => {
  const ready = createRunnerState(50);
  const playing = requestJump(ready);

  assert.equal(playing.status, 'playing');
  assert.equal(playing.player.grounded, false);
  assert.ok(playing.player.vy < 0);
});

test('stepRunner advances distance, returns player to floor, and detects obstacle collision', () => {
  let state = requestJump(createRunnerState(0));
  for (let i = 0; i < 60; i++) {
    state = stepRunner(state, 1 / 60, () => 0.9);
  }
  assert.ok(state.distance > 0);
  assert.equal(state.player.grounded, true);

  // Inject obstacle directly overlapping player to verify gameover state
  const doomed = {
    ...state,
    obstacles: [
      {
        id: 99,
        kind: 'pillar' as const,
        x: state.player.x,
        y: state.player.y,
        w: state.player.w,
        h: state.player.h,
        cleared: false,
      },
    ],
  };
  const after = stepRunner(doomed, 1 / 60, () => 0.9);
  assert.equal(after.status, 'gameover');
});
