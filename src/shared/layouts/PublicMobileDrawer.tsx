import { Link, NavLink } from 'react-router-dom';
import type { IAuthUser } from '../../core/types/auth.types';
import { cn } from '../../core/utils/formatters';
import { Button } from '../components/Button';

// Mô tả 1 liên kết điều hướng trên thanh Header công khai
export interface IPublicNavItem {
  // Đường dẫn route công khai
  to: string;
  // Nhãn hiển thị ngắn gọn
  label: string;
  // Cờ so khớp chính xác đường dẫn
  isEnd: boolean;
}

// Props cho menu thả xuống trên màn hình di động & máy tính bảng của PublicLayout
interface IPublicMobileDrawerProps {
  // Danh sách liên kết điều hướng chính
  navItems: readonly IPublicNavItem[];
  // Hồ sơ người dùng hiện đang đăng nhập (hoặc null nếu là khách)
  user: IAuthUser | null;
  // Trạng thái đã xác thực hay chưa
  isAuthenticated: boolean;
  // Hàm đóng menu khi chọn một mục bất kỳ
  onClose: () => void;
  // Hàm đăng xuất tài khoản
  onLogout: () => Promise<void>;
}

/**
 * Menu điều hướng di động nền sáng sạch tách riêng khỏi PublicLayout.
 *
 * @param props Danh sách link, trạng thái đăng nhập và các callback đóng/đăng xuất
 * @returns Khung menu di động hiển thị trên màn hình nhỏ hơn 1024px
 */
export function PublicMobileDrawer({
  navItems,
  user,
  isAuthenticated,
  onClose,
  onLogout,
}: IPublicMobileDrawerProps) {
  // Render khung menu thả xuống đồng bộ bề mặt Light-First
  return (
    <div className="border-b border-app-border bg-app-surface px-4 pb-4 pt-2 shadow-app-card lg:hidden">
      <nav aria-label="Điều hướng di động" className="flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.isEnd}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'bg-brand-soft-light font-semibold text-brand-text-light'
                  : 'text-app-secondary hover:bg-app-subtle hover:text-app-text',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-3 flex flex-col gap-2 border-t border-app-border pt-3">
        {isAuthenticated && user ? (
          <>
            <Link
              to="/account/tickets"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm font-medium text-app-text hover:bg-app-subtle"
            >
              Vé điện tử
            </Link>
            <Link
              to="/account/profile"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm font-medium text-app-text hover:bg-app-subtle focus-visible:outline-brand"
            >
              Hồ sơ cá nhân
            </Link>
            {/* Cho thành viên mở phần bảo mật trực tiếp từ menu trên điện thoại. */}
            <Link
              to="/account/change-password"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm font-medium text-app-text hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Đổi mật khẩu
            </Link>
            <Button
              variant="outline"
              size="sm"
              isFullWidth
              onClick={() => void onLogout()}
            >
              Đăng xuất
            </Button>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Link to="/ticket-lookup" onClick={onClose} className="col-span-2 rounded-lg px-3 py-2.5 text-sm font-medium text-app-text hover:bg-app-subtle focus-visible:outline-brand">
              Tra cứu vé
            </Link>
            {/* Mỗi lối vào chỉ có một điểm focus để bấm bằng bàn phím hoặc cảm ứng. */}
            <Link
              to="/login"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-app-border-strong px-3 text-sm font-medium text-app-text hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Đăng ký
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
