import {
  Clapperboard,
  History,
  LogOut,
  QrCode,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../core/auth/useAuth';
import { cn } from '../../core/utils/formatters';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';

// Danh sách nghiệp vụ chính của Nhân viên tại quầy vé
const STAFF_NAV_ITEMS = [
  { to: '/staff/checkin', label: 'Soát vé QR', icon: QrCode },
  { to: '/staff/pos', label: 'Bán vé tại quầy', icon: ShoppingBag },
  { to: '/staff/shifts', label: 'Ca bán vé', icon: Wallet },
  { to: '/staff/history', label: 'Lịch sử soát vé', icon: History },
] as const;

/**
 * Bố cục khu vực Nhân viên rạp chiếu phim (Clean Light Mode — tương phản cao, thao tác nhanh).
 * Tách biệt hoàn toàn khỏi giao diện tối của khách hàng để dễ đọc dưới ánh đèn quầy vé.
 *
 * @returns Khung làm việc vận hành quầy vé bọc Outlet
 */
export function StaffLayout() {
  // Đọc thông tin nhân viên đang đăng nhập và hàm đăng xuất từ AuthContext
  const { user, logout } = useAuth();
  // Hook điều hướng sau khi đăng xuất
  const navigate = useNavigate();

  // Thực hiện đăng xuất và chuyển về màn hình đăng nhập
  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login');
  };

  // Render không gian làm việc Staff ở chế độ Light-First thống nhất toàn hệ thống
  return (
    <div
      data-surface="light"
      className="flex min-h-[100dvh] flex-col bg-app-bg text-app-text"
    >
      {/* Thanh điều hướng quầy vé sạch sẽ, tương phản cao và cố định trên đỉnh */}
      <header className="sticky top-0 z-30 border-b print:hidden border-app-border bg-app-surface">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          {/* Khu vực logo và nhãn cổng Quầy vé */}
          <div className="flex items-center gap-3">
            <Link
              to="/staff/checkin"
              className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
                <Clapperboard
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <span
                translate="no"
                className="text-base font-bold tracking-tight text-app-text"
              >
                CinePulse
              </span>
            </Link>
            <Badge variant="brand" size="sm">
              Quầy vé
            </Badge>
          </div>

          {/* Thanh chuyển nhanh giữa các tác vụ chính của nhân viên */}
          <nav
            aria-label="Điều hướng nhân viên quầy vé"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto"
          >
            {STAFF_NAV_ITEMS.map((item) => {
              // Gán component icon từ danh sách để render trong JSX
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      isActive
                        ? 'bg-brand-soft-light font-semibold text-brand-text-light'
                        : 'text-app-secondary hover:bg-app-subtle hover:text-app-text',
                    )
                  }
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Thông tin ca làm việc của nhân viên và nút đăng xuất */}
          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden text-right xl:block">
                <p className="text-sm font-medium leading-tight text-app-text">
                  {user.fullName}
                </p>
                <p className="text-xs text-app-muted">{user.email}</p>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleLogout()}
              leftIcon={<LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              Đăng xuất
            </Button>
          </div>
        </div>
      </header>

      {/* Vùng nội dung chính của các màn hình soát vé và bán vé POS */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
