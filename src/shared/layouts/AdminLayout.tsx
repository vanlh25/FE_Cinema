import {
  BarChart3,
  Building2,
  CalendarClock,
  Clapperboard,
  ExternalLink,
  FileSpreadsheet,
  Film,
  History,
  Image as ImageIcon,
  LogOut,
  Menu,
  MessageSquareText,
  Newspaper,
  Popcorn,
  ReceiptText,
  Tag,
  TicketPercent,
  Undo2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../core/auth/useAuth';
import { cn } from '../../core/utils/formatters';
import { Button } from '../components/Button';

// Kiểu dữ liệu cho từng mục điều hướng trong thanh bên quản trị
interface IAdminNavItem {
  // Đường dẫn route trong nhánh /admin
  to: string;
  // Nhãn tiếng Việt hiển thị trên menu
  label: string;
  // Biểu tượng từ bộ lucide-react
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  // Cờ so khớp chính xác đường dẫn (dùng cho /admin)
  isEnd?: boolean;
}

// Danh sách các nhóm menu quản trị sắp xếp theo đúng nghiệp vụ rạp phim
const ADMIN_NAV_GROUPS: ReadonlyArray<{
  groupLabel: string;
  items: readonly IAdminNavItem[];
}> = [
  {
    groupLabel: 'Tổng quan',
    items: [
      { to: '/admin', label: 'Thống kê doanh thu', icon: BarChart3, isEnd: true },
      { to: '/admin/reports', label: 'Báo cáo bán hàng', icon: FileSpreadsheet },
      { to: '/admin/audit-logs', label: 'Nhật ký thao tác', icon: History },
    ],
  },
  {
    groupLabel: 'Danh mục rạp',
    items: [
      { to: '/admin/movies', label: 'Phim chiếu rạp', icon: Film },
      { to: '/admin/cinemas', label: 'Rạp & Phòng chiếu', icon: Building2 },
      { to: '/admin/showtimes', label: 'Lịch & Suất chiếu', icon: CalendarClock },
    ],
  },
  {
    groupLabel: 'Vận hành & Bán hàng',
    items: [
      { to: '/admin/ticket-prices', label: 'Bảng giá vé', icon: Tag },
      { to: '/admin/concessions', label: 'Bắp nước & Combo', icon: Popcorn },
      { to: '/admin/promotions', label: 'Khuyến mãi', icon: TicketPercent },
      { to: '/admin/bookings', label: 'Đơn đặt vé', icon: ReceiptText },
      { to: '/admin/shifts', label: 'Ca bán vé', icon: Wallet },
      { to: '/admin/refunds', label: 'Hoàn tiền', icon: Undo2 },
      { to: '/admin/users', label: 'Người dùng', icon: Users },
    ],
  },
  {
    groupLabel: 'Nội dung',
    items: [
      { to: '/admin/reviews', label: 'Đánh giá phim', icon: MessageSquareText },
      { to: '/admin/banners', label: 'Banner trang chủ', icon: ImageIcon },
      { to: '/admin/news', label: 'Tin tức', icon: Newspaper },
    ],
  },
];

/**
 * Bố cục khu vực Quản trị viên (Clean Light Mode chuẩn bảng dữ liệu Linear/Stripe).
 * Gồm thanh điều hướng bên trái có thể thu gọn trên mobile/tablet, thanh tiêu đề gọn và vùng nội dung chính.
 *
 * @returns Khung Admin Dashboard bọc Outlet
 */
export function AdminLayout() {
  // Đọc thông tin quản trị viên và hàm đăng xuất từ AuthContext
  const { user, logout } = useAuth();
  // Trạng thái đóng/mở sidebar dạng ngăn kéo trên màn hình nhỏ hơn 1024px
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  // Hook điều hướng sau khi đăng xuất
  const navigate = useNavigate();

  // Xử lý đăng xuất và chuyển về màn hình đăng nhập
  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login');
  };

  // Nội dung danh sách menu dùng chung cho cả sidebar cố định desktop và drawer mobile
  const renderNavigationLinks = () => (
    <nav aria-label="Menu quản trị hệ thống" className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.groupLabel}>
          {/* Nhãn phân nhóm menu nhẹ nhàng giúp quản trị viên định vị nhanh */}
          <p className="mb-1.5 px-2.5 text-xs font-medium text-app-muted">
            {group.groupLabel}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              // Lấy component icon từ cấu hình mục menu
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.isEnd}
                    onClick={() => setIsSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                        isActive
                          ? 'bg-brand-soft-light font-semibold text-brand-text-light'
                          : 'text-app-secondary hover:bg-app-surface hover:text-app-text',
                      )
                    }
                  >
                    <Icon
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  // Render khung giao diện Admin ở chế độ Light-First thống nhất
  return (
    <div
      data-surface="light"
      className="flex min-h-[100dvh] bg-app-bg text-app-text"
    >
      {/* Thanh bên trái cố định trên màn hình desktop (lg trở lên) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-app-border bg-app-subtle lg:flex">
        {/* Khu vực logo thương hiệu trên đầu thanh bên */}
        <div className="flex h-14 items-center gap-2.5 border-b border-app-border px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
            <Clapperboard
              className="h-4 w-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <p
              translate="no"
              className="truncate text-sm font-bold leading-tight text-app-text"
            >
              CinePulse
            </p>
            <p className="text-[11px] text-app-muted">Bảng quản trị</p>
          </div>
        </div>

        {/* Danh sách các nhóm menu quản trị */}
        {renderNavigationLinks()}

        {/* Chân sidebar có nút mở nhanh trang khách hàng */}
        <div className="border-t border-app-border p-3">
          <Link
            to="/"
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-app-secondary transition-colors duration-150 hover:bg-app-surface hover:text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span>Xem trang khách hàng</span>
            <ExternalLink
              className="h-3.5 w-3.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>
      </aside>

      {/* Ngăn kéo menu trượt từ trái trên thiết bị di động và máy tính bảng */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-theater-bg/50"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-app-border bg-app-subtle">
            <div className="flex h-14 items-center justify-between border-b border-app-border px-4">
              <span translate="no" className="text-sm font-bold text-app-text">
                CinePulse Admin
              </span>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                aria-label="Đóng thanh menu quản trị"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-app-muted hover:bg-app-surface hover:text-app-text"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            {renderNavigationLinks()}
          </aside>
        </div>
      )}

      {/* Cột phải chứa Topbar và không gian hiển thị bảng dữ liệu */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Thanh tiêu đề trên cùng gọn 56px */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-app-border bg-app-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Nút mở menu sidebar cho màn hình nhỏ */}
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Mở thanh menu quản trị"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-app-border text-app-text hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <p className="text-sm font-semibold text-app-text">
              Hệ thống quản trị rạp chiếu phim
            </p>
          </div>

          {/* Thông tin tài khoản Admin và nút đăng xuất */}
          <div className="flex items-center gap-3">
            {user && (
              <span className="hidden text-xs font-medium text-app-secondary sm:inline">
                {user.fullName}
              </span>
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
        </header>

        {/* Nội dung chính của từng trang quản trị */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
