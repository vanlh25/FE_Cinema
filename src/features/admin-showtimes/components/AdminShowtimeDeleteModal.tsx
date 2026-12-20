import { AlertTriangle } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { AdminShowtimeRecord } from '../types/adminShowtimes.types';

// Props cho modal xác nhận xóa suất chiếu đơn lẻ (P6.05).
interface AdminShowtimeDeleteModalProps {
  // Suất chiếu đang chờ xác nhận xóa (null khi đóng modal).
  showtime: AdminShowtimeRecord | null;
  // Cờ đang gửi yêu cầu xóa lên server.
  isDeleting: boolean;
  // Cờ đang gửi yêu cầu chuyển trạng thái sang Đã hủy.
  isCancelling: boolean;
  // Lỗi phát sinh từ thao tác xóa hoặc chuyển trạng thái.
  error: unknown;
  // Hàm đóng modal.
  onClose: () => void;
  // Hàm xác nhận xóa suất chiếu.
  onConfirmDelete: (showtimeId: number) => void;
  // Hàm chuyển nhanh trạng thái suất chiếu sang CANCELLED khi gặp 409 SHOWTIME_IN_USE.
  onQuickCancelStatus: (showtimeId: number) => void;
}

/**
 * Hộp thoại xác nhận xóa suất chiếu.
 * Nếu BE báo 409 SHOWTIME_IN_USE (đã có đơn đặt vé hoặc vé), hiển thị hướng dẫn
 * và nút thao tác nhanh chuyển suất chiếu sang trạng thái Đã hủy.
 */
export function AdminShowtimeDeleteModal({
  showtime,
  isDeleting,
  isCancelling,
  error,
  onClose,
  onConfirmDelete,
  onQuickCancelStatus,
}: AdminShowtimeDeleteModalProps) {
  // Nhận diện lỗi 409 SHOWTIME_IN_USE để gợi ý chuyển sang Đã hủy thay vì xóa cứng.
  const isShowtimeInUse =
    error instanceof AppApiError &&
    (error.code === 'SHOWTIME_IN_USE' || error.status === 409);

  // Rút trích thông báo lỗi hiển thị cho quản trị viên.
  const errorMessage =
    error instanceof Error ? error.message : error ? 'Không thể xóa suất chiếu này.' : null;

  // Tên phim và tên phòng hiển thị ngắn gọn trong nội dung xác nhận.
  const movieTitle = showtime?.movie?.title ?? (showtime ? `Phim #${showtime.movieId}` : '');
  const roomName = showtime?.room?.name ?? (showtime ? `Phòng #${showtime.roomId}` : '');

  return (
    <Modal isOpen={showtime !== null} onClose={onClose} size="sm">
      <Modal.Header
        title="Xác nhận xóa suất chiếu"
        description="Thao tác xóa vĩnh viễn chỉ áp dụng cho suất chiếu chưa phát sinh đơn đặt vé hoặc vé."
      />

      <Modal.Body className="space-y-3 text-sm text-app-secondary">
        {showtime && (
          <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3">
            <p className="font-semibold text-app-text">{movieTitle}</p>
            <p className="mt-0.5 text-xs text-app-secondary">
              {roomName} · {formatVietnamDateTime(showtime.publicStartTime)}
            </p>
          </div>
        )}

        {/* Thông báo lỗi trả về từ BE (đặc biệt trường hợp 409 SHOWTIME_IN_USE) */}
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
        <Button
          type="button"
          variant="secondary"
          disabled={isDeleting || isCancelling}
          onClick={onClose}
        >
          Đóng
        </Button>

        {/* Khi suất chiếu đã gắn đơn/vé và chưa ở trạng thái Đã hủy, cho phép chuyển nhanh */}
        {showtime && isShowtimeInUse && showtime.status !== 'CANCELLED' ? (
          <Button
            type="button"
            variant="primary"
            isLoading={isCancelling}
            onClick={() => onQuickCancelStatus(showtime.id)}
          >
            Chuyển sang Đã hủy
          </Button>
        ) : (
          showtime && (
            <Button
              type="button"
              variant="danger"
              isLoading={isDeleting}
              onClick={() => onConfirmDelete(showtime.id)}
            >
              Xóa suất chiếu
            </Button>
          )
        )}
      </Modal.Footer>
    </Modal>
  );
}
