import { describe, expect, it } from 'vitest';
import { editCell } from '../gridEdit';
import { validateGrid } from '../gridValidation';

describe('editCell — cycle brush', () => {
  it('advances a terrain digit by one', () => {
    expect(editCell(['S1', '1G'], 0, 1, 'cycle')).toEqual(['S2', '1G']);
  });

  it('wraps 9 to a wall', () => {
    expect(editCell(['S9', '1G'], 0, 1, 'cycle')).toEqual(['S#', '1G']);
  });

  it('turns a wall back into terrain 1', () => {
    expect(editCell(['S#', '1G'], 0, 1, 'cycle')).toEqual(['S1', '1G']);
  });

  it('normalises a foreign/invalid symbol to 1 (repairs invalid grids)', () => {
    const repaired = editCell(['S1X', '111', '11G'], 0, 2, 'cycle');
    expect(repaired).toEqual(['S11', '111', '11G']);
    expect(validateGrid(repaired).valid).toBe(true);
  });

  it('never disturbs the start or goal marker', () => {
    expect(editCell(['S1', '1G'], 0, 0, 'cycle')).toEqual(['S1', '1G']);
    expect(editCell(['S1', '1G'], 1, 1, 'cycle')).toEqual(['S1', '1G']);
  });
});

describe('editCell — wall / clear brushes', () => {
  it('wall sets a cell to #', () => {
    expect(editCell(['S1', '1G'], 1, 0, 'wall')).toEqual(['S1', '#G']);
  });
  it('clear sets a cell to 1', () => {
    expect(editCell(['S9', '1G'], 0, 1, 'clear')).toEqual(['S1', '1G']);
  });
  it('wall/clear leave S and G untouched', () => {
    expect(editCell(['S1', '1G'], 0, 0, 'wall')).toEqual(['S1', '1G']);
    expect(editCell(['S1', '1G'], 1, 1, 'clear')).toEqual(['S1', '1G']);
  });
});

describe('editCell — move start / goal brushes', () => {
  it('relocates the start and turns the old start into terrain', () => {
    expect(editCell(['S1', '1G'], 1, 0, 'start')).toEqual(['11', 'SG']);
  });

  it('relocates the goal and turns the old goal into terrain', () => {
    expect(editCell(['S1', '1G'], 0, 1, 'goal')).toEqual(['SG', '11']);
  });

  it('refuses to overwrite the opposite marker (keeps exactly one S and one G)', () => {
    // Trying to place start on the goal cell is a no-op.
    expect(editCell(['S1', '1G'], 1, 1, 'start')).toEqual(['S1', '1G']);
    expect(editCell(['S1', '1G'], 0, 0, 'goal')).toEqual(['S1', '1G']);
  });

  it('keeps the grid valid after a legal relocation', () => {
    const moved = editCell(['S11', '111', '11G'], 1, 1, 'start');
    const v = validateGrid(moved);
    expect(v.valid).toBe(true);
    if (v.valid) expect(v.start).toEqual([1, 1]);
  });

  it('repairs the multiple-starts fixture by collapsing duplicate S markers to one', () => {
    // 'S1S' has two starts (START_COUNT). Move S onto any cell -> exactly one S.
    const repaired = editCell(['S1S', '111', '11G'], 1, 0, 'start');
    expect(repaired.join('')).not.toContain('S1S');
    const starts = repaired.join('').split('').filter((ch) => ch === 'S').length;
    expect(starts).toBe(1);
    expect(validateGrid(repaired).valid).toBe(true);
  });
});

describe('editCell — immutability', () => {
  it('returns the same array reference when the edit is a no-op', () => {
    const rows = ['S1', '1G'];
    expect(editCell(rows, 0, 0, 'cycle')).toBe(rows); // clicking S with cycle: no change
  });

  it('does not mutate the input array on a real edit', () => {
    const rows = ['S1', '1G'];
    const next = editCell(rows, 0, 1, 'cycle');
    expect(rows).toEqual(['S1', '1G']); // original untouched
    expect(next).not.toBe(rows);
  });
});
