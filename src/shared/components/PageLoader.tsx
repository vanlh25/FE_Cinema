import { Loader2 } from 'lucide-react';

// Props của màn hình tải trung gian dùng cho React.Suspense và RouteGuard
interface IPageLoaderProps {
  // Chế độ nền khớp với khu vực đang chuyển trang (Dark cho Khách hàng, Light cho Staff/Admin)
  surface?: 'cinema' | 'ops';
  // Thông điệp ngắn mô tả trạng thái tải (kết thúc bằng dấu … chuẩn typography)
  label?: string;
}

/**
 * Màn hình chờ gọn gàng dùng làm fallback cho React.Suspense khi lazy-load route
 * hoặc khi AuthProvider đang khôi phục phiên đăng nhập.
 *
 * @param props Chứa surface và nhãn hiển thị tùy chọn
 * @returns Khung tải toàn màn hình không gây nháy nền sai chế độ sáng/tối
 */
export function PageLoader({
  surface = 'cinema',
  label = 'Đang tải trang…',
}: IPageLoaderProps) {
  // Render khung căn giữa với màu nền ăn khớp đúng surface hiện tại
  return (
    <div
      data-surface={surface}
      role="status"
      aria-live="polite"
      className="flex min-h-[50dvh] w-full flex-col items-center justify-center gap-3 bg-surface-bg px-6 py-12 text-surface-secondary"
    >
      {/* Biểu tượng tải màu thương hiệu Đỏ điện ảnh */}
      <Loader2
        className="h-7 w-7 animate-spin text-brand"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {/* Nhãn thông báo trạng thái cho người dùng và trình đọc màn hình */}
      <p className="text-sm font-medium text-surface-secondary">{label}</p>
    </div>
  );
}
