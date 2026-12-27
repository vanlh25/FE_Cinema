import { describe, expect, it } from 'vitest';
import type { BookingSeat } from '../types/booking.types';
import { findSingleSeatGaps } from './seatGap';

/** Vẽ một hàng: "." trống, "x" đã bán, "S" đang chọn, "m" bảo trì, "_" lối đi, "C" ghế đôi. */
function gapsOf(layout: string) {
  const sold = new Set<number>();
  const selected: number[] = [];
  const seats: BookingSeat[] = [];
  let gridColumn = 1;
  for (const mark of layout) {
    if (mark !== '_') {
      const seatId = seats.length + 1;
      if (mark === 'x') sold.add(seatId);
      if (mark === 'S') selected.push(seatId);
      seats.push({
        seatId, row: 'A', column: seatId, status: 'available', isCouple: mark === 'C', isMaintenance: mark === 'm',
        seatType: mark === 'C' ? 'COUPLE' : 'STANDARD', gridRow: 1, gridColumn,
      });
    }
    gridColumn += mark === 'C' ? 2 : 1;
  }
  return findSingleSeatGaps(seats, sold, selected);
}

// Cùng bộ ca với máy chủ (seat-gap.spec.ts) để hai bên không lệch nhau.
describe('findSingleSeatGaps', () => {
  it.each([
    ['.SS..', ['A1']],
    ['S.S..', ['A2']],
    ['x.S..', ['A2']],
    ['m.S..', ['A2']],
    ['...S._....', ['A5']],
    ['C.S..', ['A2']],
    ['.SS.', ['A1', 'A4']],
  ])('báo ghế lẻ ở %s', (layout, expected) => {
    expect(gapsOf(layout)).toEqual(expected);
  });

  it.each(['SS...', '..S..', 'xSSx', 'x.SSx', 'x.x_SS..', 'CSS', 'x.x.x'])('cho phép %s', (layout) => {
    expect(gapsOf(layout)).toEqual([]);
  });
});
