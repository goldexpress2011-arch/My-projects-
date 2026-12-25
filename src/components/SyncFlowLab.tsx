import { useRef, useState } from 'react';
import { Shuffle, ArrowRight, RotateCcw, CopyCheck, Wifi, WifiOff } from 'lucide-react';
import {
  RGADocument,
  describeOperation,
  serializeId,
  shuffleOperations,
  type CRDTOperation,
} from '../lib/syncFlowCRDT';

interface Packet {
  id: number;
  from: 'A' | 'B' | 'C';
  op: CRDTOperation;
}

const REPLICA_META = [
  { id: 'A' as const, label: 'Alice', siteId: 'site-A' },
  { id: 'B' as const, label: 'Bob', siteId: 'site-B' },
  { id: 'C' as const, label: 'Carol', siteId: 'site-C' },
];

function createSeededReplicas() {
  const a = new RGADocument('site-A');
  const b = new RGADocument('site-B');
  const c = new RGADocument('site-C');
  const ops = a.applyTextDiff('Hello MSFT');
  for (const op of ops) {
    b.applyOperation(op);
    c.applyOperation(op);
  }
  return { A: a, B: b, C: c };
}

export function SyncFlowLab() {
  const docsRef = useRef(createSeededReplicas());
  const packetSeqRef = useRef(1);

  const [texts, setTexts] = useState({
    A: docsRef.current.A.getText(),
    B: docsRef.current.B.getText(),
    C: docsRef.current.C.getText(),
  });
  const [clocks, setClocks] = useState({
    A: docsRef.current.A.getClock(),
    B: docsRef.current.B.getClock(),
    C: docsRef.current.C.getClock(),
  });
  const [partitioned, setPartitioned] = useState(false);
  const [queue, setQueue] = useState<Packet[]>([]);
  const [lastDelivered, setLastDelivered] = useState<Packet | null>(null);
  const [statusMessage, setStatusMessage] = useState('Connected — edits sync instantly across all replicas.');
  const [showTombstones, setShowTombstones] = useState(false);

  const syncUi = () => {
    setTexts({
      A: docsRef.current.A.getText(),
      B: docsRef.current.B.getText(),
      C: docsRef.current.C.getText(),
    });
    setClocks({
      A: docsRef.current.A.getClock(),
      B: docsRef.current.B.getClock(),
      C: docsRef.current.C.getClock(),
    });
  };

  const handleReplicaChange = (replicaId: 'A' | 'B' | 'C', nextText: string) => {
    const ops = docsRef.current[replicaId].applyTextDiff(nextText);
    if (ops.length === 0) return;

    if (!partitioned) {
      for (const peer of ['A', 'B', 'C'] as const) {
        if (peer === replicaId) continue;
        for (const op of ops) {
          docsRef.current[peer].applyOperation(op);
        }
      }
      setLastDelivered({ id: packetSeqRef.current++, from: replicaId, op: ops[ops.length - 1] });
      setStatusMessage(`Broadcast ${ops.length} op${ops.length === 1 ? '' : 's'} from site-${replicaId}.`);
    } else {
      const newPackets: Packet[] = ops.map((op) => ({
        id: packetSeqRef.current++,
        from: replicaId,
        op,
      }));
      setQueue((prev) => [...prev, ...newPackets]);
      setStatusMessage(`Partition active: queued ${newPackets.length} op${newPackets.length === 1 ? '' : 's'} from site-${replicaId}.`);
    }
    syncUi();
  };

  const deliverPacket = (packet: Packet) => {
    let bufferedCount = 0;
    for (const peer of ['A', 'B', 'C'] as const) {
      if (peer === packet.from) continue;
      const outcome = docsRef.current[peer].applyOperation(packet.op);
      if (outcome === 'buffered') bufferedCount++;
    }
    setLastDelivered(packet);
    setStatusMessage(
      bufferedCount > 0
        ? `Delivered ${describeOperation(packet.op)} · buffered causally until parent arrives.`
        : `Delivered ${describeOperation(packet.op)} across peers.`,
    );
  };

  const handleDeliverNext = () => {
    if (queue.length === 0) return;
    const [head, ...rest] = queue;
    deliverPacket(head);
    setQueue(rest);
    syncUi();
  };

  const handleShuffleAndFlush = () => {
    if (queue.length === 0) return;
    const scrambled = shuffleOperations(queue, Date.now());
    for (const pkt of scrambled) {
      for (const peer of ['A', 'B', 'C'] as const) {
        if (peer === pkt.from) continue;
        docsRef.current[peer].applyOperation(pkt.op);
      }
    }
    setLastDelivered(scrambled[scrambled.length - 1]);
    setQueue([]);
    syncUi();
    setStatusMessage(
      `Delivered ${scrambled.length} queued packets in randomized out-of-order sequence. All replicas converged.`,
    );
  };

  const handleReplayDuplicate = () => {
    if (!lastDelivered) return;
    let duplicates = 0;
    for (const peer of ['A', 'B', 'C'] as const) {
      const outcome = docsRef.current[peer].applyOperation(lastDelivered.op);
      if (outcome === 'duplicate') duplicates++;
    }
    setStatusMessage(`Replayed ${describeOperation(lastDelivered.op)} · ${duplicates}/3 peers rejected as duplicate.`);
    syncUi();
  };

  const handleReset = () => {
    docsRef.current = createSeededReplicas();
    setQueue([]);
    setLastDelivered(null);
    setPartitioned(false);
    setStatusMessage('Connected — replicas reset to shared initial state.');
    syncUi();
  };

  const converged = texts.A === texts.B && texts.B === texts.C;
  const aliceNodes = docsRef.current.A.getNodesSnapshot();

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !partitioned;
              setPartitioned(next);
              setStatusMessage(
                next
                  ? 'Network partitioned: edits accumulate offline until delivered.'
                  : queue.length > 0
                    ? `Link restored with ${queue.length} packets waiting in flight.`
                    : 'Connected — edits sync instantly across all replicas.',
              );
            }}
            aria-pressed={partitioned}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              partitioned
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'border border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
            }`}
          >
            {partitioned ? (
              <>
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                Partition Active
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                Simulate Partition
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShuffleAndFlush}
            disabled={queue.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Shuffle &amp; Flush ({queue.length})
          </button>

          <button
            type="button"
            onClick={handleDeliverNext}
            disabled={queue.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            Deliver Next
          </button>

          <button
            type="button"
            onClick={handleReplayDuplicate}
            disabled={!lastDelivered}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <CopyCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Replay Duplicate
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      {/* Replica Editors */}
      <div className="grid gap-5 md:grid-cols-3">
        {REPLICA_META.map((replica) => (
          <div key={replica.id} className="space-y-2">
            <div className="flex items-baseline justify-between">
              <label
                htmlFor={`replica-${replica.id}`}
                className="text-sm font-semibold text-zinc-950"
              >
                {replica.label}{' '}
                <span className="font-mono text-xs font-normal text-zinc-500">
                  {replica.siteId}
                </span>
              </label>
              <span className="font-mono text-xs text-zinc-500">
                Clock {clocks[replica.id]}
              </span>
            </div>
            <textarea
              id={`replica-${replica.id}`}
              rows={4}
              value={texts[replica.id]}
              onChange={(e) => handleReplicaChange(replica.id, e.target.value)}
              spellCheck={false}
              className="w-full resize-none rounded-xl border border-zinc-200 bg-white p-3.5 font-mono text-sm leading-relaxed text-zinc-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        ))}
      </div>

      {/* Convergence Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 text-xs">
        <div className="flex items-center gap-3">
          <span
            data-testid="crdt-convergence-state"
            className={`font-semibold ${converged ? 'text-emerald-700' : 'text-amber-700'}`}
          >
            {converged ? 'State converged across all 3 replicas' : 'Replicas diverged (awaiting sync)'}
          </span>
          <span className="text-zinc-300" aria-hidden="true">·</span>
          <span className="text-zinc-600">{statusMessage}</span>
        </div>

        <button
          type="button"
          onClick={() => setShowTombstones((v) => !v)}
          className="font-medium text-blue-600 transition-colors hover:text-blue-800 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
        >
          {showTombstones ? 'Hide Tombstone Inspector' : 'Inspect RGA Nodes & Tombstones'}
        </button>
      </div>

      {/* Queued In-Flight Packets */}
      {queue.length > 0 && (
        <div className="border-t border-zinc-100 pt-4" data-testid="crdt-queue">
          <p className="mb-2 text-xs font-medium text-zinc-500">
            In-flight packet queue ({queue.length} pending operations)
          </p>
          <div className="flex flex-wrap gap-2">
            {queue.slice(0, 12).map((pkt) => (
              <span
                key={pkt.id}
                className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-[11px] text-zinc-800"
              >
                {pkt.from}: {describeOperation(pkt.op)}
              </span>
            ))}
            {queue.length > 12 && (
              <span className="px-2 py-1 font-mono text-[11px] text-zinc-500">
                +{queue.length - 12} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Tombstone / Node Inspector */}
      {showTombstones && (
        <div className="border-t border-zinc-100 pt-4" data-testid="crdt-tombstones">
          <p className="mb-2 text-xs font-medium text-zinc-500">
            Internal RGA linked sequence on site-A ({aliceNodes.filter((n) => n.deleted).length} tombstones retained)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {aliceNodes.map((node) => (
              <span
                key={serializeId(node.id)}
                className={`rounded border px-2 py-1 font-mono text-[11px] ${
                  node.deleted
                    ? 'border-zinc-200 bg-zinc-100 text-zinc-400 line-through'
                    : 'border-zinc-200 bg-white text-zinc-900'
                }`}
              >
                {node.value === ' ' ? '␣' : node.value}{' '}
                <span className="text-[10px] text-zinc-400">{serializeId(node.id)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
