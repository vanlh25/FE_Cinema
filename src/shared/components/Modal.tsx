import { X } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../core/utils/formatters';

// Kích thước chiều rộng tối đa của hộp thoại Modal
export type ModalSize = 'sm' | 'md' | 'lg';

// Context nội bộ chia sẻ hàm đóng và ID tiêu đề giữa Modal cha và các thành phần con (Compound Pattern)
interface IModalContextValue {
  // Hàm đóng hộp thoại
  onClose: () => void;
  // ID gắn vào thẻ tiêu đề để kết nối thuộc tính aria-labelledby của dialog
  titleId: string;
}

// Tạo context nội bộ cho Compound Component Modal
const ModalContext = createContext<IModalContextValue | undefined>(undefined);

// Props của thành phần gốc Modal
export interface IModalProps {
  // Trạng thái mở hay đóng hộp thoại
  isOpen: boolean;
  // Hàm gọi lại khi người dùng bấm nút đóng, bấm nền mờ hoặc nhấn phím Escape
  onClose: () => void;
  // Chiều rộng tối đa của hộp thoại
  size?: ModalSize;
  // Chế độ nền Sáng mặc định (light) hoặc Rạp tối Midnight Slate (theater) áp dụng lên lớp Portal độc lập
  surface?: 'light' | 'theater';
  // Cho phép đóng hộp thoại khi bấm vào vùng nền mờ bên ngoài
  shouldCloseOnBackdrop?: boolean;
  // Nội dung bên trong thường gồm Modal.Header, Modal.Body và Modal.Footer
  children: ReactNode;
}

// Bảng ánh xạ kích thước hộp thoại
const MODAL_SIZE_STYLES: Record<ModalSize, string> = {
  // Hộp thoại xác nhận ngắn gọn
  sm: 'max-w-md',
  // Hộp thoại biểu mẫu tiêu chuẩn
  md: 'max-w-lg',
  // Hộp thoại xem chi tiết hoặc biểu mẫu nhiều cột
  lg: 'max-w-2xl',
};

/**
 * Component Modal xây dựng theo mô hình Compound Component (Modal.Header, Modal.Body, Modal.Footer).
 * Hiển thị qua React Portal để không bị cắt bởi overflow-hidden, hỗ trợ đóng bằng Escape,
 * khóa cuộn nền, overscroll-behavior: contain và tự trả focus về nút mở khi đóng.
 *
 * @param props Chứa isOpen, onClose, size, surface và các phần tử con
 * @returns Portal hộp thoại đạt chuẩn accessibility hoặc null khi đang đóng
 */
function ModalRoot({
  isOpen,
  onClose,
  size = 'md',
  surface = 'light',
  shouldCloseOnBackdrop = true,
  children,
}: IModalProps) {
  // Sinh ID duy nhất cho tiêu đề hộp thoại nhằm liên kết aria-labelledby
  const titleId = useId();
  // Tham chiếu tới khung dialog để chuyển focus vào trong khi mở
  const dialogRef = useRef<HTMLDivElement>(null);
  // Lưu phần tử đang giữ focus ngay trước lúc mở Modal để trả lại focus lúc đóng
  const openerRef = useRef<HTMLElement | null>(null);
  // Giữ tham chiếu hàm onClose mới nhất tránh đăng ký lại sự kiện keydown liên tục
  const onCloseRef = useRef(onClose);

  // Cập nhật tham chiếu onClose mới nhất
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Quản lý phím Escape, khóa cuộn body và vòng đời focus mỗi khi Modal mở/đóng
  useEffect(() => {
    // Không thiết lập listener nếu hộp thoại đang đóng
    if (!isOpen) {
      return;
    }

    // Lưu lại phần tử vừa kích hoạt mở Modal (nếu là HTMLElement)
    openerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Lưu trạng thái overflow hiện tại của body trước khi khóa cuộn nền
    const previousOverflow = document.body.style.overflow;
    // Khóa cuộn nền trang phía sau hộp thoại
    document.body.style.overflow = 'hidden';

    // Chuyển focus vào hộp thoại ngay sau khi DOM Portal gắn xong
    dialogRef.current?.focus();

    // Lắng nghe phím Escape trên toàn cửa sổ để đóng hộp thoại nhanh bằng bàn phím
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    // Đăng ký sự kiện bàn phím
    window.addEventListener('keydown', handleKeyDown);

    // Cleanup khi đóng Modal: gỡ sự kiện, mở lại cuộn nền và trả focus về nút đã mở Modal
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus();
    };
  }, [isOpen]);

  // Không render DOM khi hộp thoại đang đóng
  if (!isOpen) {
    return null;
  }

  // Render Modal ra ngoài document.body bằng Portal để tránh bị kẹt z-index hay overflow-hidden
  return createPortal(
    <ModalContext value={{ onClose, titleId }}>
      {/* Lớp phủ toàn màn hình áp dụng đúng data-surface để token màu ăn khớp Dark/Light */}
      <div
        data-surface={surface}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      >
        {/* Lớp nền mờ tối nhẹ phía sau, bấm vào sẽ đóng Modal nếu được cho phép */}
        <div
          aria-hidden="true"
          onClick={() => {
            if (shouldCloseOnBackdrop) {
              onClose();
            }
          }}
          className="fixed inset-0 bg-theater-bg/60 backdrop-blur-[2px] transition-opacity duration-150"
        />

        {/* Khung hộp thoại chính có giới hạn chiều cao và overscroll-behavior: contain */}
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cn(
            // Định vị nổi trên lớp nền mờ, bo góc 12px và viền theo surface hiện hành
            'relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-xl border border-surface-border bg-surface-elevated text-surface-text shadow-app-elevated',
            // Ngăn cuộn tràn sang trang chính và giữ focus-visible sạch sẽ
            'overscroll-contain focus:outline-none',
            // Kích thước chiều rộng tối đa theo prop size
            MODAL_SIZE_STYLES[size],
          )}
        >
          {children}
        </div>
      </div>
    </ModalContext>,
    document.body,
  );
}

// Props của phần đầu hộp thoại Modal.Header
interface IModalHeaderProps {
  // Tiêu đề chính của hộp thoại
  title: string;
  // Mô tả ngắn tùy chọn ngay dưới tiêu đề
  description?: string;
}

/**
 * Phần đầu hộp thoại gồm tiêu đề, mô tả tùy chọn và nút đóng X chuẩn aria-label.
 */
function ModalHeader({ title, description }: IModalHeaderProps) {
  // Lấy hàm đóng và titleId từ ModalContext
  const context = use(ModalContext);
  // Ném lỗi rõ ràng nếu dùng tách rời ngoài Modal
  if (!context) {
    throw new Error('Modal.Header phải nằm bên trong Modal.');
  }

  // Render thanh đầu hộp thoại với đường ngăn đáy tinh tế
  return (
    <div className="flex items-start justify-between gap-4 border-b border-surface-border px-6 py-4">
      {/* Khối tiêu đề và mô tả phụ */}
      <div className="min-w-0">
        <h2
          id={context.titleId}
          className="text-lg font-semibold leading-snug text-surface-text"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-surface-secondary">{description}</p>
        )}
      </div>

      {/* Nút đóng hộp thoại dạng icon-only bắt buộc có aria-label */}
      <button
        type="button"
        onClick={context.onClose}
        aria-label="Đóng hộp thoại"
        className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-surface-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-surface-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}

// Props của phần thân nội dung Modal.Body
interface IModalBodyProps {
  // Nội dung chính của hộp thoại (tự cuộn dọc khi nội dung dài)
  children: ReactNode;
  // Lớp CSS bổ sung tùy chọn
  className?: string;
}

/**
 * Phần thân nội dung hộp thoại hỗ trợ cuộn dọc độc lập.
 */
function ModalBody({ children, className }: IModalBodyProps) {
  // Render vùng nội dung có padding chuẩn và thanh cuộn độc lập
  return (
    <div
      className={cn(
        'flex-1 overflow-y-auto overscroll-contain px-6 py-5 text-sm text-surface-secondary',
        className,
      )}
    >
      {children}
    </div>
  );
}

// Props của phần chân chứa nút hành động Modal.Footer
interface IModalFooterProps {
  // Các nút hành động (ví dụ: Hủy và Xác nhận)
  children: ReactNode;
  // Lớp CSS bổ sung tùy chọn
  className?: string;
}

/**
 * Phần chân hộp thoại căn phải gọn gàng các nút xác nhận / hủy bỏ.
 */
function ModalFooter({ children, className }: IModalFooterProps) {
  // Render thanh chân hộp thoại có viền trên tách bạch
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-2.5 border-t border-surface-border px-6 py-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

// Gắn các sub-component tạo thành Compound Component Modal hoàn chỉnh
export const Modal = Object.assign(ModalRoot, {
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
});
