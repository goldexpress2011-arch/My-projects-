// Browser & Node compatible pure TypeScript implementations:
// 1. O(1) LRU Cache (HashMap + Doubly Linked List with sentinels + TTL)
// 2. Consistent Hash Ring (FNV-1a 32-bit hashing + virtual nodes + O(log(N*V)) binary search)
// 3. Token Bucket Rate Limiter (sub-millisecond continuous refill + injectable clock)

interface CacheNode<K, V> {
  key: K;
  value: V;
  expiresAt: number | null;
  prev: CacheNode<K, V> | null;
  next: CacheNode<K, V> | null;
}

export interface CacheEntrySnapshot<K, V> {
  key: K;
  value: V;
  expiresAt: number | null;
  remainingMs: number | null;
  isExpired: boolean;
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  evictions: number;
  expirations: number;
  size: number;
  capacity: number;
}

export class LRUCache<K, V> {
  private readonly capacity: number;
  private readonly map = new Map<K, CacheNode<K, V>>();
  private readonly head: CacheNode<K, V>;
  private readonly tail: CacheNode<K, V>;
  private readonly nowFn: () => number;

  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private expirations = 0;

  constructor(capacity: number, nowFn: () => number = () => Date.now()) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError('Cache capacity must be a positive integer.');
    }
    this.capacity = capacity;
    this.nowFn = nowFn;

    this.head = {
      key: undefined as unknown as K,
      value: undefined as unknown as V,
      expiresAt: null,
      prev: null,
      next: null,
    };
    this.tail = {
      key: undefined as unknown as K,
      value: undefined as unknown as V,
      expiresAt: null,
      prev: null,
      next: null,
    };
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  public get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) {
      this.misses++;
      return undefined;
    }

    if (node.expiresAt !== null && this.nowFn() > node.expiresAt) {
      this.removeNode(node);
      this.map.delete(key);
      this.expirations++;
      this.misses++;
      return undefined;
    }

    this.moveToFront(node);
    this.hits++;
    return node.value;
  }

  public put(key: K, value: V, ttlMs?: number): { evictedKey: K | null; updated: boolean } {
    const expiresAt = ttlMs !== undefined && ttlMs > 0 ? this.nowFn() + ttlMs : null;
    const existing = this.map.get(key);

    if (existing) {
      existing.value = value;
      existing.expiresAt = expiresAt;
      this.moveToFront(existing);
      return { evictedKey: null, updated: true };
    }

    let evictedKey: K | null = null;
    if (this.map.size >= this.capacity) {
      const lruNode = this.tail.prev;
      if (lruNode && lruNode !== this.head) {
        evictedKey = lruNode.key;
        this.removeNode(lruNode);
        this.map.delete(lruNode.key);
        this.evictions++;
      }
    }

    const newNode: CacheNode<K, V> = {
      key,
      value,
      expiresAt,
      prev: null,
      next: null,
    };
    this.addToFront(newNode);
    this.map.set(key, newNode);
    return { evictedKey, updated: false };
  }

  public delete(key: K): boolean {
    const node = this.map.get(key);
    if (!node) return false;
    this.removeNode(node);
    this.map.delete(key);
    return true;
  }

  public getEntriesOrdered(): CacheEntrySnapshot<K, V>[] {
    const now = this.nowFn();
    const out: CacheEntrySnapshot<K, V>[] = [];
    let curr = this.head.next;
    while (curr && curr !== this.tail) {
      const remainingMs = curr.expiresAt === null ? null : Math.max(0, curr.expiresAt - now);
      out.push({
        key: curr.key,
        value: curr.value,
        expiresAt: curr.expiresAt,
        remainingMs,
        isExpired: curr.expiresAt !== null && now > curr.expiresAt,
      });
      curr = curr.next;
    }
    return out;
  }

  public getMetrics(): CacheMetrics {
    return {
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      expirations: this.expirations,
      size: this.map.size,
      capacity: this.capacity,
    };
  }

  private addToFront(node: CacheNode<K, V>): void {
    node.prev = this.head;
    node.next = this.head.next;
    if (this.head.next) {
      this.head.next.prev = node;
    }
    this.head.next = node;
  }

  private removeNode(node: CacheNode<K, V>): void {
    if (node.prev) node.prev.next = node.next;
    if (node.next) node.next.prev = node.prev;
    node.prev = null;
    node.next = null;
  }

  private moveToFront(node: CacheNode<K, V>): void {
    this.removeNode(node);
    this.addToFront(node);
  }
}

// ============================================================================
// Consistent Hash Ring (FNV-1a 32-bit mixed hash for uniform ring distribution)
// ============================================================================

export const HASH_SPACE = 0x100000000; // 2^32

export function fnv1aHash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Murmur3-style finalizer avalanche so sequential virtual node IDs spread evenly
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

export interface RingEntry {
  hash: number;
  nodeId: string;
  isVirtual: boolean;
}

export interface LookupResult {
  key: string;
  hash: number;
  angleDeg: number;
  nodeId: string | null;
  probes: number;
}

export class ConsistentHashRing {
  private readonly virtualNodes: number;
  private readonly physicalNodes = new Set<string>();
  private ring: RingEntry[] = [];

  constructor(virtualNodes = 24) {
    if (!Number.isInteger(virtualNodes) || virtualNodes <= 0) {
      throw new RangeError('virtualNodes must be a positive integer.');
    }
    this.virtualNodes = virtualNodes;
  }

  public addNode(nodeId: string): void {
    if (this.physicalNodes.has(nodeId)) return;
    this.physicalNodes.add(nodeId);

    for (let i = 0; i < this.virtualNodes; i++) {
      const hash = fnv1aHash32(`${nodeId}#vnode-${i}`);
      this.ring.push({ hash, nodeId, isVirtual: i > 0 });
    }
    this.ring.sort((a, b) => a.hash - b.hash);
  }

  public removeNode(nodeId: string): void {
    if (!this.physicalNodes.has(nodeId)) return;
    this.physicalNodes.delete(nodeId);
    this.ring = this.ring.filter((entry) => entry.nodeId !== nodeId);
  }

  public getNode(key: string): string | null {
    return this.lookup(key).nodeId;
  }

  public lookup(key: string): LookupResult {
    const hash = fnv1aHash32(key);
    const angleDeg = (hash / HASH_SPACE) * 360;
    if (this.ring.length === 0) {
      return { key, hash, angleDeg, nodeId: null, probes: 0 };
    }

    let left = 0;
    let right = this.ring.length - 1;
    let matchIdx = 0; // Wrap-around
    let probes = 0;

    while (left <= right) {
      probes++;
      const mid = (left + right) >>> 1;
      if (this.ring[mid].hash >= hash) {
        matchIdx = mid;
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    }

    return {
      key,
      hash,
      angleDeg,
      nodeId: this.ring[matchIdx].nodeId,
      probes,
    };
  }

  public getNodes(): string[] {
    return Array.from(this.physicalNodes);
  }

  public getRingEntries(): RingEntry[] {
    return this.ring;
  }

  public measureDistribution(sampleCount = 600): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const n of this.physicalNodes) counts[n] = 0;
    for (let i = 0; i < sampleCount; i++) {
      const node = this.getNode(`session:${i}`);
      if (node) counts[node] = (counts[node] ?? 0) + 1;
    }
    return counts;
  }
}

export function measureMigration(
  prevRing: ConsistentHashRing,
  nextRing: ConsistentHashRing,
  sampleCount = 600,
): { migrated: number; total: number; ratio: number } {
  let migrated = 0;
  for (let i = 0; i < sampleCount; i++) {
    const key = `session:${i}`;
    if (prevRing.getNode(key) !== nextRing.getNode(key)) {
      migrated++;
    }
  }
  return {
    migrated,
    total: sampleCount,
    ratio: sampleCount === 0 ? 0 : migrated / sampleCount,
  };
}

// ============================================================================
// Token Bucket Rate Limiter
// ============================================================================

interface BucketState {
  tokens: number;
  lastRefillMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  exactTokens: number;
  retryAfterMs: number;
}

export class TokenBucketRateLimiter {
  public readonly capacity: number;
  public readonly refillRatePerSec: number;
  private readonly buckets = new Map<string, BucketState>();
  private readonly nowFn: () => number;

  constructor(
    capacity: number,
    refillRatePerSec: number,
    nowFn: () => number = () => Date.now(),
  ) {
    if (capacity <= 0 || refillRatePerSec <= 0) {
      throw new RangeError('Capacity and refill rate must be positive.');
    }
    this.capacity = capacity;
    this.refillRatePerSec = refillRatePerSec;
    this.nowFn = nowFn;
  }

  public peek(clientId: string): number {
    const now = this.nowFn();
    const bucket = this.buckets.get(clientId);
    if (!bucket) return this.capacity;
    const elapsedSec = Math.max(0, (now - bucket.lastRefillMs) / 1000);
    return Math.min(this.capacity, bucket.tokens + elapsedSec * this.refillRatePerSec);
  }

  public consume(clientId: string, cost = 1): RateLimitResult {
    const now = this.nowFn();
    let bucket = this.buckets.get(clientId);
    if (!bucket) {
      bucket = { tokens: this.capacity, lastRefillMs: now };
      this.buckets.set(clientId, bucket);
    }

    const elapsedSec = Math.max(0, (now - bucket.lastRefillMs) / 1000);
    bucket.tokens = Math.min(this.capacity, bucket.tokens + elapsedSec * this.refillRatePerSec);
    bucket.lastRefillMs = now;

    if (bucket.tokens >= cost) {
      bucket.tokens -= cost;
      return {
        allowed: true,
        remaining: Math.floor(bucket.tokens),
        exactTokens: bucket.tokens,
        retryAfterMs: 0,
      };
    }

    const deficit = cost - bucket.tokens;
    const retryAfterMs = Math.ceil((deficit / this.refillRatePerSec) * 1000);
    return {
      allowed: false,
      remaining: 0,
      exactTokens: bucket.tokens,
      retryAfterMs,
    };
  }

  public reset(clientId?: string): void {
    if (clientId) {
      this.buckets.delete(clientId);
    } else {
      this.buckets.clear();
    }
  }
}
