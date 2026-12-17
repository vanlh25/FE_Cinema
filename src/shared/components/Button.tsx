import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from '../../core/utils/formatters';

// Các biến thể giao diện tường minh của nút bấm (tránh lạm dụng cờ boolean rời rạc)
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';

// Các kích thước chuẩn hóa của nút bấm trên toàn ứng dụng Web
export type ButtonSize = 'sm' | 'md' | 'lg';

// Props của component Button hỗ trợ truyền ref trực tiếp theo chuẩn React 19
export interface IButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  // Kiểu hiển thị chính/phụ của nút bấm
  variant?: ButtonVariant;
  // Kích thước chiều cao và padding của nút
  size?: ButtonSize;
  // Trạng thái đang xử lý bất đồng bộ (khóa nút và hiện biểu tượng xoay gọn)
  isLoading?: boolean;
  // Kéo rộng nút hết chiều ngang khung chứa khi cần (ví dụ nút submit form)
  isFullWidth?: boolean;
  // Biểu tượng tùy chọn hiển thị phía bên trái nhãn nút
  leftIcon?: ReactNode;
  // Biểu tượng tùy chọn hiển thị phía bên phải nhãn nút
  rightIcon?: ReactNode;
  // Tham chiếu trực tiếp tới thẻ button gốc (chuẩn React 19 không cần forwardRef)
  ref?: Ref<HTMLButtonElement>;
}

// Bảng ánh xạ style theo từng biến thể, tự thích nghi với cả Dark Mode và Light Mode
const BUTTON_VARIANT_STYLES: Record<ButtonVariant, string> = {
  // Nút hành động chính mang màu Đỏ điện ảnh duy nhất (tương phản 4.70:1 với chữ trắng)
  primary:
    'bg-brand text-white border border-transparent hover:bg-brand-hover active:bg-brand-active',
  // Nút phụ nền surface-subtle gọn gàng cho hành động thứ cấp
  secondary:
    'bg-surface-subtle text-surface-text border border-surface-border hover:border-surface-border-strong',
  // Nút viền mảnh dùng cho hành động trung tính hoặc lọc nhanh
  outline:
    'bg-transparent text-surface-text border border-surface-border-strong hover:bg-surface-subtle',
  // Nút nền trong suốt dùng cho thanh công cụ, header hoặc hành động nhẹ
  ghost:
    'bg-transparent text-surface-secondary border border-transparent hover:bg-surface-subtle hover:text-surface-text',
  // Nút cảnh báo cho thao tác xóa/hủy có rủi ro
  danger:
    'bg-surface-danger-bg text-surface-danger-text border border-surface-danger-text/30 hover:bg-surface-danger-text hover:text-white',
};

// Bảng ánh xạ kích thước bảo đảm vùng bấm đủ thoáng (tối thiểu 36px đến 48px)
const BUTTON_SIZE_STYLES: Record<ButtonSize, string> = {
  // Kích thước nhỏ gọn cho bảng dữ liệu, toolbar
  sm: 'h-9 px-3 text-xs gap-1.5',
  // Kích thước tiêu chuẩn cho đa số nút thao tác
  md: 'h-10 px-4 text-sm gap-2',
  // Kích thước nổi bật cho CTA đặt vé, thanh toán
  lg: 'h-12 px-5 text-sm gap-2',
};

/**
 * Component nút bấm chuẩn Design System, hỗ trợ đầy đủ trạng thái hover, focus-visible,
 * active tactile push, loading và disabled trên cả 2 chế độ Cinema Dark & Ops Light.
 *
 * @param props Thuộc tính chuẩn của button kèm variant, size, isLoading và icon
 * @returns Thẻ button chuẩn accessibility với tương phản WCAG AA
 */
export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isFullWidth = false,
  leftIcon,
  rightIcon,
  type = 'button',
  disabled,
  className,
  children,
  ref,
  ...restProps
}: IButtonProps) {
  // Nút bị vô hiệu hóa khi đang tải dữ liệu hoặc được truyền disabled từ bên ngoài
  const isDisabled = Boolean(disabled || isLoading);

  // Render thẻ button gốc kèm lớp style tương tác nhất quán
  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        // Căn hàng ngang, không cho phép chữ nút gãy dòng, phản hồi nhấn vật lý nhẹ
        'inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-lg font-medium',
        // Khai báo rõ từng thuộc tính chuyển động, tuyệt đối không dùng transition-all
        'transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out',
        // Phản hồi nhấn nhẹ khi bấm và vòng focus rõ ràng cho bàn phím
        'active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-bg',
        // Kiểu khi bị khóa tương tác
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        // Áp dụng màu theo biến thể
        BUTTON_VARIANT_STYLES[variant],
        // Áp dụng chiều cao và padding theo kích thước
        BUTTON_SIZE_STYLES[size],
        // Kéo rộng 100% khung chứa nếu bật isFullWidth
        isFullWidth && 'w-full',
        // Cho phép ghi đè bổ sung có kiểm soát từ nơi sử dụng
        className,
      )}
      {...restProps}
    >
      {/* Hiển thị spinner xoay gọn khi đang gửi request, ngược lại hiển thị icon trái nếu có */}
      {isLoading ? (
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ) : (
        leftIcon && (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {leftIcon}
          </span>
        )
      )}

      {/* Nội dung nhãn nút bấm */}
      <span>{children}</span>

      {/* Hiển thị icon phải nếu có và không ở trạng thái loading */}
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {rightIcon}
        </span>
      )}
    </button>
  );
}
