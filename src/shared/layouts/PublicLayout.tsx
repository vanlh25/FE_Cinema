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
import { useAuth } from '../../core/auth/useAuth';
import { EUserRole } from '../../core/types/auth.types';
import { cn } from '../../core/utils/formatters';
import { Button } from '../components/Button';
import {
  PublicMobileDrawer,
  type IPublicNavItem,
} from './PublicMobileDrawer';

// Danh sách mục điều hướng chính trên thanh Header khách hàng (ngắn gọn, hiển thị 1 dòng chuẩn desktop)
const PUBLIC_NAV_ITEMS: readonly IPublicNavItem[] = [
  { to: '/', label: 'Trang chủ', isEnd: true },
  { to: '/movies', label: 'Phim chiếu rạp', isEnd: false },
  { to: '/showtimes', label: 'Lịch chiếu', isEnd: false },
  { to: '/cinemas', label: 'Hệ thống rạp', isEnd: false },
  { to: '/promotions', label: 'Ưu đãi', isEnd: false },
] as const;

/**
 * Bố cục chung cho toàn bộ khu vực Khách hàng (Cinema Dark Mode — Obsidian trung tính).
 * Bao gồm link nhảy nhanh skip-to-content, Header cố định cao 68px, menu di động và Footer gọn.
 *
 * @returns Khung trang công khai bọc vùng nội dung Outlet
 */
export function PublicLayout() {
  // Đọc thông tin người dùng hiện hành và hàm đăng xuất từ AuthContext
  const { user, isAuthenticated, logout } = useAuth();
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

  // Render khung giao diện Cinema Dark Mode cố định toàn trang
  return (
    <div
      data-surface="cinema"
      className="flex min-h-[100dvh] flex-col bg-cinema-bg text-cinema-text"
    >
      {/* Liên kết bỏ qua điều hướng hỗ trợ người dùng bàn phím nhảy thẳng tới nội dung chính */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Chuyển đến nội dung chính
      </a>

      {/* Thanh điều hướng cố định phía trên chiều cao chuẩn 68px (tối đa 80px) */}
      <header className="sticky top-0 z-40 h-[68px] border-b border-cinema-border bg-cinema-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Logo thương hiệu CinePulse bấm về trang chủ */}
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
              className="text-lg font-bold tracking-tight text-cinema-text"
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
                    'whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                    isActive
                      ? 'bg-cinema-elevated text-cinema-text'
                      : 'text-cinema-secondary hover:bg-cinema-elevated/60 hover:text-cinema-text',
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
                {/* Nút chuyển nhanh sang không gian làm việc cho Staff / Admin */}
                {internalPortalPath && (
                  <Link
                    to={internalPortalPath}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-cinema-border-strong px-3 text-xs font-medium text-cinema-text transition-colors duration-150 hover:bg-cinema-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Shield
                      className="h-3.5 w-3.5 text-brand-text-dark"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>
                      {user.role === EUserRole.ADMIN ? 'Quản trị' : 'Quầy vé'}
                    </span>
                  </Link>
                )}

                {/* Nút xem vé điện tử của khách hàng */}
                <Link
                  to="/account/tickets"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium text-cinema-secondary transition-colors duration-150 hover:bg-cinema-elevated hover:text-cinema-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Ticket
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Vé của tôi</span>
                </Link>

                {/* Tên người dùng dẫn tới hồ sơ cá nhân */}
                <Link
                  to="/account/profile"
                  className="inline-flex h-9 max-w-[170px] items-center gap-2 rounded-lg border border-cinema-border bg-cinema-elevated px-3 text-sm font-medium text-cinema-text transition-colors duration-150 hover:border-cinema-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <User
                    className="h-4 w-4 shrink-0 text-cinema-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{user.fullName}</span>
                </Link>

                {/* Nút đăng xuất dạng biểu tượng kèm aria-label chuẩn accessibility */}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label="Đăng xuất tài khoản"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-cinema-muted transition-colors duration-150 hover:bg-cinema-elevated hover:text-cinema-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium text-cinema-secondary transition-colors duration-150 hover:bg-cinema-elevated hover:text-cinema-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Đăng nhập
                </Link>
                <Link to="/register">
                  <Button size="sm" variant="primary">
                    Đăng ký
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Nút bật/tắt menu di động trên màn hình nhỏ hơn 1024px */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-cinema-border text-cinema-text transition-colors duration-150 hover:bg-cinema-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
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
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      {/* Chân trang gọn gàng đồng nhất nền Cinema Dark Mode */}
      <footer className="border-t border-cinema-border bg-cinema-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-cinema-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
              <Clapperboard
                className="h-4 w-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <span className="font-medium text-cinema-secondary">
              CinePulse — Hệ thống đặt vé xem phim và soát vé trực tuyến
            </span>
          </div>
          <p className="text-xs text-cinema-muted">
            Giờ chiếu hiển thị theo múi giờ Việt Nam (GMT+7)
          </p>
        </div>
      </footer>
    </div>
  );
}
