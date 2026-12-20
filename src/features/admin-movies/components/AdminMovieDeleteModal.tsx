import { AlertTriangle } from 'lucide-react';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import type { MovieListItem } from '../../movies/types/movies.types';

// Props cho hộp thoại xác nhận xóa vĩnh viễn hoặc chuyển sang Đã ngừng chiếu.
interface AdminMovieDeleteModalProps {
  movie: MovieListItem | null;
  isDeleting: boolean;
  deleteError: unknown;
  isHiding: boolean;
  hideError: unknown;
  onClose: () => void;
  onConfirmDelete: (movieId: number) => void;
  onConfirmHide: (movieId: number) => void;
}

/**
 * Hộp thoại xác nhận xóa phim; tự gợi ý nút "Chuyển sang Đã ngừng chiếu"
 * khi Backend từ chối xóa cứng (409 MOVIE_IN_USE) vì phim đang gắn suất chiếu hoặc khuyến mãi.
 */
export function AdminMovieDeleteModal({
  movie,
  isDeleting,
  deleteError,
  isHiding,
  hideError,
  onClose,
  onConfirmDelete,
  onConfirmHide,
}: AdminMovieDeleteModalProps) {
  const isBusy = isDeleting || isHiding;
  const isMovieInUseError =
    deleteError instanceof AppApiError &&
    (deleteError.code === 'MOVIE_IN_USE' || deleteError.status === 409);

  const errorMessage =
    hideError instanceof AppApiError
      ? hideError.message
      : deleteError instanceof AppApiError
        ? deleteError.message
        : deleteError instanceof Error
          ? deleteError.message
          : null;

  return (
    <Modal
      isOpen={movie !== null}
      onClose={onClose}
      size="sm"
      shouldCloseOnBackdrop={!isBusy}
    >
      <Modal.Header
        title="Xác nhận xóa phim"
        description="Thao tác xóa vĩnh viễn không thể hoàn tác nếu phim chưa có suất chiếu."
      />

      <Modal.Body className="space-y-3">
        {movie && (
          <div className="flex items-start gap-3 rounded-lg border border-app-border bg-app-bg p-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-danger-bg text-surface-danger-text"
            >
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <p className="text-sm text-app-text">
              Bạn chắc chắn muốn xóa phim{' '}
              <strong className="font-semibold">{movie.name}</strong>?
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

        {isMovieInUseError && movie && movie.status !== 'STOPPED' && (
          <p className="text-xs leading-relaxed text-app-secondary">
            Bạn có thể chuyển phim này sang trạng thái{' '}
            <strong className="text-app-text">Đã ngừng chiếu</strong> để ẩn khỏi lịch sắp tới mà vẫn giữ lịch sử suất chiếu cũ.
          </p>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={isBusy}>
          Đóng
        </Button>

        {isMovieInUseError && movie && movie.status !== 'STOPPED' ? (
          <Button
            variant="primary"
            isLoading={isHiding}
            onClick={() => onConfirmHide(movie.id)}
          >
            Chuyển sang Đã ngừng chiếu
          </Button>
        ) : (
          movie && (
            <Button
              variant="danger"
              isLoading={isDeleting}
              onClick={() => onConfirmDelete(movie.id)}
            >
              Xóa phim
            </Button>
          )
        )}
      </Modal.Footer>
    </Modal>
  );
}
