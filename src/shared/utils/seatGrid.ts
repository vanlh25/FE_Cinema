import type { SeatType } from '../../core/types/seat.types';

// Phần dữ liệu tối thiểu để đặt một ghế lên sơ đồ.
export interface GridSeat {
  gridRow: number;
  gridColumn: number;
  seatType: SeatType;
}

/** Ghế đôi chiếm hai ô liền nhau, ghế khác một ô. */
export const seatSpan = (seatType: SeatType) => (seatType === 'COUPLE' ? 2 : 1);

// Kích thước cột có ghế và cột chỉ là lối đi.
interface GridSize {
  seat: string;
  aisle: string;
}

/**
 * Xếp ghế thành từng hàng của sơ đồ.
 *
 * @param seats Ghế kèm ô trên lưới, đếm từ 1
 * @param size Độ rộng CSS của cột ghế và cột lối đi
 * @returns Các hàng từ trên xuống (hàng rỗng là lối đi ngang) và chuỗi gridTemplateColumns dùng chung
 */
export function buildSeatGrid<T extends GridSeat>(seats: readonly T[], size: GridSize) {
  // Sơ đồ chưa có ghế thì không có hàng nào.
  if (seats.length === 0) return { rows: [], template: '' };
  // Số cột tính tới ô cuối cùng mà ghế đôi chiếm.
  const columnCount = Math.max(...seats.map((seat) => seat.gridColumn + seatSpan(seat.seatType) - 1));
  // Bỏ qua phần trống phía trên hàng ghế đầu tiên.
  const firstRow = Math.min(...seats.map((seat) => seat.gridRow));
  const lastRow = Math.max(...seats.map((seat) => seat.gridRow));
  // Cột không có ghế ở bất kỳ hàng nào là lối đi nên làm hẹp lại.
  const usedColumns = new Set(seats.flatMap((seat) => (
    seat.seatType === 'COUPLE' ? [seat.gridColumn, seat.gridColumn + 1] : [seat.gridColumn]
  )));
  const template = Array.from({ length: columnCount }, (_, index) => (usedColumns.has(index + 1) ? size.seat : size.aisle)).join(' ');
  // Mỗi hàng xếp ghế từ trái sang phải để thứ tự phím Tab đúng với hình.
  const rows = Array.from({ length: lastRow - firstRow + 1 }, (_, index) => ({
    gridRow: firstRow + index,
    seats: seats
      .filter((seat) => seat.gridRow === firstRow + index)
      .sort((a, b) => a.gridColumn - b.gridColumn),
  }));
  return { rows, template };
}

/** Vị trí CSS của một ghế trong hàng. */
export const seatGridColumn = (seat: GridSeat) => `${seat.gridColumn} / span ${seatSpan(seat.seatType)}`;
