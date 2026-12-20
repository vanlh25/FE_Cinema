import { AlertTriangle } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { AdminPromotionRecord } from '../types/adminPromotions.types';

// Props cho hộp thoại xác nhận xóa mã khuyến mãi.
interface AdminPromotionDeleteModalProps {
  promotion: AdminPromotionRecord | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (promotionId: number) => void;
}

/**
 * Hộp thoại xác nhận xóa mã khuyến mãi.
 * Giải thích rõ theo BE: mã đã gắn với đơn đặt vé sẽ tự chuyển sang Ngừng áp dụng
 * thay vì xóa cứng để bảo toàn lịch sử đơn hàng.
 */
export function AdminPromotionDeleteModal({
  promotion,
  isDeleting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminPromotionDeleteModalProps) {
  return (
    <Modal isOpen={promotion !== null} onClose={onClose} size="sm">
      <Modal.Header
        title="Xác nhận xóa mã khuyến mãi"
        description="Nếu mã chưa từng được sử dụng sẽ bị xóa vĩnh viễn; nếu đã có trong đơn hàng sẽ tự động chuyển sang Ngừng áp dụng."
      />

      <Modal.Body className="space-y-3 text-sm text-app-secondary">
        {promotion && (
          <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3">
            <p className="font-mono font-bold text-app-text">{promotion.code}</p>
            <p className="mt-0.5 text-xs text-app-secondary">
              Đã dùng: <strong className="font-mono">{promotion.usedCount}</strong> lượt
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
          Hủy
        </Button>
        {promotion && (
          <Button
            type="button"
            variant="danger"
            isLoading={isDeleting}
            onClick={() => onConfirm(promotion.id)}
          >
            Xác nhận xóa
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
