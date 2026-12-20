import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppApiError, type IPaginationMeta } from '../../../core/types/api.types';
import { Badge, type BadgeVariant } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PosterThumbnail } from '../../../shared/components/PosterThumbnail';
import { TableRowsSkeleton } from '../../../shared/components/Skeleton';
import {
  MOVIE_STATUS_LABELS,
  type MovieListItem,
  type MovieStatus,
} from '../../movies/types/movies.types';

// Props hiển thị bảng quản lý phim, phân trang và các nút thao tác Admin.
interface AdminMovieTableProps {
  movies: MovieListItem[] | undefined;
  pagination: IPaginationMeta | undefined;
  hasFilters: boolean;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  onClearFilters: () => void;
  onCreateClick: () => void;
  onEditClick: (movieId: number) => void;
  onDeleteClick: (movie: MovieListItem) => void;
  onPageChange: (page: number) => void;
}

// Ánh xạ màu Badge theo 3 trạng thái phát hành của phim.
const STATUS_BADGE_VARIANTS: Record<MovieStatus, BadgeVariant> = {
  NOW_SHOWING: 'success',
  COMING_SOON: 'info',
  STOPPED: 'neutral',
};

/**
 * Bảng danh sách phim trong Admin kèm poster thu nhỏ, trạng thái, phân trang và hành động sửa/xóa.
 */
export function AdminMovieTable({
  movies,
  pagination,
  hasFilters,
  isPending,
  isError,
  error,
  onRetry,
  onClearFilters,
  onCreateClick,
  onEditClick,
  onDeleteClick,
  onPageChange,
}: AdminMovieTableProps) {
  if (isPending) {
    return <TableRowsSkeleton rows={6} columns={5} />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách phim"
        message={
          error instanceof AppApiError
            ? error.message
            : 'Vui lòng kiểm tra kết nối máy chủ và thử lại.'
        }
        onRetry={onRetry}
      />
    );
  }

  if (!movies || movies.length === 0) {
    return (
      <EmptyState
        title={hasFilters ? 'Không có phim khớp bộ lọc' : 'Chưa có phim nào trong hệ thống'}
        description={
          hasFilters
            ? 'Thử thay đổi từ khóa hoặc xóa bộ lọc để xem toàn bộ phim.'
            : 'Hãy thêm bộ phim đầu tiên kèm poster để bắt đầu lên lịch chiếu.'
        }
        action={
          hasFilters ? (
            <Button variant="outline" onClick={onClearFilters}>
              Xóa bộ lọc
            </Button>
          ) : (
            <Button variant="primary" onClick={onCreateClick}>
              Thêm phim mới
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="min-w-0 rounded-xl border border-app-border bg-app-surface shadow-app-card">
      <div className="min-w-0 overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
            <tr>
              <th className="px-4 py-3">Phim</th>
              <th className="px-4 py-3">Thể loại</th>
              <th className="px-4 py-3 text-right">Thời lượng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {movies.map((movie) => {
              const posterSrc = movie.posterUrl?.trim() || movie.imageUrl?.trim() || null;
              return (
                <tr key={movie.id} className="hover:bg-app-bg">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {/* Dùng PosterThumbnail để chống gãy ảnh khi URL poster ngoài bị lỗi */}
                      <PosterThumbnail
                        src={posterSrc}
                        title={`Poster ${movie.name}`}
                        size="md"
                      />

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-app-text">
                          {movie.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-app-muted">
                          <span className="font-mono tabular-nums">#{movie.id}</span>
                          {movie.ageLimit !== null && movie.ageLimit > 0 && (
                            <Badge variant="brand" size="sm">
                              T{movie.ageLimit}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="max-w-[200px] truncate px-4 py-3 text-app-secondary">
                    {movie.genre}
                  </td>

                  <td className="px-4 py-3 text-right font-mono tabular-nums text-app-text">
                    {movie.durationMinutes} phút
                  </td>

                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE_VARIANTS[movie.status]} size="sm">
                      {MOVIE_STATUS_LABELS[movie.status]}
                    </Badge>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/movies/${movie.id}`}
                        aria-label={`Xem trang công khai phim ${movie.name}`}
                        title="Xem trang công khai"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-app-border text-app-secondary transition-colors duration-150 hover:bg-app-subtle hover:text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Link>

                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Sửa phim ${movie.name}`}
                        onClick={() => onEditClick(movie.id)}
                        leftIcon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                      >
                        Sửa
                      </Button>

                      <Button
                        variant="danger"
                        size="sm"
                        aria-label={`Xóa phim ${movie.name}`}
                        onClick={() => onDeleteClick(movie)}
                        leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                      >
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3">
          <p className="text-xs tabular-nums text-app-secondary">
            Tổng {pagination.totalItems} phim · Trang {pagination.page} /{' '}
            {Math.max(pagination.totalPages, 1)}
          </p>

          {pagination.totalPages > 1 && (
            <nav aria-label="Phân trang quản lý phim" className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
                leftIcon={<ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
                rightIcon={<ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Sau
              </Button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
