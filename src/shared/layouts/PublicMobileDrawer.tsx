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
 * Menu điều hướng di động tách riêng khỏi PublicLayout giúp giữ mỗi component gọn dưới 250 dòng code thực.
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
  // Render khung menu thả xuống cùng nút tài khoản gọn gàng
  return (
    <div className="border-b border-cinema-border bg-cinema-surface px-4 pb-4 pt-2 lg:hidden">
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
                  ? 'bg-cinema-elevated text-cinema-text'
                  : 'text-cinema-secondary hover:bg-cinema-elevated/60 hover:text-cinema-text',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-3 flex flex-col gap-2 border-t border-cinema-border pt-3">
        {isAuthenticated && user ? (
          <>
            <Link
              to="/account/tickets"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm font-medium text-cinema-text hover:bg-cinema-elevated"
            >
              Vé của tôi ({user.fullName})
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
            <Link to="/login" onClick={onClose}>
              <Button variant="outline" size="sm" isFullWidth>
                Đăng nhập
              </Button>
            </Link>
            <Link to="/register" onClick={onClose}>
              <Button variant="primary" size="sm" isFullWidth>
                Đăng ký
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
