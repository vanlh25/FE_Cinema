// Ba bước dùng chung showtimeId thật, trang xác nhận đọc bookingId riêng.
export type BookingStep = 'seats' | 'concessions' | 'review';

/** Giữ lại mã suất khi chuyển bước, không ghi ghế/voucher vào URL. */
export function bookingHref(step: BookingStep, showtimeId: number) {
  return '/booking/' + step + '?showtimeId=' + showtimeId;
}

/** Đích chỉ đọc sau khi tạo đơn, chưa thực hiện thanh toán. */
export function bookingReceiptHref(bookingId: number) {
  return '/booking/confirmation?bookingId=' + bookingId;
}
