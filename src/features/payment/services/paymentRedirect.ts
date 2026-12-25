import type { CustomerPaymentMethod } from '../types/payment.types';

// Chỉ chấp nhận tên miền của cổng đã chọn, hỗ trợ cả sandbox và production.
const gatewayDomains: Record<CustomerPaymentMethod, readonly string[]> = {
  MOMO: ['momo.vn'],
  VNPAY: ['vnpayment.vn', 'vnpay.vn'],
  PAYPAL: ['paypal.com'],
  STRIPE: ['checkout.stripe.com'],
};

/** Xác minh URL HTTPS và ranh giới tên miền; không ghép lại query của cổng. */
export function parseGatewayUrl(raw: string, method: CustomerPaymentMethod) {
  try {
    const url = new URL(raw);
    // Không cho phép URL có thông tin đăng nhập, giao thức lạ hoặc cổng tùy ý.
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const isProvider = gatewayDomains[method].some((domain) =>
      url.hostname === domain || url.hostname.endsWith('.' + domain),
    );
    // Trả URL gốc đã chuẩn hóa bởi URL, giữ nguyên tham số gateway.
    return isProvider ? url.href : null;
  } catch {
    return null;
  }
}

/** Mở cổng ở tab hiện tại để nút Back vẫn trở về được đơn đang mở. */
export function openPaymentGateway(url: string) {
  window.location.assign(url);
}
