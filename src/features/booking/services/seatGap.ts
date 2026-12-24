import type { BookingSeat } from '../types/booking.types';

/**
 * Tìm ghế trống bị kẹt một mình vì lựa chọn hiện tại, cùng quy tắc với máy chủ.
 * Lối đi, ghế đôi và ghế đã có người chia hàng thành từng dãy. Dãy chỉ thừa đúng một ghế
 * thì không còn cách chọn khác nên vẫn hợp lệ.
 *
 * @param seats Mọi ghế của phòng
 * @param unavailable Ghế người khác đang giữ hoặc đã mua
 * @param selected Ghế đang chọn
 * @returns Tên các ghế bị bỏ lẻ
 */
export function findSingleSeatGaps(
  seats: readonly BookingSeat[],
  unavailable: ReadonlySet<number>,
  selected: readonly number[],
) {
  const chosen = new Set(selected);
  // Chỉ ghế đơn còn mua được mới có thể bị bỏ lẻ.
  const open = seats
    .filter((seat) => seat.seatType !== 'COUPLE'
      && (chosen.has(seat.seatId) || (!seat.isMaintenance && !unavailable.has(seat.seatId))))
    .sort((a, b) => a.gridRow - b.gridRow || a.gridColumn - b.gridColumn);

  // Gom các ô liền nhau trong cùng hàng thành một dãy.
  const blocks: BookingSeat[][] = [];
  for (const seat of open) {
    const block = blocks.at(-1);
    const previous = block?.at(-1);
    if (block && previous?.gridRow === seat.gridRow && previous.gridColumn + 1 === seat.gridColumn) block.push(seat);
    else blocks.push([seat]);
  }

  return blocks.flatMap((block) => {
    const isFree = (seat: BookingSeat | undefined) => !!seat && !chosen.has(seat.seatId);
    const freeCount = block.filter(isFree).length;
    // Dãy chưa chọn ghế nào, hoặc chỉ thừa một ghế, thì bỏ qua.
    if (freeCount === block.length || freeCount < 2) return [];
    // Ghế lẻ là ghế trống mà hai bên không còn ghế trống nào.
    return block
      .filter((seat, index) => isFree(seat) && !isFree(block[index - 1]) && !isFree(block[index + 1]))
      .map((seat) => seat.row + seat.column);
  });
}
