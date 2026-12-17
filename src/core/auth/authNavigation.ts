import { EUserRole } from '../types/auth.types';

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
