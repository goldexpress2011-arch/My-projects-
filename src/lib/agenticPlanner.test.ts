import test from 'node:test';
import assert from 'node:assert/strict';
import { createAgentRun, stepAgentRun } from './agenticPlanner';

test('stepAgentRun triggers self-correction retry when failure injection is enabled and still completes', () => {
  let run = createAgentRun('secure-api', true);

  let steps = 0;
  while (!run.completed && steps < 10) {
    run = stepAgentRun(run);
    steps++;
  }

  assert.equal(run.completed, true);
  assert.equal(run.failureTriggered, true);
  const coder = run.tasks.find((t) => t.id === 'code');
  assert.equal(coder?.status, 'done');
  assert.equal(coder?.attempts, 2);
});

test('stepAgentRun completes all 4 DAG stages in 4 steps without failure injection', () => {
  let run = createAgentRun('sql-tuning', false);
  for (let i = 0; i < 4; i++) {
    run = stepAgentRun(run);
  }
  assert.equal(run.completed, true);
  assert.equal(run.failureTriggered, false);
  assert.ok(run.tasks.every((t) => t.status === 'done' && t.attempts === 1));
});
