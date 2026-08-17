import { RowCol } from './types';

/**
 * A single entry sitting in the Dijkstra frontier. `cost` is the tentative
 * distance to `cell`; `insertionOrder` is a monotonic counter used purely as
 * the tie-breaker so that two entries with an identical cost pop in the order
 * they were pushed. This is what implements the contract rule
 * "break equal-priority frontier entries by their insertion order."
 */
export interface HeapEntry {
  cell: RowCol;
  cost: number;
  insertionOrder: number;
}

/**
 * Binary min-heap keyed on (cost, insertionOrder).
 *
 * Why hand-rolled instead of sorting an array each step: a naive
 * "sort the frontier every pop" is O(n log n) per step and, more importantly,
 * its tie-break behaviour depends on the sort being stable — easy to get
 * subtly wrong. An explicit heap with an explicit `(cost, insertionOrder)`
 * comparator makes the deterministic ordering the contract requires impossible
 * to accidentally break.
 *
 * The heap deliberately allows two entries for the *same cell* to coexist
 * (a cell relaxed to a cheaper cost gets a fresh entry pushed rather than the
 * old one being mutated in place). `runDijkstra` is responsible for discarding
 * the now-stale higher-cost entry when it is eventually popped — the heap
 * itself has no concept of "stale", it only orders what it is given.
 */
export class MinHeap {
  private items: HeapEntry[] = [];

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  /** True when `a` should pop before `b`: lower cost wins; ties broken by earlier insertion. */
  private precedes(a: HeapEntry, b: HeapEntry): boolean {
    if (a.cost !== b.cost) return a.cost < b.cost;
    return a.insertionOrder < b.insertionOrder;
  }

  push(entry: HeapEntry): void {
    this.items.push(entry);
    this.siftUp(this.items.length - 1);
  }

  /** Removes and returns the minimum entry, or `undefined` if empty. */
  pop(): HeapEntry | undefined {
    const n = this.items.length;
    if (n === 0) return undefined;

    const top = this.items[0];
    const last = this.items.pop() as HeapEntry;
    if (n > 1) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  private siftUp(index: number): void {
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.precedes(this.items[i], this.items[parent])) {
        this.swap(i, parent);
        i = parent;
      } else {
        break;
      }
    }
  }

  private siftDown(index: number): void {
    const n = this.items.length;
    let i = index;
    for (;;) {
      const left = i * 2 + 1;
      const right = i * 2 + 2;
      let smallest = i;

      if (left < n && this.precedes(this.items[left], this.items[smallest])) smallest = left;
      if (right < n && this.precedes(this.items[right], this.items[smallest])) smallest = right;

      if (smallest === i) break;
      this.swap(i, smallest);
      i = smallest;
    }
  }

  private swap(a: number, b: number): void {
    const tmp = this.items[a];
    this.items[a] = this.items[b];
    this.items[b] = tmp;
  }
}
