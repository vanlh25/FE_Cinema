import { AlertTriangle } from 'lucide-react';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import { ROOM_TYPE_LABELS } from '../../admin-cinemas/types/adminCinemas.types';
import { DAY_TYPE_META, type AdminTicketPrice } from '../types/ticketPrices.types';

// Props cho hộp thoại xác nhận xóa cấu hình giá vé.
interface TicketPriceDeleteModalProps {
  priceItem: AdminTicketPrice | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (priceId: number) => void;
}

/**
 * Hộp thoại xác nhận xóa mức giá vé.
 * Hiển thị rõ cảnh báo từ BE khi mức giá đã dùng xuất vé (409 TICKET_PRICE_IN_USE).
 */
export function TicketPriceDeleteModal({
  priceItem,
  isDeleting,
  errorMessage,
  onClose,
  onConfirm,
}: TicketPriceDeleteModalProps) {
  return (
    <Modal isOpen={priceItem !== null} onClose={onClose} size="sm">
      <Modal.Header
        title="Xác nhận xóa cấu hình giá vé"
        description="Nếu mức giá đã được dùng để xuất vé, hệ thống sẽ từ chối xóa để giữ nguyên lịch sử giao dịch."
      />

      <Modal.Body className="space-y-3 text-sm text-app-secondary">
        {priceItem && (
          <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3">
            <p className="font-semibold text-app-text">
              {ROOM_TYPE_LABELS[priceItem.roomType]} · {DAY_TYPE_META[priceItem.dayType].label}
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-brand font-tabular">
              {formatCurrencyVnd(priceItem.price)}
            </p>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button type="button" variant="secondary" disabled={isDeleting} onClick={onClose}>
          Đóng
        </Button>
        {priceItem && (
          <Button
            type="button"
            variant="danger"
            isLoading={isDeleting}
            onClick={() => onConfirm(priceItem.id)}
          >
            Xóa mức giá
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
