import test from 'node:test';
import assert from 'node:assert/strict';
import { RGADocument, shuffleOperations, type CRDTOperation } from './syncFlowCRDT';

test('RGADocument converges across 3 replicas despite scrambled out-of-order delivery', () => {
  const alice = new RGADocument('site-A');
  const bob = new RGADocument('site-B');
  const carol = new RGADocument('site-C');

  const aOps: CRDTOperation[] = [
    alice.localInsert(0, 'H'),
    alice.localInsert(1, 'i'),
    alice.localInsert(2, '!'),
  ];
  const bOps: CRDTOperation[] = [
    bob.localInsert(0, 'M'),
    bob.localInsert(1, 'S'),
    bob.localInsert(2, 'F'),
    bob.localInsert(3, 'T'),
  ];
  const cOps: CRDTOperation[] = [carol.localInsert(0, '*')];

  const allOps = [...aOps, ...bOps, ...cOps];

  for (const op of shuffleOperations(allOps, 101)) alice.applyOperation(op);
  for (const op of shuffleOperations(allOps, 202)) bob.applyOperation(op);
  for (const op of shuffleOperations(allOps, 303)) carol.applyOperation(op);

  assert.equal(alice.getText(), bob.getText());
  assert.equal(bob.getText(), carol.getText());
  assert.equal(alice.getText().length, 8);
  assert.equal(alice.getPendingCount(), 0);
  assert.equal(bob.getPendingCount(), 0);
  assert.equal(carol.getPendingCount(), 0);
});

test('RGADocument buffers out-of-order operations and guards against duplicate replays', () => {
  const a = new RGADocument('A');
  const b = new RGADocument('B');

  const op1 = a.localInsert(0, 'X');
  const op2 = a.localInsert(1, 'Y');
  const op3 = a.localDelete(0)!;

  assert.equal(b.applyOperation(op3), 'buffered');
  assert.equal(b.applyOperation(op2), 'buffered');
  assert.equal(b.getPendingCount(), 2);

  assert.equal(b.applyOperation(op1), 'applied');
  assert.equal(b.getPendingCount(), 0);
  assert.equal(b.getText(), 'Y');

  // Replay duplicates
  assert.equal(b.applyOperation(op1), 'duplicate');
  assert.equal(b.applyOperation(op2), 'duplicate');
  assert.equal(b.applyOperation(op3), 'duplicate');
  assert.equal(b.getText(), 'Y');
});

test('applyTextDiff produces reversible minimal CRDT operations', () => {
  const a = new RGADocument('A');
  const b = new RGADocument('B');

  const ops1 = a.applyTextDiff('distributed systems');
  for (const op of ops1) b.applyOperation(op);
  assert.equal(b.getText(), 'distributed systems');

  const ops2 = a.applyTextDiff('distributed cache');
  for (const op of ops2) b.applyOperation(op);
  assert.equal(a.getText(), 'distributed cache');
  assert.equal(b.getText(), 'distributed cache');
});
