import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '../../core/utils/formatters';
import { Button } from './Button';

// Props cho khối thông báo lỗi có khả năng thử lại (Error State)
export interface IErrorStateProps {
  // Tiêu đề lỗi ngắn gọn (mặc định thông báo tải dữ liệu thất bại)
  title?: string;
  // Thông điệp chi tiết lỗi từ Backend hoặc hướng dẫn xử lý
  message: string;
  // Hàm thử tải lại dữ liệu khi người dùng bấm nút Thử lại
  onRetry?: () => void;
  // Nhãn tùy chỉnh cho nút thử lại
  retryLabel?: string;
  // Lớp CSS bổ sung cho khung ngoài
  className?: string;
}

/**
 * Component hiển thị trạng thái lỗi rõ ràng kèm nút Thử lại, tránh treo loading hoặc màn hình trắng.
 *
 * @param props Chứa title, message, onRetry và nhãn retryLabel
 * @returns Khung ErrorState chuẩn accessibility với role="alert"
 */
export function ErrorState({
  title = 'Không thể tải dữ liệu',
  message,
  onRetry,
  retryLabel = 'Thử lại',
  className,
}: IErrorStateProps) {
  // Render khối cảnh báo lỗi với viền và nền theo token trạng thái danger
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-surface-danger-text/30 bg-surface-danger-bg px-6 py-9 text-center',
        className,
      )}
    >
      {/* Biểu tượng cảnh báo lỗi chuẩn Lucide */}
      <div
        aria-hidden="true"
        className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-card text-surface-danger-text"
      >
        <AlertCircle className="h-5 w-5" strokeWidth={1.75} />
      </div>

      {/* Tiêu đề mô tả sự cố */}
      <h3 className="text-base font-semibold text-surface-text">{title}</h3>

      {/* Thông điệp lỗi cụ thể và hướng dẫn bước tiếp theo */}
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-surface-secondary">
        {message}
      </p>

      {/* Nút Thử lại chỉ hiển thị khi màn hình có truyền hàm onRetry */}
      {onRetry && (
        <div className="mt-5">
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
