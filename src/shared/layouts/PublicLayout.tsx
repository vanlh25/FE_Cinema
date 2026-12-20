import {
  Clapperboard,
  LogOut,
  Menu,
  Shield,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AdvisorWidget } from '../../features/ai-advisor/components/AdvisorWidget';
import { AdvisorChatProvider } from '../../features/ai-advisor/hooks/AdvisorChatProvider';
import { useAuth } from '../../core/auth/useAuth';
import { EUserRole } from '../../core/types/auth.types';
import { cn } from '../../core/utils/formatters';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { useNotificationRealtime } from '../../features/notifications/hooks/useUnreadNotifications';
import {
  PublicMobileDrawer,
  type IPublicNavItem,
} from './PublicMobileDrawer';

// Danh sách mục điều hướng chính trên thanh Header khách hàng (ngắn gọn, 1 dòng trên desktop)
const PUBLIC_NAV_ITEMS: readonly IPublicNavItem[] = [
  { to: '/', label: 'Trang chủ', isEnd: true },
  { to: '/movies', label: 'Phim chiếu rạp', isEnd: false },
  { to: '/showtimes', label: 'Lịch chiếu', isEnd: false },
  { to: '/cinemas', label: 'Hệ thống rạp', isEnd: false },
  { to: '/promotions', label: 'Ưu đãi', isEnd: false },
];

/**
 * Bố cục chung cho khu vực Khách hàng theo Gu A — Light-First Sáng sạch, Hiện đại.
 * Header trắng cố định cao 68px, nền tổng thể #F6F7F9 thoáng mắt và đồng bộ hoàn toàn với Staff/Admin.
 *
 * @returns Khung trang công khai bọc vùng nội dung Outlet
 */
export function PublicLayout() {
  // Đọc thông tin người dùng hiện hành và hàm đăng xuất từ AuthContext
  const { user, isAuthenticated, logout } = useAuth();
  // Duy trì đúng một luồng realtime cho badge trên tất cả trang công khai của tài khoản.
  const { data: unread } = useNotificationRealtime(user?.id);
  // Trạng thái đóng/mở menu điều hướng trên màn hình di động
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  // Hook điều hướng sau khi đăng xuất thành công
  const navigate = useNavigate();

  // Xử lý đăng xuất và đưa người dùng về trang chủ
  const handleLogout = async (): Promise<void> => {
    await logout();
    setIsMobileMenuOpen(false);
    navigate('/');
  };

  // Xác định liên kết chuyển nhanh sang cổng nội bộ nếu người dùng là Nhân viên hoặc Quản trị viên
  const internalPortalPath =
    user?.role === EUserRole.ADMIN
      ? '/admin'
      : user?.role === EUserRole.STAFF
        ? '/staff/checkin'
        : null;

  // Render khung giao diện Light-First sáng sạch toàn trang
  return (
    <div
      data-surface="light"
      className="flex min-h-[100dvh] flex-col bg-app-bg text-app-text"
    >
      {/* Liên kết nhảy nhanh tới nội dung chính cho người dùng bàn phím */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Chuyển đến nội dung chính
      </a>

      {/* Thanh điều hướng cố định nền trắng sắc nét cao 68px */}
      <header className="sticky top-0 z-40 h-[68px] border-b border-app-border bg-app-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 xl:gap-6 xl:px-8">
          {/* Logo thương hiệu CinePulse Đỏ Thuần Điện Ảnh */}
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
              <Clapperboard
                className="h-5 w-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <span
              translate="no"
              className="text-lg font-bold tracking-tight text-app-text"
            >
              CinePulse
            </span>
          </Link>

          {/* Menu điều hướng chính hiển thị 1 dòng duy nhất trên desktop */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1 lg:flex"
          >
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.isEnd}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium transition-colors duration-150 xl:px-3.5',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    isActive
                      ? 'bg-brand-soft-light text-brand-text-light font-semibold'
                      : 'text-app-secondary hover:bg-app-subtle hover:text-app-text',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Cụm thao tác tài khoản ở bên phải trên desktop */}
          <div className="hidden items-center gap-2.5 lg:flex">
            {isAuthenticated && user ? (
              <>
                {internalPortalPath && (
                  <Link
                    to={internalPortalPath}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-app-border-strong bg-app-surface px-3 text-xs font-medium text-app-text transition-colors duration-150 hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Shield
                      className="h-3.5 w-3.5 text-brand"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>
                      {user.role === EUserRole.ADMIN ? 'Quản trị' : 'Quầy vé'}
                    </span>
                  </Link>
                )}

                <Link
                  to="/account/tickets"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium text-app-secondary transition-colors duration-150 hover:bg-app-subtle hover:text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Ticket
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Vé của tôi</span>
                </Link>

                <Link
                  to="/account/profile"
                  className="inline-flex h-9 max-w-[115px] min-w-0 items-center gap-2 rounded-lg border border-app-border bg-app-bg px-3 text-sm font-medium text-app-text transition-colors duration-150 hover:border-app-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand xl:max-w-[170px]"
                >
                  <User
                    className="h-4 w-4 shrink-0 text-app-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{user.fullName}</span>
                </Link>

                <NotificationBell count={unread?.count} />

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label="Đăng xuất tài khoản"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-app-muted transition-colors duration-150 hover:bg-app-subtle hover:text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <LogOut
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium text-app-secondary transition-colors duration-150 hover:bg-app-subtle hover:text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Đăng nhập
                </Link>
                {/* Dùng link làm điểm bấm duy nhất thay vì lồng thêm một nút bên trong. */}
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-brand px-3 text-xs font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>

          {/* Nút bật/tắt menu di động trên màn hình nhỏ hơn 1024px */}
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            {isAuthenticated && user && <NotificationBell count={unread?.count} />}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-app-border text-app-text transition-colors duration-150 hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Ngăn kéo menu thả xuống dành cho điện thoại và máy tính bảng */}
        {isMobileMenuOpen && (
          <PublicMobileDrawer
            navItems={PUBLIC_NAV_ITEMS}
            user={user}
            isAuthenticated={isAuthenticated}
            onClose={() => setIsMobileMenuOpen(false)}
            onLogout={handleLogout}
          />
        )}
      </header>

      {/* Vùng nội dung chính render các trang khách hàng */}
      <AdvisorChatProvider>
        <main id="main-content" className="flex-1">
          <Outlet />
        </main>
        {/* Khung chat nổi dùng chung hội thoại với trang trợ lý */}
        <AdvisorWidget />
      </AdvisorChatProvider>

      {/* Chân trang nền trắng sáng gọn gàng */}
      <footer className="border-t border-app-border bg-app-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-app-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
              <Clapperboard
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <span className="font-medium text-app-secondary">
              CinePulse — Hệ thống đặt vé xem phim và soát vé trực tuyến
            </span>
          </div>
          <p className="text-xs text-app-muted">
            Giờ chiếu hiển thị theo múi giờ Việt Nam (GMT+7)
          </p>
        </div>
      </footer>
    </div>
  );
}
