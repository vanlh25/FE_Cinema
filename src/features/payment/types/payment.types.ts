// Mọi cổng trực tuyến hệ thống biết; CASH thuộc quy trình tại quầy.
const onlinePaymentMethods = [
  { value: 'STRIPE', label: 'Thẻ quốc tế', description: 'Trả bằng thẻ Visa, Mastercard qua Stripe.' },
  { value: 'MOMO', label: 'MoMo', description: 'Thanh toán bằng ví MoMo.' },
  { value: 'VNPAY', label: 'VNPay', description: 'Thanh toán qua cổng VNPay.' },
  { value: 'PAYPAL', label: 'PayPal', description: 'Thanh toán qua tài khoản PayPal.' },
] as const;

// VNPay chưa có khóa dùng được nên chưa cho khách chọn; có khóa mới thì xóa giá trị khỏi danh sách này.
const hiddenPaymentMethods: readonly string[] = ['VNPAY'];

// Các cổng hiện trên trang thanh toán.
export const customerPaymentMethods = onlinePaymentMethods.filter((method) => !hiddenPaymentMethods.includes(method.value));

// Giá chỉ lấy từ thông tin chuẩn bị thanh toán do backend trả.
export type CustomerPaymentMethod = (typeof onlinePaymentMethods)[number]['value'];
export type PaymentState = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';

// Kết quả trạng thái do API bảo vệ theo tài khoản trả về.
export interface PaymentStatus {
  bookingId: number;
  bookingCode: string;
  status: PaymentState;
  // Lần trả vừa rồi không thành công nhưng đơn vẫn còn hạn.
  isLastAttemptFailed?: boolean;
  // Có khoản tiền đã nhận sẽ được hoàn lại.
  hasPendingRefund?: boolean;
  expiredAt?: string;
  paymentMethod?: string;
  transactionCode?: string;
  paymentDate?: string;
}

// Đơn 0 đồng trả paymentRequired=false và không có URL cổng.
export interface CheckoutResponse {
  bookingId: number;
  payUrl: string;
  paymentRequired: boolean;
}

/** Đọc tên cổng của một đơn, kể cả đơn cũ trả qua cổng đang ẩn. */
export function readCustomerPaymentMethod(value: unknown) {
  return onlinePaymentMethods.find((method) => method.value === value);
}

/** Chỉ chọn sẵn cổng mà khách còn dùng được. */
export function readSelectableMethod(value: unknown) {
  return customerPaymentMethods.find((method) => method.value === value);
}
