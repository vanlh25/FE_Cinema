import { EUserRole } from '../types/auth.types';

// Trang khách không phải đích quay lại sau khi đã có phiên.
const GUEST_PATHS = new Set(['/login', '/register', '/forgot-password']);
// Origin giả chỉ dùng để phân tích đường dẫn; không bao giờ gửi yêu cầu mạng tới đây.
const INTERNAL_ORIGIN = 'https://cinepulse.invalid';

/**
 * Đọc đích do ProtectedRoute gửi qua state, bỏ qua URL ngoài hoặc route sai vai trò.
 *
 * @param state State của React Router, chưa được xác thực kiểu.
 * @param role Vai trò được Backend trả về sau khi cấp phiên.
 * @returns Đường dẫn nội bộ hợp lệ hoặc trang mặc định của vai trò.
 */
export function getPostAuthRoute(state: unknown, role: EUserRole): string {
  // Chỉ nhận đường dẫn tương đối bắt đầu từ gốc website.
  const from = getRequestedAuthRoute(state);
  // Khi không có đích hợp lệ, áp dụng điều hướng mặc định đã dùng ở giai đoạn trước.
  const fallback = getDefaultRouteByRole(role);

  if (!from) {
    return fallback;
  }

  // URL đã được chuẩn hóa để nhận diện cả dạng có query, dấu gạch cuối hoặc chữ hoa.
  const path = new URL(from, INTERNAL_ORIGIN).pathname.toLowerCase().replace(/\/+$/, '');
  // Không đưa người dùng trở lại trang chỉ dành cho khách hoặc vào cổng sai vai trò.
  if (
    GUEST_PATHS.has(path) ||
    ((path === '/admin' || path.startsWith('/admin/')) && role !== EUserRole.ADMIN) ||
    ((path === '/staff' || path.startsWith('/staff/')) && role === EUserRole.CUSTOMER) ||
    // Luồng đặt vé chỉ dành cho khách; admin/nhân viên quay lại đó sẽ gặp trang 403.
    (/^\/(booking|account)(\/|$)/.test(path) && role !== EUserRole.CUSTOMER)
  ) {
    return fallback;
  }

  // Giữ query và hash để người dùng trở về đúng vị trí trước khi đăng nhập.
  return from;
}

/**
 * Lấy đích quay lại để chuyển tiếp giữa các màn hình khách mà không mang theo dữ liệu nhạy cảm.
 *
 * @param state State nhận từ điều hướng trước đó.
 * @returns Đường dẫn trang nội bộ nếu hợp lệ.
 */
export function getRequestedAuthRoute(state: unknown): string | undefined {
  // State đến từ router nên cần kiểm tra các trường trước khi sử dụng.
  if (!state || typeof state !== 'object' || !('from' in state)) {
    return undefined;
  }

  // Không nhận URL tuyệt đối hoặc đường dẫn đổi sang origin khác khi được chuẩn hóa.
  const { from } = state;
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) {
    return undefined;
  }

  try {
    // Phân tích đường dẫn bằng quy tắc URL của trình duyệt.
    const url = new URL(from, INTERNAL_ORIGIN);
    // Chỉ trả lại một đích vẫn nằm trên cùng origin và không có tiền tố hai dấu gạch.
    if (url.origin === INTERNAL_ORIGIN && !url.pathname.startsWith('//')) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // URL không phân tích được sẽ dùng đích mặc định như khi không có state.
  }

  return undefined;
}

/**
 * Xác định đường dẫn mặc định sau khi đăng nhập tương ứng từng vai trò người dùng.
 * Tách riêng sang file tiện ích để RouteGuards.tsx chỉ export component chuẩn Vite Fast Refresh.
 *
 * @param role Vai trò của tài khoản hiện tại
 * @returns Đường dẫn đích phù hợp cho vai trò đó
 */
export function getDefaultRouteByRole(role: EUserRole): string {
  // Quản trị viên đi thẳng vào bảng điều khiển Admin
  if (role === EUserRole.ADMIN) {
    return '/admin';
  }
  // Nhân viên rạp đi thẳng vào màn hình soát vé QR
  if (role === EUserRole.STAFF) {
    return '/staff/checkin';
  }
  // Khách hàng quay về trang chủ đặt vé
  return '/';
}
