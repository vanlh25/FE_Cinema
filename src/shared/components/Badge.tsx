import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../core/utils/formatters';

// 8 biến thể ngữ nghĩa của nhãn trạng thái trên toàn hệ thống (bổ sung couple cho Ghế Đôi Violet)
export type BadgeVariant =
  | 'neutral'
  | 'brand'
  | 'vip'
  | 'couple'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

// 2 mức kích thước của Badge
export type BadgeSize = 'sm' | 'md';

// Props của component Badge
export interface IBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  // Màu sắc ngữ nghĩa tương ứng trạng thái nghiệp vụ
  variant?: BadgeVariant;
  // Kích thước nhãn
  size?: BadgeSize;
  // Biểu tượng nhỏ phía trước văn bản (nếu cần nhấn mạnh trạng thái ngoài màu sắc)
  leadingIcon?: ReactNode;
}

// Ánh xạ class màu chuẩn tương phản WCAG AA theo từng biến thể (tự đổi theo Dark/Light)
const BADGE_VARIANT_STYLES: Record<BadgeVariant, string> = {
  // Nhãn trung tính cho thể loại phim, định dạng 2D/IMAX, phòng chiếu
  neutral: 'bg-surface-subtle text-surface-secondary border border-surface-border',
  // Nhãn nổi bật theo màu Đỏ điện ảnh (phân loại độ tuổi C18, đang chọn, suất hot)
  brand: 'bg-surface-brand-soft text-surface-brand-text border border-brand/25',
  // Nhãn Vàng Amber chỉ dành riêng cho đánh giá sao, hạng thành viên & ghế VIP
  vip: 'bg-surface-vip-soft text-surface-vip-text border border-vip/30',
  // Nhãn Tím Violet chỉ dành riêng cho hạng Ghế Đôi Sweetbox tách biệt hoàn toàn với màu Đỏ Đang chọn
  couple:
    'bg-surface-couple-soft text-surface-couple-text border border-seat-couple-border/35',
  // Nhãn xanh lục cho thanh toán thành công, vé hợp lệ
  success:
    'bg-surface-success-bg text-surface-success-text border border-surface-success-text/20',
  // Nhãn vàng cảnh báo cho tồn kho thấp, sắp hết hạn giữ ghế
  warning:
    'bg-surface-warning-bg text-surface-warning-text border border-surface-warning-text/25',
  // Nhãn đỏ lỗi cho vé đã hủy, tài khoản bị khóa
  danger:
    'bg-surface-danger-bg text-surface-danger-text border border-surface-danger-text/25',
  // Nhãn xanh dương cho phim sắp chiếu, thông tin hệ thống
  info: 'bg-surface-info-bg text-surface-info-text border border-surface-info-text/20',
};

// Ánh xạ kích thước padding và cỡ chữ cho Badge
const BADGE_SIZE_STYLES: Record<BadgeSize, string> = {
  // Nhãn gọn dùng trong bảng dữ liệu hoặc góc thẻ phim
  sm: 'px-2 py-0.5 text-[11px] gap-1',
  // Nhãn tiêu chuẩn dùng trong chi tiết đơn, tiêu đề trang
  md: 'px-2.5 py-1 text-xs gap-1.5',
};

/**
 * Component nhãn trạng thái dùng thống nhất trên cả giao diện Khách hàng và Quản trị.
 *
 * @param props Chứa variant, size, leadingIcon và nội dung nhãn
 * @returns Thẻ span định dạng badge gọn gàng không gãy dòng
 */
export function Badge({
  variant = 'neutral',
  size = 'md',
  leadingIcon,
  className,
  children,
  ...restProps
}: IBadgeProps) {
  // Render thẻ span badge kèm màu ngữ nghĩa tương ứng
  return (
    <span
      className={cn(
        // Bố cục hàng ngang gọn gàng, giữ chữ trên 1 dòng và bo góc chuẩn 6px
        'inline-flex items-center whitespace-nowrap rounded-md font-medium leading-none',
        // Áp dụng màu nền, chữ và viền theo biến thể
        BADGE_VARIANT_STYLES[variant],
        // Áp dụng đệm và cỡ chữ theo kích thước
        BADGE_SIZE_STYLES[size],
        className,
      )}
      {...restProps}
    >
      {/* Biểu tượng nhỏ hỗ trợ nhận diện trạng thái nếu được truyền vào */}
      {leadingIcon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {leadingIcon}
        </span>
      )}
      {/* Nội dung chữ của nhãn */}
      <span>{children}</span>
    </span>
  );
}
