import { Wrench } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { AdminRoom, AdminSeat } from '../types/adminCinemas.types';

// Thông tin ghế đang được chọn để chuyển trạng thái hoạt động / bảo trì.
export interface PendingSeatToggle {
  room: AdminRoom;
  seat: AdminSeat;
}

// Khai báo props cho hộp thoại xác nhận bảo trì hoặc mở lại từng ghế lẻ.
interface AdminSeatStatusModalProps {
  target: PendingSeatToggle | null;
  isBusy: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (roomId: number, seatId: number, nextStatus: AdminSeat['status']) => void;
}

/**
 * Hộp thoại xác nhận chuyển trạng thái Hoạt động ↔ Bảo trì cho một ghế đơn lẻ.
 */
export function AdminSeatStatusModal({
  target,
  isBusy,
  error,
  onClose,
  onConfirm,
}: AdminSeatStatusModalProps) {
  // Xác định trạng thái kế tiếp và nhãn hiển thị của ghế đang thao tác.
  const seatLabel = target
    ? target.seat.label || `${target.seat.row}${target.seat.number}`
    : '';
  const isPuttingMaintenance = target?.seat.status !== 'MAINTENANCE';
  const nextStatus: AdminSeat['status'] = isPuttingMaintenance ? 'MAINTENANCE' : 'EMPTY';
  // Chuẩn hóa thông điệp lỗi trả về từ máy chủ (như 409 SEAT_IN_USE).
  const errorMessage =
    error instanceof AppApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : null;

  // Render hộp thoại xác nhận ngắn gọn kèm cảnh báo nghiệp vụ thực tế.
  return (
    <Modal
      isOpen={target !== null}
      onClose={onClose}
      size="sm"
      shouldCloseOnBackdrop={!isBusy}
    >
      <Modal.Header
        title={isPuttingMaintenance ? `Bảo trì ghế ${seatLabel}` : `Mở lại ghế ${seatLabel}`}
        description={
          isPuttingMaintenance
            ? 'Ghế đang bảo trì sẽ bị khóa chọn trên sơ đồ đặt vé online và quầy bán vé.'
            : 'Ghế sẽ mở lại bình thường cho các suất chiếu sắp tới.'
        }
      />

      <Modal.Body className="space-y-3">
        {target && (
          <div className="flex items-start gap-3 rounded-lg border border-app-border bg-app-bg p-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-warning-bg text-surface-warning-text"
            >
              <Wrench className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <p className="text-sm text-app-text">
              {isPuttingMaintenance ? (
                <>
                  Chuyển ghế <strong className="font-mono font-semibold">{seatLabel}</strong> trong{' '}
                  <strong className="font-semibold">{target.room.name}</strong> sang trạng thái bảo
                  trì? Hệ thống sẽ từ chối nếu ghế đang có vé đã bán hoặc đang được giữ ở suất sắp
                  tới.
                </>
              ) : (
                <>
                  Mở lại ghế <strong className="font-mono font-semibold">{seatLabel}</strong> trong{' '}
                  <strong className="font-semibold">{target.room.name}</strong> để khách có thể đặt
                  vé bình thường?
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
        <Button type="button" variant="ghost" onClick={onClose} disabled={isBusy}>
          Đóng
        </Button>
        {target && (
          <Button
            type="button"
            variant={isPuttingMaintenance ? 'danger' : 'primary'}
            isLoading={isBusy}
            onClick={() => onConfirm(target.room.id, target.seat.id, nextStatus)}
          >
            {isPuttingMaintenance ? 'Chuyển sang bảo trì' : 'Mở lại ghế'}
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
