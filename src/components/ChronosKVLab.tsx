import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Clock, Zap, ArrowRight } from 'lucide-react';
import {
  ConsistentHashRing,
  HASH_SPACE,
  LRUCache,
  TokenBucketRateLimiter,
  measureMigration,
  type CacheEntrySnapshot,
  type CacheMetrics,
} from '../lib/chronosKV';

const SHARD_COLORS: Record<string, string> = {
  'us-east-1': '#2563EB',
  'eu-west-1': '#059669',
  'ap-south-1': '#D97706',
  'us-west-2': '#DC2626',
  'eu-north-1': '#7C3AED',
  'ap-east-1': '#0891B2',
};

const EXTRA_SHARDS = ['us-west-2', 'eu-north-1', 'ap-east-1'];

function createInitialRing(): ConsistentHashRing {
  const ring = new ConsistentHashRing(16);
  ring.addNode('us-east-1');
  ring.addNode('eu-west-1');
  ring.addNode('ap-south-1');
  return ring;
}

function createSeededCache(nowRef: { current: number }): LRUCache<string, string> {
  const cache = new LRUCache<string, string>(5, () => nowRef.current);
  cache.put('user:104', 'enterprise', 60_000);
  cache.put('flags:beta', 'enabled', 30_000);
  cache.put('cfg:region', 'eu-west-1');
  cache.put('session:88', 'active', 15_000);
  return cache;
}

interface RequestLog {
  id: number;
  status: 200 | 429;
  detail: string;
}

export function ChronosKVLab() {
  const virtualNowRef = useRef(0);
  const cacheRef = useRef<LRUCache<string, string> | null>(null);
  if (!cacheRef.current) {
    cacheRef.current = createSeededCache(virtualNowRef);
  }

  const limiterRef = useRef<TokenBucketRateLimiter | null>(null);
  if (!limiterRef.current) {
    limiterRef.current = new TokenBucketRateLimiter(6, 1.5);
  }

  // LRU Cache state
  const [cacheKey, setCacheKey] = useState('user:42');
  const [cacheVal, setCacheVal] = useState('pro-plan');
  const [cacheTtlSec, setCacheTtlSec] = useState('20');
  const [cacheEntries, setCacheEntries] = useState<CacheEntrySnapshot<string, string>[]>(() =>
    cacheRef.current!.getEntriesOrdered(),
  );
  const [cacheMetrics, setCacheMetrics] = useState<CacheMetrics>(() => cacheRef.current!.getMetrics());
  const [cacheFeedback, setCacheFeedback] = useState<string>('Capacity 5 · Head is MRU, Tail is evicted first');

  // Consistent Hash Ring state
  const [ring, setRing] = useState<ConsistentHashRing>(() => createInitialRing());
  const [lookupKey, setLookupKey] = useState('user:42');
  const [migrationStats, setMigrationStats] = useState<{
    event: string;
    migrated: number;
    total: number;
    ratio: number;
  } | null>(null);

  // Rate Limiter state
  const [tokens, setTokens] = useState<number>(6);
  const [requestLogs, setRequestLogs] = useState<RequestLog[]>([]);
  const logSeqRef = useRef(1);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (limiterRef.current) {
        setTokens(limiterRef.current.peek('gateway-client'));
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, []);

  const syncCache = () => {
    setCacheEntries(cacheRef.current!.getEntriesOrdered());
    setCacheMetrics(cacheRef.current!.getMetrics());
  };

  const handlePut = (e: React.FormEvent) => {
    e.preventDefault();
    const k = cacheKey.trim();
    const v = cacheVal.trim();
    if (!k || !v) {
      setCacheFeedback('Enter both a key and a value.');
      return;
    }
    const parsedTtl = Number(cacheTtlSec);
    const ttlMs = Number.isFinite(parsedTtl) && parsedTtl > 0 ? parsedTtl * 1000 : undefined;
    const result = cacheRef.current!.put(k, v, ttlMs);
    syncCache();
    if (result.evictedKey) {
      setCacheFeedback(`PUT ${k} · Evicted LRU key "${result.evictedKey}" in O(1)`);
    } else if (result.updated) {
      setCacheFeedback(`PUT ${k} · Updated existing node & moved to MRU head`);
    } else {
      setCacheFeedback(`PUT ${k} · Inserted at MRU head`);
    }
  };

  const handleGet = (targetKey: string) => {
    const k = targetKey.trim();
    if (!k) return;
    const val = cacheRef.current!.get(k);
    syncCache();
    if (val === undefined) {
      setCacheFeedback(`GET ${k} · Cache miss (absent or TTL expired)`);
    } else {
      setCacheFeedback(`GET ${k} · Hit "${val}" · Promoted to MRU head`);
    }
  };

  const handleAdvanceClock = () => {
    virtualNowRef.current += 16_000;
    syncCache();
    setCacheFeedback('Clock advanced +16s · Expired entries will purge on next GET');
  };

  const cloneRingWithNodes = (nodes: string[]) => {
    const next = new ConsistentHashRing(16);
    for (const n of nodes) next.addNode(n);
    return next;
  };

  const handleAddShard = () => {
    const currentNodes = ring.getNodes();
    const nextId = EXTRA_SHARDS.find((id) => !currentNodes.includes(id));
    if (!nextId) return;
    const nextRing = cloneRingWithNodes([...currentNodes, nextId]);
    const stats = measureMigration(ring, nextRing, 600);
    setRing(nextRing);
    setMigrationStats({ event: `Added ${nextId}`, ...stats });
  };

  const handleRemoveShard = (id: string) => {
    const currentNodes = ring.getNodes();
    if (currentNodes.length <= 2) return;
    const nextRing = cloneRingWithNodes(currentNodes.filter((n) => n !== id));
    const stats = measureMigration(ring, nextRing, 600);
    setRing(nextRing);
    setMigrationStats({ event: `Removed ${id}`, ...stats });
  };

  const fireRequests = (count: number) => {
    const limiter = limiterRef.current!;
    const newLogs: RequestLog[] = [];
    for (let i = 0; i < count; i++) {
      const res = limiter.consume('gateway-client', 1);
      newLogs.push({
        id: logSeqRef.current++,
        status: res.allowed ? 200 : 429,
        detail: res.allowed
          ? `Allowed · ${res.remaining} tokens left`
          : `Rate limited · Retry after ${res.retryAfterMs} ms`,
      });
    }
    setTokens(limiter.peek('gateway-client'));
    setRequestLogs((prev) => [...newLogs.reverse(), ...prev].slice(0, 6));
  };

  const lookup = ring.lookup(lookupKey || 'user:42');
  const ringEntries = ring.getRingEntries();
  const distribution = ring.measureDistribution(600);
  const shardList = ring.getNodes();
  const canAddMore = shardList.length < 3 + EXTRA_SHARDS.length;

  const radius = 92;
  const cx = 120;
  const cy = 120;
  const toXY = (deg: number, r = radius) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };
  const keyPt = toXY(lookup.angleDeg, radius - 14);

  return (
    <div className="space-y-10">
      {/* Row 1: Consistent Hash Ring + Key Migration */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 flex flex-col items-center">
          <svg
            viewBox="0 0 240 240"
            className="h-60 w-60 max-w-full"
            role="img"
            aria-label={`Consistent hash ring with ${shardList.length} shards`}
            data-testid="hash-ring-svg"
          >
            <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#E4E4E7" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r={radius - 14} fill="none" stroke="#F4F4F5" strokeWidth="1" strokeDasharray="3 4" />

            {/* Lookup key line & point */}
            <line
              x1={cx}
              y1={cy}
              x2={keyPt.x}
              y2={keyPt.y}
              stroke={lookup.nodeId ? SHARD_COLORS[lookup.nodeId] ?? '#2563EB' : '#71717A'}
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle
              cx={keyPt.x}
              cy={keyPt.y}
              r="5"
              fill={lookup.nodeId ? SHARD_COLORS[lookup.nodeId] ?? '#2563EB' : '#09090B'}
            />

            {/* Virtual nodes on ring */}
            {ringEntries.map((entry, idx) => {
              const deg = (entry.hash / HASH_SPACE) * 360;
              const p = toXY(deg, radius);
              const color = SHARD_COLORS[entry.nodeId] ?? '#2563EB';
              return (
                <circle
                  key={`${entry.nodeId}-${idx}`}
                  cx={p.x}
                  cy={p.y}
                  r={entry.isVirtual ? 3.2 : 5}
                  fill={color}
                  opacity={entry.isVirtual ? 0.65 : 1}
                />
              );
            })}

            <text x={cx} y={cy - 6} textAnchor="middle" className="fill-zinc-500 text-[10px] font-medium">
              Target shard
            </text>
            <text
              x={cx}
              y={cy + 12}
              textAnchor="middle"
              className="fill-zinc-950 font-mono text-[12px] font-semibold"
            >
              {lookup.nodeId ?? '—'}
            </text>
          </svg>
          <p className="mt-2 text-center font-mono text-xs text-zinc-500">
            {ringEntries.length} virtual slots · {lookup.probes} binary search probes
          </p>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h4 className="font-display text-lg font-semibold text-zinc-950">
                01. Consistent Hash Ring
              </h4>
              <p className="mt-1 text-sm text-zinc-600">
                Add or remove shards and watch how few keys migrate across 600 sampled session keys.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddShard}
              disabled={!canAddMore}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Shard
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="ring-lookup-input" className="text-xs font-medium text-zinc-600">
              Route key:
            </label>
            <input
              id="ring-lookup-input"
              type="text"
              value={lookupKey}
              onChange={(e) => setLookupKey(e.target.value)}
              placeholder="e.g. user:42"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-xs text-zinc-900 focus:border-blue-600 focus:outline-none"
            />
            <span className="font-mono text-xs text-zinc-600">
              → <strong className="text-zinc-950">{lookup.nodeId}</strong>
            </span>
          </div>

          {migrationStats && (
            <div className="border-t border-zinc-200 pt-3 font-mono text-xs text-blue-700" data-testid="migration-stats">
              {migrationStats.event}: migrated {migrationStats.migrated} / {migrationStats.total} keys (
              {(migrationStats.ratio * 100).toFixed(1)}% vs ~{Math.round(100 - 100 / Math.max(shardList.length, 2))}% modulo hashing)
            </div>
          )}

          <div className="divide-y divide-zinc-100 border-t border-zinc-200">
            {shardList.map((shardId) => {
              const count = distribution[shardId] ?? 0;
              const pct = Math.round((count / 600) * 100);
              return (
                <div key={shardId} className="flex items-center gap-4 py-2.5 text-xs">
                  <span className="flex w-28 items-center gap-2 font-mono font-medium text-zinc-900 shrink-0">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: SHARD_COLORS[shardId] ?? '#2563EB' }}
                      aria-hidden="true"
                    />
                    {shardId}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full transition-all duration-200"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: SHARD_COLORS[shardId] ?? '#2563EB',
                      }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono text-zinc-600 shrink-0">
                    {count} ({pct}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveShard(shardId)}
                    disabled={shardList.length <= 2}
                    aria-label={`Remove shard ${shardId}`}
                    className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: O(1) LRU Cache & Token Bucket Rate Limiter */}
      <div className="grid gap-10 border-t border-zinc-200 pt-10 lg:grid-cols-12">
        {/* LRU Doubly Linked List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="font-display text-lg font-semibold text-zinc-950">
                02. O(1) LRU Cache (Doubly Linked List)
              </h4>
              <p className="mt-1 text-xs text-zinc-600">{cacheFeedback}</p>
            </div>
            <button
              type="button"
              onClick={handleAdvanceClock}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Advance Clock +16s
            </button>
          </div>

          <form onSubmit={handlePut} className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="lru-key" className="text-[11px] font-medium text-zinc-500">
                Key
              </label>
              <input
                id="lru-key"
                type="text"
                value={cacheKey}
                onChange={(e) => setCacheKey(e.target.value)}
                className="w-28 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="lru-value" className="text-[11px] font-medium text-zinc-500">
                Value
              </label>
              <input
                id="lru-value"
                type="text"
                value={cacheVal}
                onChange={(e) => setCacheVal(e.target.value)}
                className="w-28 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="lru-ttl" className="text-[11px] font-medium text-zinc-500">
                TTL (s)
              </label>
              <input
                id="lru-ttl"
                type="number"
                min="0"
                value={cacheTtlSec}
                onChange={(e) => setCacheTtlSec(e.target.value)}
                className="w-20 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              PUT
            </button>
            <button
              type="button"
              onClick={() => handleGet(cacheKey)}
              className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
            >
              GET Key
            </button>
          </form>

          {/* Visual Linked List chain */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2" data-testid="lru-list">
            <span className="font-mono text-[10px] text-zinc-400 shrink-0">MRU</span>
            <ArrowRight className="h-3 w-3 text-zinc-300 shrink-0" aria-hidden="true" />
            {cacheEntries.length === 0 ? (
              <span className="text-xs text-zinc-500">Cache is empty</span>
            ) : (
              cacheEntries.map((entry, idx) => (
                <div key={entry.key} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleGet(entry.key)}
                    title="Click to GET and promote to MRU head"
                    className={`rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                      entry.isExpired
                        ? 'border-rose-300 bg-rose-50 text-rose-800'
                        : idx === 0
                          ? 'border-blue-600 bg-blue-50/70 text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    <div className="font-mono text-[11px] font-semibold whitespace-nowrap">{entry.key}</div>
                    <div className="font-mono text-[10px] text-zinc-500 whitespace-nowrap">
                      {entry.value}
                      {entry.isExpired
                        ? ' · exp'
                        : entry.remainingMs !== null
                          ? ` · ${Math.ceil(entry.remainingMs / 1000)}s`
                          : ' · ∞'}
                    </div>
                  </button>
                  {idx < cacheEntries.length - 1 && (
                    <span className="font-mono text-[11px] text-zinc-300 shrink-0" aria-hidden="true">
                      ⇄
                    </span>
                  )}
                </div>
              ))
            )}
            <ArrowRight className="h-3 w-3 text-zinc-300 shrink-0" aria-hidden="true" />
            <span className="font-mono text-[10px] text-zinc-400 shrink-0">LRU</span>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-zinc-100 pt-3 font-mono text-xs text-zinc-600" data-testid="lru-metrics">
            <span>Size {cacheMetrics.size}/{cacheMetrics.capacity}</span>
            <span>Hits {cacheMetrics.hits}</span>
            <span>Misses {cacheMetrics.misses}</span>
            <span>Evictions {cacheMetrics.evictions}</span>
            <span>Expired {cacheMetrics.expirations}</span>
          </div>
        </div>

        {/* Token Bucket Rate Limiter */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <h4 className="font-display text-lg font-semibold text-zinc-950">
              03. Token Bucket Rate Limiter
            </h4>
            <p className="mt-1 text-xs text-zinc-600">
              Capacity 6 tokens · Refills continuously at 1.5 tokens/sec.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="text-zinc-600">Available tokens</span>
              <span className="font-semibold text-zinc-950" data-testid="bucket-tokens">
                {tokens.toFixed(1)} / 6.0
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 6 }, (_, i) => {
                const fill = Math.max(0, Math.min(1, tokens - i));
                return (
                  <div key={i} className="h-3 overflow-hidden rounded-sm bg-zinc-100">
                    <div
                      className="h-full bg-blue-600 transition-all duration-100"
                      style={{ width: `${Math.round(fill * 100)}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fireRequests(1)}
              className="rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
            >
              Send 1 Request
            </button>
            <button
              type="button"
              onClick={() => fireRequests(8)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              Send Burst ×8
            </button>
          </div>

          <div className="divide-y divide-zinc-100 border-t border-zinc-200 text-xs" data-testid="ratelimit-log">
            {requestLogs.length === 0 ? (
              <p className="py-3 text-zinc-500">Send a request burst to inspect HTTP 200 vs 429 responses.</p>
            ) : (
              requestLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between py-2 font-mono">
                  <span className={log.status === 200 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                    HTTP {log.status}
                  </span>
                  <span className="text-zinc-600">{log.detail}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
