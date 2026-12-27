import { AlertTriangle, DoorOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { AdminCinema } from '../types/adminCinemas.types';

// Props cho hộp thoại xác nhận xóa rạp chiếu.
interface AdminCinemaDeleteModalProps {
  cinema: AdminCinema | null;
  isDeleting: boolean;
  deleteError: unknown;
  onClose: () => void;
  onConfirmDelete: (cinemaId: number) => void;
}

/**
 * Hộp thoại xác nhận xóa rạp; khi BE báo 409 CINEMA_HAS_ROOMS sẽ dẫn Admin sang màn quản lý phòng của rạp đó.
 */
export function AdminCinemaDeleteModal({
  cinema,
  isDeleting,
  deleteError,
  onClose,
  onConfirmDelete,
}: AdminCinemaDeleteModalProps) {
  const hasRoomsConflict =
    deleteError instanceof AppApiError &&
    (deleteError.code === 'CINEMA_HAS_ROOMS' || deleteError.status === 409);

  const errorMessage =
    deleteError instanceof AppApiError
      ? deleteError.message
      : deleteError instanceof Error
        ? deleteError.message
        : null;

  return (
    <Modal
      isOpen={cinema !== null}
      onClose={onClose}
      size="sm"
      shouldCloseOnBackdrop={!isDeleting}
    >
      <Modal.Header
        title="Xác nhận xóa rạp chiếu"
        description="Rạp chỉ có thể xóa khi không còn phòng chiếu trực thuộc."
      />

      <Modal.Body className="space-y-3">
        {cinema && (
          <div className="flex items-start gap-3 rounded-lg border border-app-border bg-app-bg p-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-danger-bg text-surface-danger-text"
            >
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <p className="text-sm text-app-text">
              Bạn chắc chắn muốn xóa rạp{' '}
              <strong className="font-semibold">{cinema.name}</strong>?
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

        {hasRoomsConflict && cinema && (
          <p className="text-xs leading-relaxed text-app-secondary">
            Hãy mở danh sách phòng chiếu của rạp này để xử lý hoặc chuyển rạp sang trạng thái bảo trì/ngừng hoạt động.
          </p>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={isDeleting}>
          Đóng
        </Button>

        {hasRoomsConflict && cinema ? (
          <Link
            to={`/admin/cinemas/${cinema.id}/rooms`}
            onClick={onClose}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <DoorOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Mở danh sách phòng</span>
          </Link>
        ) : (
          cinema && (
            <Button
              variant="danger"
              isLoading={isDeleting}
              onClick={() => onConfirmDelete(cinema.id)}
            >
              Xóa rạp
            </Button>
          )
        )}
      </Modal.Footer>
    </Modal>
  );
}
