import type { SeatType } from '../../../core/types/seat.types';
import { seatSpan } from '../../../shared/utils/seatGrid';
import type { LayoutSeat } from '../types/seatLayout.types';

// Giới hạn trùng với máy chủ.
export const MAX_LAYOUT_ROWS = 26;
export const MAX_LAYOUT_COLUMNS = 40;

// Trục để chèn hoặc bỏ một dãy trống.
export type LayoutAxis = 'gridRow' | 'gridColumn';

/** Ghế đang chiếm một ô, tính cả ô bên phải của ghế đôi. */
export function seatAt(seats: readonly LayoutSeat[], gridRow: number, gridColumn: number) {
  return seats.find((seat) => seat.gridRow === gridRow
    && gridColumn >= seat.gridColumn
    && gridColumn < seat.gridColumn + seatSpan(seat.seatType));
}

/**
 * Đặt tên ghế từ trên xuống, từ trái sang phải. Ghế từng bán giữ nguyên tên vì vé cũ đã in tên đó,
 * các ghế còn lại nhận chữ và số chưa dùng gần nhất.
 */
export function nameSeats(seats: readonly LayoutSeat[]): LayoutSeat[] {
  const gridRows = [...new Set(seats.map((seat) => seat.gridRow))].sort((a, b) => a - b);
  const fixedLetter = (gridRow: number) => seats.find((seat) => seat.gridRow === gridRow && seat.isUsed)?.row;
  // Giữ chỗ trước cho các hàng không được đổi tên.
  const takenLetters = new Set(gridRows.map(fixedLetter).filter((letter) => letter !== undefined));
  let previousCode = 64;
  return gridRows.flatMap((gridRow) => {
    const letter = fixedLetter(gridRow) ?? nextFree(previousCode, takenLetters, (code) => String.fromCharCode(code));
    takenLetters.add(letter);
    previousCode = letter.charCodeAt(0);

    const rowSeats = seats.filter((seat) => seat.gridRow === gridRow).sort((a, b) => a.gridColumn - b.gridColumn);
    const takenNumbers = new Set(rowSeats.filter((seat) => seat.isUsed).map((seat) => seat.number));
    let previousNumber = 0;
    return rowSeats.map((seat) => {
      const number = seat.isUsed ? seat.number : nextFree(previousNumber, takenNumbers, (value) => value);
      takenNumbers.add(number);
      previousNumber = number;
      return { ...seat, row: letter, number };
    });
  });
}

/** Giá trị trống đầu tiên sau mốc; hết chỗ phía sau thì quay lại từ đầu bảng chữ cái. */
function nextFree<T extends string | number>(after: number, taken: ReadonlySet<T>, toValue: (step: number) => T): T {
  let step = after + 1;
  while (taken.has(toValue(step))) step += 1;
  const value = toValue(step);
  // Chữ cái dừng ở Z, số ghế không có giới hạn này.
  if (typeof value === 'string' && value > 'Z') return nextFree(64, taken, toValue);
  return value;
}

/**
 * Đặt một loại ghế vào ô, hoặc xóa ghế ở ô đó khi seatType là null.
 * Ghế đang có khách không bị thay đổi.
 *
 * @returns Danh sách mới, hoặc chính danh sách cũ khi ô không đổi được
 */
export function paintCell(
  seats: readonly LayoutSeat[],
  gridRow: number,
  gridColumn: number,
  seatType: SeatType | null,
  columnCount: number,
): readonly LayoutSeat[] {
  const current = seatAt(seats, gridRow, gridColumn);
  if (current?.isLocked || (seatType === null && !current) || current?.seatType === seatType) return seats;
  if (seatType === null) return nameSeats(seats.filter((seat) => seat !== current));

  // Bấm vào nửa phải của ghế đôi thì vẫn đổi từ ô đầu của ghế đó.
  const startColumn = current?.gridColumn ?? gridColumn;
  if (startColumn + seatSpan(seatType) - 1 > columnCount) return seats;
  // Ghế đôi cần thêm ô bên phải nên thay luôn ghế đang ở đó.
  const neighbor = seatType === 'COUPLE' ? seatAt(seats, gridRow, startColumn + 1) : undefined;
  if (neighbor && neighbor !== current && neighbor.isLocked) return seats;
  const rest = seats.filter((seat) => seat !== current && seat !== neighbor);
  const next: LayoutSeat = current
    ? { ...current, seatType }
    : { row: '', number: 0, seatType, gridRow, gridColumn: startColumn, isUsed: false, isLocked: false };
  return nameSeats([...rest, next]);
}

/** Đẩy các ghế từ một mốc trở đi để chừa một dãy trống làm lối đi. Không cắt đôi ghế đôi. */
export function insertGap(seats: readonly LayoutSeat[], axis: LayoutAxis, index: number): readonly LayoutSeat[] {
  const isSplittingCouple = axis === 'gridColumn'
    && seats.some((seat) => seat.seatType === 'COUPLE' && seat.gridColumn + 1 === index);
  if (isSplittingCouple) return seats;
  return seats.map((seat) => (seat[axis] >= index ? { ...seat, [axis]: seat[axis] + 1 } : seat));
}

/** Bỏ một dãy trống; dãy còn ghế thì giữ nguyên. */
export function removeGap(seats: readonly LayoutSeat[], axis: LayoutAxis, index: number): readonly LayoutSeat[] {
  if (!isGap(seats, axis, index)) return seats;
  return seats.map((seat) => (seat[axis] > index ? { ...seat, [axis]: seat[axis] - 1 } : seat));
}

/** Hàng hoặc cột không có ghế nào, kể cả nửa phải của ghế đôi. */
export function isGap(seats: readonly LayoutSeat[], axis: LayoutAxis, index: number) {
  return seats.every((seat) => {
    const last = axis === 'gridColumn' ? seat.gridColumn + seatSpan(seat.seatType) - 1 : seat.gridRow;
    return index < seat[axis] || index > last;
  });
}

/** Bỏ phần trống ở mép trên và mép trái trước khi lưu. */
export function trimLayout(seats: readonly LayoutSeat[]): LayoutSeat[] {
  const firstRow = Math.min(...seats.map((seat) => seat.gridRow));
  const firstColumn = Math.min(...seats.map((seat) => seat.gridColumn));
  return seats.map((seat) => ({
    ...seat,
    gridRow: seat.gridRow - firstRow + 1,
    gridColumn: seat.gridColumn - firstColumn + 1,
  }));
}

/** Số hàng và cột nhỏ nhất chứa hết ghế. */
export function layoutSize(seats: readonly LayoutSeat[]) {
  return {
    rows: Math.max(1, ...seats.map((seat) => seat.gridRow)),
    columns: Math.max(1, ...seats.map((seat) => seat.gridColumn + seatSpan(seat.seatType) - 1)),
  };
}
