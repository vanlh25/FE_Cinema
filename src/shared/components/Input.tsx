import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { cn } from '../../core/utils/formatters';

// Props của component Input chuẩn Form Pattern (Label trên, Error sát dưới)
export interface IInputProps extends InputHTMLAttributes<HTMLInputElement> {
  // Nhãn hiển thị phía trên ô nhập liệu (không dùng placeholder thay label)
  label?: string;
  // Văn bản gợi ý ngắn phía dưới ô nhập khi chưa có lỗi
  helperText?: string;
  // Thông báo lỗi validation hiển thị sát ngay bên dưới ô nhập
  error?: string;
  // Biểu tượng hoặc ký hiệu đặt bên trái bên trong ô nhập
  leadingSlot?: ReactNode;
  // Nút hoặc ký hiệu đặt bên phải bên trong ô nhập (ví dụ nút hiện/ẩn mật khẩu)
  trailingSlot?: ReactNode;
  // Lớp CSS bổ sung cho khối bọc ngoài cùng của trường nhập
  containerClassName?: string;
  // Tham chiếu trực tiếp tới thẻ input gốc theo chuẩn React 19 (tương thích React Hook Form)
  ref?: Ref<HTMLInputElement>;
}

/**
 * Component ô nhập liệu chuẩn Design System, tương thích trực tiếp với React Hook Form + Zod,
 * đảm bảo tương phản WCAG AA trên cả nền Cinema Dark và Ops Light.
 *
 * @param props Chứa label, error, helperText, leadingSlot, trailingSlot và các thuộc tính input chuẩn
 * @returns Khối trường nhập liệu đầy đủ accessibility (htmlFor, aria-invalid, aria-describedby)
 */
export function Input({
  label,
  helperText,
  error,
  leadingSlot,
  trailingSlot,
  id,
  required,
  disabled,
  className,
  containerClassName,
  ref,
  ...restProps
}: IInputProps) {
  // Sinh ID tự động duy nhất phòng trường hợp nơi gọi không truyền thuộc tính id
  const generatedId = useId();
  // Ưu tiên dùng id do người gọi truyền vào, nếu không có thì dùng id vừa sinh
  const inputId = id ?? generatedId;
  // ID phần tử mô tả lỗi dùng để gắn aria-describedby cho trình đọc màn hình
  const errorId = `${inputId}-error`;
  // ID phần tử gợi ý dùng khi chưa phát sinh lỗi
  const helperId = `${inputId}-helper`;
  // Xác định thuộc tính aria-describedby phù hợp trạng thái lỗi hoặc gợi ý
  const describedById = error ? errorId : helperText ? helperId : undefined;

  // Render khối trường nhập liệu xếp dọc với khoảng cách chuẩn gap-1.5
  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {/* Hiển thị nhãn trường nhập có thể bấm vào để focus trực tiếp ô input */}
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-surface-text"
        >
          {/* Nội dung nhãn */}
          <span>{label}</span>
          {/* Dấu sao đỏ nhỏ báo hiệu trường bắt buộc nhập */}
          {required && (
            <span className="ml-1 text-brand" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {/* Khung bao ô nhập liệu để căn chỉnh leadingSlot và trailingSlot */}
      <div className="relative flex items-center">
        {/* Biểu tượng bên trái (ví dụ kính lúp tìm kiếm, biểu tượng email) */}
        {leadingSlot && (
          <span
            className="pointer-events-none absolute left-3 inline-flex items-center text-surface-muted"
            aria-hidden="true"
          >
            {leadingSlot}
          </span>
        )}

        {/* Thẻ input HTML chuẩn với viền, nền và focus ring theo Design Tokens */}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedById}
          className={cn(
            // Kích thước chuẩn chiều cao 42px, bo góc 8px, nền surface-card rõ ràng
            'h-[42px] w-full rounded-lg border bg-surface-card text-sm text-surface-text',
            // Màu placeholder đạt tương phản dễ đọc và chuyển màu viền mượt 150ms
            'placeholder:text-surface-muted transition-[border-color,box-shadow,background-color] duration-150',
            // Vòng focus-visible sắc nét không làm nhảy bố cục
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-surface-bg',
            // Trạng thái bị khóa nhập liệu
            'disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60',
            // Tự động tăng đệm trái nếu có biểu tượng bên trái
            leadingSlot ? 'pl-10' : 'pl-3.5',
            // Tự động tăng đệm phải nếu có nút/biểu tượng bên phải
            trailingSlot ? 'pr-10' : 'pr-3.5',
            // Chuyển viền sang màu lỗi khi có thông báo lỗi validation
            error
              ? 'border-surface-danger-text focus-visible:ring-surface-danger-text'
              : 'border-surface-border-strong hover:border-surface-muted focus-visible:border-brand focus-visible:ring-brand',
            className,
          )}
          {...restProps}
        />

        {/* Vùng đặt nút/icon phụ bên phải ô nhập liệu */}
        {trailingSlot && (
          <div className="absolute right-2.5 inline-flex items-center text-surface-muted">
            {trailingSlot}
          </div>
        )}
      </div>

      {/* Hiển thị thông báo lỗi ngay sát dưới ô nhập kèm role="alert" cho accessibility */}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-surface-danger-text"
        >
          {error}
        </p>
      ) : (
        /* Hiển thị dòng gợi ý nhẹ khi ô nhập chưa có lỗi */
        helperText && (
          <p id={helperId} className="text-xs text-surface-muted">
            {helperText}
          </p>
        )
      )}
    </div>
  );
}
