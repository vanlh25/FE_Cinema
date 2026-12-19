import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Input, type IInputProps } from './Input';

// Dùng hợp đồng của Input nhưng để component này sở hữu kiểu và nút hiện/ẩn.
type PasswordInputProps = Omit<IInputProps, 'type' | 'trailingSlot'> & {
  // Nhãn giúp phân biệt các nút hiện mật khẩu trong cùng một biểu mẫu.
  label: string;
};

/** Cho phép đọc lại mật khẩu mà không thay đổi giá trị đang nhập hoặc gửi form. */
export function PasswordInput({ label, ...inputProps }: PasswordInputProps) {
  // Mỗi ô có trạng thái hiển thị độc lập và mặc định luôn che mật khẩu.
  const [isVisible, setIsVisible] = useState(false);
  // Chọn biểu tượng theo hành động mà nút sắp thực hiện.
  const VisibilityIcon = isVisible ? EyeOff : Eye;

  // Giữ nguyên kết nối ref, autocomplete và lỗi trường nhập của Input dùng chung.
  return (
    <Input
      {...inputProps}
      label={label}
      type={isVisible ? 'text' : 'password'}
      trailingSlot={
        // Nút không có tác dụng gửi form và tên truy cập ghi rõ trường sẽ tác động.
        <button
          type="button"
          disabled={inputProps.disabled}
          aria-label={`${isVisible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`}
          onClick={() => setIsVisible((value) => !value)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
        >
          <VisibilityIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      }
    />
  );
}
