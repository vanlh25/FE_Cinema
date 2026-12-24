import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageLoader } from '../../shared/components/PageLoader';
import { EUserRole } from '../types/auth.types';
import { getPostAuthRoute } from './authNavigation';
import { useAuth } from './useAuth';

// Nói rõ lý do chờ khi máy chủ chưa phản hồi
const RECONNECTING_LABEL = 'Chưa kết nối được máy chủ, đang thử lại…';

// Props cho cổng bảo vệ route yêu cầu đăng nhập và kiểm tra phân quyền theo vai trò
interface IProtectedRouteProps {
  // Danh sách vai trò được phép truy cập (nếu bỏ trống thì mọi tài khoản đã đăng nhập đều vào được)
  allowedRoles?: readonly EUserRole[];
  // Chế độ nền loading mặc định theo Gu A Light-First
  surface?: 'light' | 'theater';
}

/**
 * Cổng bảo vệ Route yêu cầu xác thực và phân quyền theo vai trò (CUSTOMER / STAFF / ADMIN).
 * Lưu ý: Kiểm tra ở Frontend chỉ phục vụ trải nghiệm điều hướng, mọi API nhạy cảm vẫn do BE_Cinema bảo vệ.
 *
 * @param props Chứa danh sách allowedRoles và chế độ nền surface khi đang tải phiên
 * @returns Outlet nếu hợp lệ, màn hình tải nếu đang khôi phục phiên, hoặc điều hướng /login / /403
 */
export function ProtectedRoute({
  allowedRoles,
  surface = 'light',
}: IProtectedRouteProps) {
  // Đọc thông tin người dùng và trạng thái khởi tạo phiên từ AuthContext
  const { user, isInitializing, isReconnecting } = useAuth();
  // Lưu vị trí URL hiện tại để quay lại đúng trang sau khi người dùng đăng nhập xong
  const location = useLocation();

  // Trong lúc đang khôi phục phiên lúc mới mở trang thì hiển thị khung tải gọn thay vì chuyển hướng nhầm
  if (isInitializing) {
    return <PageLoader surface={surface} label={isReconnecting ? RECONNECTING_LABEL : 'Đang kiểm tra phiên đăng nhập…'} />;
  }

  // Nếu chưa đăng nhập thì chuyển sang trang đăng nhập kèm thông tin đường dẫn cần quay lại
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }

  // Nếu tuyến đường có giới hạn vai trò và vai trò hiện tại không nằm trong danh sách cho phép
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    // Điều hướng sang trang thông báo không đủ quyền truy cập
    return <Navigate to="/403" replace />;
  }

  // Cho phép render toàn bộ route con khi đã đạt đủ điều kiện xác thực và phân quyền
  return <Outlet />;
}

/**
 * Cổng dành riêng cho khách chưa đăng nhập (ví dụ: trang /login, /register).
 * Nếu người dùng đã có phiên hợp lệ thì tự điều hướng về khu vực đúng vai trò.
 *
 * @returns Outlet cho khách vãng lai hoặc Navigate về trang chính theo vai trò
 */
export function GuestOnlyRoute() {
  // Đọc thông tin người dùng hiện tại từ AuthContext
  const { user, isInitializing, isReconnecting } = useAuth();
  // Lấy đích đã được ghi lại trước khi khách được chuyển sang đăng nhập.
  const { state } = useLocation();

  // Chờ khôi phục phiên xong trước khi quyết định hiển thị form đăng nhập
  if (isInitializing) {
    return <PageLoader surface="light" label={isReconnecting ? RECONNECTING_LABEL : 'Đang tải dữ liệu phiên…'} />;
  }

  // Nếu đã đăng nhập rồi thì không cho ở lại trang đăng nhập mà chuyển về đúng không gian làm việc
  if (user) {
    return <Navigate to={getPostAuthRoute(state, user.role)} replace />;
  }

  // Cho phép khách vãng lai xem trang đăng nhập / đăng ký
  return <Outlet />;
}

/**
 * Cổng cho luồng đặt vé: khách chưa đăng nhập và khách hàng đều vào được,
 * nhân viên và quản lý thì không vì họ bán vé ở quầy.
 */
export function BuyerRoute() {
  // Đợi khôi phục phiên xong để không coi nhầm người có tài khoản là khách
  const { user, isInitializing, isReconnecting } = useAuth();
  if (isInitializing) {
    return <PageLoader surface="light" label={isReconnecting ? RECONNECTING_LABEL : 'Đang tải dữ liệu phiên…'} />;
  }
  if (user && user.role !== EUserRole.CUSTOMER) {
    return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}
