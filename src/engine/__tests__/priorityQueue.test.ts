import { describe, expect, it } from 'vitest';
import { MinHeap } from '../priorityQueue';

describe('MinHeap — ordering', () => {
  it('pops entries in ascending cost order', () => {
    const heap = new MinHeap();
    heap.push({ cell: [0, 0], cost: 5, insertionOrder: 0 });
    heap.push({ cell: [0, 1], cost: 1, insertionOrder: 1 });
    heap.push({ cell: [0, 2], cost: 3, insertionOrder: 2 });
    heap.push({ cell: [0, 3], cost: 2, insertionOrder: 3 });

    expect(heap.pop()?.cost).toBe(1);
    expect(heap.pop()?.cost).toBe(2);
    expect(heap.pop()?.cost).toBe(3);
    expect(heap.pop()?.cost).toBe(5);
    expect(heap.pop()).toBeUndefined();
  });

  it('breaks equal-cost ties by insertion order (contract: earliest push pops first)', () => {
    const heap = new MinHeap();
    heap.push({ cell: [2, 2], cost: 4, insertionOrder: 7 });
    heap.push({ cell: [1, 1], cost: 4, insertionOrder: 3 });
    heap.push({ cell: [3, 3], cost: 4, insertionOrder: 5 });

    // All same cost -> must come out in ascending insertionOrder: 3, 5, 7.
    expect(heap.pop()).toMatchObject({ cell: [1, 1], insertionOrder: 3 });
    expect(heap.pop()).toMatchObject({ cell: [3, 3], insertionOrder: 5 });
    expect(heap.pop()).toMatchObject({ cell: [2, 2], insertionOrder: 7 });
  });
});

describe('MinHeap — duplicate entries for the same cell (stale-entry substrate)', () => {
  it('holds two entries for one cell and pops the cheaper first, leaving the stale one to be discarded', () => {
    const heap = new MinHeap();
    // Same cell [1,1] pushed twice at different costs — exactly the situation a
    // relaxation-to-a-cheaper-cost creates. The cheaper entry must pop first;
    // the higher-cost (stale) entry is then what runDijkstra's guard discards.
    heap.push({ cell: [1, 1], cost: 9, insertionOrder: 0 });
    heap.push({ cell: [0, 0], cost: 2, insertionOrder: 1 });
    heap.push({ cell: [1, 1], cost: 4, insertionOrder: 2 }); // the cheaper, "live" entry

    expect(heap.pop()).toMatchObject({ cell: [0, 0], cost: 2 });
    expect(heap.pop()).toMatchObject({ cell: [1, 1], cost: 4 }); // live entry processed
    expect(heap.pop()).toMatchObject({ cell: [1, 1], cost: 9 }); // stale entry surfaces last
    expect(heap.isEmpty()).toBe(true);
  });

  it('reports size correctly as entries are pushed and popped', () => {
    const heap = new MinHeap();
    expect(heap.size).toBe(0);
    expect(heap.isEmpty()).toBe(true);
    heap.push({ cell: [0, 0], cost: 1, insertionOrder: 0 });
    heap.push({ cell: [0, 1], cost: 2, insertionOrder: 1 });
    expect(heap.size).toBe(2);
    heap.pop();
    expect(heap.size).toBe(1);
    heap.pop();
    expect(heap.isEmpty()).toBe(true);
  });
});
