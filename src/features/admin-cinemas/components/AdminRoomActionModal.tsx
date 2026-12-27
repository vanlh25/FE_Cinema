import { AlertTriangle } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { PendingRoomAction } from '../hooks/useAdminRooms';

// Props cho hộp thoại xác nhận xóa phòng hoặc sinh lại toàn bộ sơ đồ ghế.
interface AdminRoomActionModalProps {
  action: PendingRoomAction | null;
  isBusy: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (action: PendingRoomAction) => void;
}

/**
 * Hộp thoại xác nhận thao tác phá hủy trên phòng chiếu (xóa phòng hoặc sinh lại sơ đồ ghế).
 */
export function AdminRoomActionModal({
  action,
  isBusy,
  error,
  onClose,
  onConfirm,
}: AdminRoomActionModalProps) {
  const isDelete = action?.mode === 'delete';
  const errorMessage =
    error instanceof AppApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : null;

  return (
    <Modal
      isOpen={action !== null}
      onClose={onClose}
      size="sm"
      shouldCloseOnBackdrop={!isBusy}
    >
      <Modal.Header
        title={isDelete ? 'Xác nhận xóa phòng chiếu' : 'Xác nhận sinh lại sơ đồ ghế'}
        description={
          isDelete
            ? 'Phòng và toàn bộ ghế trực thuộc sẽ bị xóa vĩnh viễn nếu chưa có suất chiếu.'
            : 'Toàn bộ ghế hiện tại sẽ bị xóa và khởi tạo lại mới theo cấu hình loại phòng.'
        }
      />

      <Modal.Body className="space-y-3">
        {action && (
          <div className="flex items-start gap-3 rounded-lg border border-app-border bg-app-bg p-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-warning-bg text-surface-warning-text"
            >
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <p className="text-sm text-app-text">
              {isDelete ? (
                <>
                  Bạn chắc chắn muốn xóa phòng{' '}
                  <strong className="font-semibold">{action.room.name}</strong>?
                </>
              ) : (
                <>
                  Bạn chắc chắn muốn sinh lại sơ đồ ghế cho phòng{' '}
                  <strong className="font-semibold">{action.room.name}</strong> ({action.room.rows}×{action.room.columns})?
                </>
              )}
            </p>
          </div>
        )}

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
        <Button variant="ghost" onClick={onClose} disabled={isBusy}>
          Đóng
        </Button>
        {action && (
          <Button
            variant={isDelete ? 'danger' : 'primary'}
            isLoading={isBusy}
            onClick={() => onConfirm(action)}
          >
            {isDelete ? 'Xóa phòng' : 'Xác nhận sinh lại ghế'}
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
