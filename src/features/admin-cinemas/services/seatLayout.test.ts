import { describe, expect, it } from 'vitest';
import type { LayoutSeat } from '../types/seatLayout.types';
import { insertGap, nameSeats, paintCell, removeGap, trimLayout } from './seatLayout';

/** Ghế thường ở một ô, mặc định chưa từng bán. */
const seat = (gridRow: number, gridColumn: number, extra: Partial<LayoutSeat> = {}): LayoutSeat => ({
  row: '', number: 0, seatType: 'STANDARD', gridRow, gridColumn, isUsed: false, isLocked: false, ...extra,
});
const names = (seats: readonly LayoutSeat[]) => seats.map((item) => item.row + item.number);

describe('đặt tên ghế', () => {
  it('đánh số từ trái sang phải, bỏ qua lối đi', () => {
    expect(names(nameSeats([seat(1, 1), seat(1, 4), seat(3, 2)]))).toEqual(['A1', 'A2', 'B1']);
  });

  it('giữ tên ghế từng bán và lấp số còn trống cho ghế mới', () => {
    const used = { isUsed: true, row: 'B' };
    const result = nameSeats([seat(1, 1), seat(2, 1, { ...used, number: 1 }), seat(2, 2), seat(2, 3, { ...used, number: 3 }), seat(2, 4)]);
    expect(names(result)).toEqual(['A1', 'B1', 'B2', 'B3', 'B4']);
  });

  it('ghế mới chen trước ghế từng bán không lấy trùng số', () => {
    const result = nameSeats([seat(1, 1), seat(1, 2, { isUsed: true, row: 'A', number: 1 })]);
    expect(new Set(names(result)).size).toBe(2);
    expect(result[1]).toMatchObject({ row: 'A', number: 1 });
  });
});

describe('vẽ ghế', () => {
  it('ghế đôi thay luôn ghế bên phải và không vượt khung', () => {
    const seats = nameSeats([seat(1, 1), seat(1, 2), seat(1, 3)]);
    const couple = paintCell(seats, 1, 1, 'COUPLE', 3);
    expect(couple.map((item) => [item.seatType, item.gridColumn])).toEqual([['COUPLE', 1], ['STANDARD', 3]]);
    expect(paintCell(seats, 1, 3, 'COUPLE', 3)).toBe(seats);
  });

  it('không đụng ghế đang có khách, kể cả khi vẽ ghế đôi lấn sang', () => {
    const seats = [seat(1, 1, { row: 'A', number: 1 }), seat(1, 2, { row: 'A', number: 2, isUsed: true, isLocked: true })];
    expect(paintCell(seats, 1, 2, null, 5)).toBe(seats);
    expect(paintCell(seats, 1, 2, 'VIP', 5)).toBe(seats);
    expect(paintCell(seats, 1, 1, 'COUPLE', 5)).toBe(seats);
  });

  it('bấm nửa phải của ghế đôi vẫn bỏ đúng ghế đó', () => {
    expect(paintCell([seat(1, 1, { seatType: 'COUPLE' })], 1, 2, null, 5)).toHaveLength(0);
  });
});

describe('lối đi', () => {
  it('chèn rồi bỏ thì về như cũ, không cắt đôi ghế đôi', () => {
    const seats = [seat(1, 1), seat(1, 2), seat(1, 3, { seatType: 'COUPLE' })];
    const wider = insertGap(seats, 'gridColumn', 2);
    expect(wider.map((item) => item.gridColumn)).toEqual([1, 3, 4]);
    expect(removeGap(wider, 'gridColumn', 2)).toEqual(seats);
    expect(insertGap(seats, 'gridColumn', 4)).toBe(seats);
    // Cột 4 là nửa phải của ghế đôi, không phải lối đi.
    expect(removeGap(seats, 'gridColumn', 4)).toBe(seats);
  });

  it('bỏ phần trống ở mép trước khi lưu', () => {
    expect(trimLayout([seat(3, 2), seat(4, 5)]).map((item) => [item.gridRow, item.gridColumn])).toEqual([[1, 1], [2, 4]]);
  });
});
