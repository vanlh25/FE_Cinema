import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../core/utils/formatters';

// Props cho màn hình / khối trạng thái rỗng (bắt buộc trong 4 trạng thái Loading/Success/Error/Empty)
export interface IEmptyStateProps {
  // Tiêu đề ngắn gọn nêu rõ vì sao chưa có dữ liệu
  title: string;
  // Mô tả hướng dẫn bước tiếp theo cho người dùng
  description?: string;
  // Biểu tượng tùy chỉnh theo ngữ cảnh (mặc định dùng icon Inbox của lucide-react)
  icon?: ReactNode;
  // Nút hành động gợi ý bước tiếp theo (Call To Action)
  action?: ReactNode;
  // Khung này là nội dung chính của cả trang nên tiêu đề phải là h1
  isPageHeading?: boolean;
  // Lớp CSS bổ sung cho khung ngoài
  className?: string;
}

/**
 * Component hiển thị trạng thái chưa có dữ liệu rõ ràng, có hướng dẫn hành động thay vì để khoảng trắng.
 *
 * @param props Chứa title, description, icon và nút action tùy chọn
 * @returns Khung EmptyState nhất quán theo Gu A (Light-First) và khung phòng chiếu tối (theater)
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  isPageHeading = false,
  className,
}: IEmptyStateProps) {
  // Chọn cấp tiêu đề đúng với vai trò của khung trong trang
  const Heading = isPageHeading ? 'h1' : 'h3';
  // Render khung căn giữa với viền nét đứt nhẹ tinh tế
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-border-strong bg-surface-card px-6 py-10 text-center',
        className,
      )}
    >
      {/* Vòng tròn nhẹ chứa biểu tượng minh họa trạng thái trống */}
      <div
        aria-hidden="true"
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-subtle text-surface-muted"
      >
        {icon ?? <Inbox className="h-6 w-6" strokeWidth={1.75} />}
      </div>

      {/* Tiêu đề trạng thái trống dễ hiểu */}
      <Heading className="text-base font-semibold text-surface-text">{title}</Heading>

      {/* Mô tả chi tiết ngắn gọn giúp người dùng biết cách khắc phục hoặc lọc lại */}
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-surface-secondary">
          {description}
        </p>
      )}

      {/* Vùng đặt nút hành động (ví dụ: Xóa bộ lọc, Chọn ngày khác, Tạo phim mới) */}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
