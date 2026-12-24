// Khoản tiền rạp đã nhận nhưng sẽ trả lại, đi kèm chi tiết đơn từ máy chủ
export interface PendingRefund {
  id: number;
  method: string;
  amount: number;
  receivedAmount: number | null;
  refundReason: 'DUPLICATE_PAYMENT' | 'LATE_PAYMENT' | 'AMOUNT_MISMATCH' | 'SHOWTIME_CANCELLED' | null;
  paidAt: string | null;
}

// Câu giải thích dễ hiểu cho từng lý do hoàn tiền
const refundReasonLabels: Record<NonNullable<PendingRefund['refundReason']>, string> = {
  DUPLICATE_PAYMENT: 'Trả trùng cho đơn đã thanh toán',
  LATE_PAYMENT: 'Tiền về sau khi đơn đã đóng',
  AMOUNT_MISMATCH: 'Số tiền không khớp với đơn',
  SHOWTIME_CANCELLED: 'Suất chiếu bị hủy',
};

// Tên cổng thanh toán hiển thị cho người dùng
const refundMethodLabels: Record<string, string> = { MOMO: 'MoMo', VNPAY: 'VNPay', PAYPAL: 'PayPal' };

/** Đổi một khoản chờ hoàn thành số tiền và mô tả để hiển thị. */
export function describePendingRefund(refund: PendingRefund) {
  // Ưu tiên số tiền thực nhận vì có thể khác số tiền của đơn
  const amount = refund.receivedAmount ?? refund.amount;
  // Cổng lạ vẫn hiện tên gốc thay vì để trống
  const method = refundMethodLabels[refund.method] ?? refund.method;
  // Dữ liệu cũ có thể thiếu lý do
  const reason = refund.refundReason ? refundReasonLabels[refund.refundReason] : 'Khoản cần hoàn lại';
  return { amount, detail: `${reason} · ${method}` };
}
