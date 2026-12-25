export interface NodeId {
  clock: number;
  siteId: string;
}

export interface RGANode {
  id: NodeId;
  value: string;
  afterId: NodeId | null;
  deleted: boolean;
}

export type CRDTOperation =
  | { type: 'insert'; node: RGANode }
  | { type: 'delete'; targetId: NodeId };

export function serializeId(id: NodeId): string {
  return `${id.clock}:${id.siteId}`;
}

export function idsEqual(a: NodeId | null, b: NodeId | null): boolean {
  if (a === null || b === null) return a === b;
  return a.clock === b.clock && a.siteId === b.siteId;
}

/**
 * Total deterministic ordering for concurrent insertions:
 * Higher Lamport clock wins first; ties break lexicographically by siteId.
 */
export function compareIds(a: NodeId, b: NodeId): number {
  if (a.clock !== b.clock) return a.clock - b.clock;
  return a.siteId.localeCompare(b.siteId);
}

export function describeOperation(op: CRDTOperation): string {
  if (op.type === 'insert') {
    const ch = op.node.value === ' ' ? '␣' : op.node.value;
    const after = op.node.afterId ? serializeId(op.node.afterId) : 'HEAD';
    return `INS '${ch}' [${serializeId(op.node.id)}] after ${after}`;
  }
  return `DEL [${serializeId(op.targetId)}]`;
}

export class RGADocument {
  public readonly siteId: string;
  private clock = 0;
  private nodes: RGANode[] = [];
  private readonly knownNodeIds = new Set<string>();
  private readonly seenOps = new Set<string>();
  private pendingOps: CRDTOperation[] = [];

  constructor(siteId: string) {
    this.siteId = siteId;
  }

  public getClock(): number {
    return this.clock;
  }

  public getPendingCount(): number {
    return this.pendingOps.length;
  }

  public getNodesSnapshot(): RGANode[] {
    return this.nodes.map((n) => ({
      id: { ...n.id },
      value: n.value,
      afterId: n.afterId ? { ...n.afterId } : null,
      deleted: n.deleted,
    }));
  }

  /** Insert a single character at visible text index (0-based). */
  public localInsert(visibleIndex: number, char: string): CRDTOperation {
    if (char.length !== 1) {
      throw new RangeError('localInsert accepts exactly one character per operation.');
    }

    const afterId = this.findAfterIdForVisibleIndex(visibleIndex);
    this.clock++;

    const newNode: RGANode = {
      id: { clock: this.clock, siteId: this.siteId },
      value: char,
      afterId,
      deleted: false,
    };

    const op: CRDTOperation = { type: 'insert', node: newNode };
    this.applyOperation(op);
    return op;
  }

  /** Delete character at visible text index (0-based) using immutable tombstones. */
  public localDelete(visibleIndex: number): CRDTOperation | null {
    const target = this.findNodeAtVisibleIndex(visibleIndex);
    if (!target) return null;

    const op: CRDTOperation = { type: 'delete', targetId: { ...target.id } };
    this.applyOperation(op);
    return op;
  }

  /** Compute minimal CRDTOperations to transition from current visible text to nextText. */
  public applyTextDiff(nextText: string): CRDTOperation[] {
    const prev = this.getText();
    if (prev === nextText) return [];

    let prefix = 0;
    const minLen = Math.min(prev.length, nextText.length);
    while (prefix < minLen && prev[prefix] === nextText[prefix]) {
      prefix++;
    }

    let prevEnd = prev.length;
    let nextEnd = nextText.length;
    while (prevEnd > prefix && nextEnd > prefix && prev[prevEnd - 1] === nextText[nextEnd - 1]) {
      prevEnd--;
      nextEnd--;
    }

    const ops: CRDTOperation[] = [];

    // Delete replaced/removed range starting from prefix
    const deleteCount = prevEnd - prefix;
    for (let i = 0; i < deleteCount; i++) {
      const delOp = this.localDelete(prefix);
      if (delOp) ops.push(delOp);
    }

    // Insert added characters sequentially at prefix + offset
    const inserted = nextText.slice(prefix, nextEnd);
    for (let i = 0; i < inserted.length; i++) {
      ops.push(this.localInsert(prefix + i, inserted[i]));
    }

    return ops;
  }

  /** Apply local or remote operation with causal delivery buffering and idempotency. */
  public applyOperation(op: CRDTOperation): 'applied' | 'buffered' | 'duplicate' {
    const opKey =
      op.type === 'insert'
        ? `I:${serializeId(op.node.id)}`
        : `D:${serializeId(op.targetId)}`;

    if (this.seenOps.has(opKey)) return 'duplicate';

    if (op.type === 'insert') {
      this.clock = Math.max(this.clock, op.node.id.clock);

      if (op.node.afterId !== null && !this.knownNodeIds.has(serializeId(op.node.afterId))) {
        this.pendingOps.push(op);
        return 'buffered';
      }

      this.integrateInsert(op.node);
      this.knownNodeIds.add(serializeId(op.node.id));
      this.seenOps.add(opKey);
    } else {
      if (!this.knownNodeIds.has(serializeId(op.targetId))) {
        this.pendingOps.push(op);
        return 'buffered';
      }

      const target = this.nodes.find((n) => idsEqual(n.id, op.targetId));
      if (target) {
        target.deleted = true;
      }
      this.seenOps.add(opKey);
    }

    this.flushPendingOps();
    return 'applied';
  }

  public getText(): string {
    let out = '';
    for (const node of this.nodes) {
      if (!node.deleted) out += node.value;
    }
    return out;
  }

  public clone(): RGADocument {
    const copy = new RGADocument(this.siteId);
    copy.clock = this.clock;
    copy.nodes = this.getNodesSnapshot();
    for (const id of this.knownNodeIds) copy.knownNodeIds.add(id);
    for (const key of this.seenOps) copy.seenOps.add(key);
    copy.pendingOps = this.pendingOps.map((op) =>
      op.type === 'insert'
        ? { type: 'insert', node: { ...op.node, id: { ...op.node.id }, afterId: op.node.afterId ? { ...op.node.afterId } : null } }
        : { type: 'delete', targetId: { ...op.targetId } },
    );
    return copy;
  }

  private integrateInsert(newNode: RGANode): void {
    let insertPos = 0;

    if (newNode.afterId !== null) {
      const parentIdx = this.nodes.findIndex((n) => idsEqual(n.id, newNode.afterId));
      insertPos = parentIdx + 1;
    }

    while (insertPos < this.nodes.length && compareIds(this.nodes[insertPos].id, newNode.id) > 0) {
      insertPos++;
    }

    this.nodes.splice(insertPos, 0, {
      id: { ...newNode.id },
      value: newNode.value,
      afterId: newNode.afterId ? { ...newNode.afterId } : null,
      deleted: newNode.deleted,
    });
  }

  private flushPendingOps(): void {
    let progressed = true;
    while (progressed && this.pendingOps.length > 0) {
      progressed = false;
      const remaining: CRDTOperation[] = [];

      for (const op of this.pendingOps) {
        const ready =
          op.type === 'insert'
            ? op.node.afterId === null || this.knownNodeIds.has(serializeId(op.node.afterId))
            : this.knownNodeIds.has(serializeId(op.targetId));

        if (ready) {
          progressed = true;
          this.applyOperation(op);
        } else {
          remaining.push(op);
        }
      }
      this.pendingOps = remaining;
    }
  }

  private findAfterIdForVisibleIndex(visibleIndex: number): NodeId | null {
    if (visibleIndex <= 0) return null;
    let count = 0;
    for (const node of this.nodes) {
      if (!node.deleted) {
        count++;
        if (count === visibleIndex) return { ...node.id };
      }
    }
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      if (!this.nodes[i].deleted) return { ...this.nodes[i].id };
    }
    return null;
  }

  private findNodeAtVisibleIndex(visibleIndex: number): RGANode | null {
    let count = 0;
    for (const node of this.nodes) {
      if (!node.deleted) {
        if (count === visibleIndex) return node;
        count++;
      }
    }
    return null;
  }
}

export function shuffleOperations<T>(items: T[], seed = Date.now()): T[] {
  const out = [...items];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
