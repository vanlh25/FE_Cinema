import {
  BarChart3,
  Building2,
  CalendarClock,
  Clapperboard,
  Film,
  Popcorn,
  ReceiptText,
  Users,
} from 'lucide-react';
import { cn } from '../../core/utils/formatters';

// Danh sách mục sidebar thu gọn mô phỏng giao diện quản trị thật
const PREVIEW_SIDEBAR_ITEMS = [
  { label: 'Thống kê doanh thu', icon: BarChart3, isActive: true },
  { label: 'Phim chiếu rạp', icon: Film, isActive: false },
  { label: 'Rạp & Phòng chiếu', icon: Building2, isActive: false },
  { label: 'Lịch & Suất chiếu', icon: CalendarClock, isActive: false },
  { label: 'Bắp nước & Combo', icon: Popcorn, isActive: false },
  { label: 'Đơn đặt vé', icon: ReceiptText, isActive: false },
  { label: 'Người dùng', icon: Users, isActive: false },
] as const;

/**
 * Thanh bên mẫu Clean Light Mode dùng trong khối xem thử AdminDashboardPreviewSection.
 *
 * @returns Sidebar màu admin-subtle nổi bật mục đang chọn bằng màu nhấn Đỏ điện ảnh
 */
export function AdminPreviewSidebar() {
  // Render cột điều hướng bên trái trên màn hình lớn
  return (
    <aside className="hidden border-r border-admin-border bg-admin-subtle p-3.5 lg:block">
      <div className="mb-4 flex items-center gap-2 px-2 py-1">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
          <Clapperboard
            className="h-4 w-4"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </span>
        <span translate="no" className="text-sm font-bold text-admin-text">
          CinePulse Ops
        </span>
      </div>

      <ul className="space-y-1">
        {PREVIEW_SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <div
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium',
                  item.isActive
                    ? 'bg-brand-soft-light font-semibold text-brand-text-light'
                    : 'text-admin-secondary',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{item.label}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
