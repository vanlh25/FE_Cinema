import { AlertTriangle } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';

// Khai báo props cho hộp thoại xác nhận hủy đơn đang chờ thanh toán của khách hàng.
interface CancelPendingBookingModalProps {
  isOpen: boolean;
  bookingCode: string;
  isSubmitting: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Hộp thoại xác nhận 2 bước khi khách hàng chủ động hủy đơn đặt vé đang ở trạng thái PENDING.
 * Giải phóng ngay ghế đã giữ, hoàn điểm tích lũy, hoàn lượt voucher và tồn kho bắp nước.
 */
export function CancelPendingBookingModal({
  isOpen,
  bookingCode,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: CancelPendingBookingModalProps) {
  // Chuẩn hóa thông điệp lỗi nếu đơn đã hết hạn hoặc vừa thanh toán trước đó.
  const errorMessage =
    error instanceof AppApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : null;

  // Render hộp thoại xác nhận với cảnh báo rõ ràng các thay đổi khi hủy đơn.
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      shouldCloseOnBackdrop={!isSubmitting}
    >
      <Modal.Header
        title="Hủy đơn chờ thanh toán"
        description="Thao tác này không thể hoàn tác sau khi xác nhận."
      />

      <Modal.Body className="space-y-3">
        <div className="flex items-start gap-3 rounded-lg border border-app-border bg-app-bg p-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-warning-bg text-surface-warning-text"
          >
            <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div className="space-y-1 text-sm text-app-text">
            <p>
              Bạn muốn hủy đơn <strong className="font-mono font-semibold">{bookingCode}</strong>?
            </p>
            <p className="text-xs text-app-secondary">
              Ghế đang giữ sẽ được mở lại ngay cho người khác, đồng thời điểm tích lũy và mã khuyến
              mãi (nếu có) sẽ được hoàn lại tự động.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-surface-danger-text/30 bg-surface-danger-bg px-3.5 py-2.5 text-xs font-medium text-surface-danger-text"
          >
            {errorMessage}
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
          Giữ lại đơn
        </Button>
        <Button
          type="button"
          variant="danger"
          isLoading={isSubmitting}
          onClick={onConfirm}
        >
          Xác nhận hủy đơn
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
