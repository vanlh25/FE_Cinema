/** Đích thanh toán nhận ID số đã dùng ở bước xác nhận đơn. */
export function checkoutHref(bookingId: number) {
  return '/booking/payment?bookingId=' + bookingId;
}

/** Cùng đích với redirect của MoMo, VNPay và PayPal trên backend. */
export function paymentResultHref(bookingCode: string) {
  return '/booking/payment-result?bookingCode=' + encodeURIComponent(bookingCode);
}

/** Chỉ đọc mã đơn từ URL; các cờ success/status của cổng không có giá trị. */
export function parsePaymentBookingCode(raw: string | null) {
  const code = raw?.trim();
  // Chấp nhận mã hiện hành và mã cũ dạng chữ, số, gạch nối, giới hạn kích thước đầu vào.
  return code && /^[A-Za-z0-9-]{1,64}$/.test(code) ? code : null;
}
