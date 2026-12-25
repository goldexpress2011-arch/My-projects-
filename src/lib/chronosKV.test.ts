import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ConsistentHashRing,
  LRUCache,
  TokenBucketRateLimiter,
  measureMigration,
} from './chronosKV';

test('LRUCache evicts least recently used entry in O(1) while refreshing accessed items', () => {
  const cache = new LRUCache<string, number>(2);
  cache.put('a', 1);
  cache.put('b', 2);

  assert.equal(cache.get('a'), 1); // 'b' becomes LRU
  const putResult = cache.put('c', 3);

  assert.equal(putResult.evictedKey, 'b');
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('c'), 3);
  assert.equal(cache.getMetrics().evictions, 1);
});

test('LRUCache expires keys strictly after TTL elapses', () => {
  let now = 1000;
  const cache = new LRUCache<string, string>(4, () => now);
  cache.put('token', 'abc', 500);

  now = 1499;
  assert.equal(cache.get('token'), 'abc');

  now = 1501;
  assert.equal(cache.get('token'), undefined);
  assert.equal(cache.getMetrics().expirations, 1);
});

test('ConsistentHashRing keeps key migration below 35% when adding a 4th shard', () => {
  const ringA = new ConsistentHashRing(120);
  ringA.addNode('us-east');
  ringA.addNode('eu-west');
  ringA.addNode('ap-south');

  const ringB = new ConsistentHashRing(120);
  ringB.addNode('us-east');
  ringB.addNode('eu-west');
  ringB.addNode('ap-south');
  ringB.addNode('us-west');

  const migration = measureMigration(ringA, ringB, 1000);
  assert.ok(
    migration.ratio < 0.35,
    `Expected <35% key migration, got ${(migration.ratio * 100).toFixed(1)}%`,
  );
});

test('TokenBucketRateLimiter enforces burst limits and refills deterministically', () => {
  let now = 0;
  const limiter = new TokenBucketRateLimiter(3, 1, () => now);

  assert.equal(limiter.consume('client-1').allowed, true);
  assert.equal(limiter.consume('client-1').allowed, true);
  assert.equal(limiter.consume('client-1').allowed, true);

  const blocked = limiter.consume('client-1');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterMs, 1000);

  now += 1500;
  assert.equal(limiter.consume('client-1').allowed, true);
  assert.equal(limiter.consume('client-1').allowed, false);
});
