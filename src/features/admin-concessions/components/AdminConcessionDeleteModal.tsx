import { AlertTriangle } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { AdminConcessionProduct } from '../types/adminConcessions.types';

// Props cho hộp thoại xác nhận xóa bắp nước.
interface AdminConcessionDeleteModalProps {
  product: AdminConcessionProduct | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (productId: number) => void;
}

/**
 * Hộp thoại xác nhận xóa sản phẩm bắp nước.
 * Nêu rõ sự khác biệt theo BE: nếu sản phẩm đã có trong đơn hàng, hệ thống tự động
 * chuyển sang Ngừng kinh doanh thay vì xóa vĩnh viễn để giữ lịch sử đơn hàng.
 */
export function AdminConcessionDeleteModal({
  product,
  isDeleting,
  errorMessage,
  onClose,
  onConfirm,
}: AdminConcessionDeleteModalProps) {
  return (
    <Modal isOpen={product !== null} onClose={onClose} size="sm">
      <Modal.Header
        title="Xác nhận xóa sản phẩm"
        description="Nếu sản phẩm chưa phát sinh đơn hàng sẽ bị xóa vĩnh viễn; nếu đã có trong lịch sử đơn hàng sẽ tự động chuyển sang Ngừng kinh doanh."
      />

      <Modal.Body className="space-y-3 text-sm text-app-secondary">
        {product && (
          <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3">
            <p className="font-semibold text-app-text">{product.name}</p>
            <p className="mt-0.5 text-xs text-app-secondary">
              Đang còn trong kho: <strong className="font-mono">{product.stockQuantity}</strong>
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
        {product && (
          <Button
            type="button"
            variant="danger"
            isLoading={isDeleting}
            onClick={() => onConfirm(product.id)}
          >
            Xác nhận xóa
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
