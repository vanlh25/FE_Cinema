import {
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppApiError, type IPaginationMeta } from '../../../core/types/api.types';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { TableRowsSkeleton } from '../../../shared/components/Skeleton';
import {
  CINEMA_STATUS_LABELS,
  FACILITY_STATUS_BADGE,
  type AdminCinema,
} from '../types/adminCinemas.types';

// Props cho bảng danh sách rạp chiếu Admin.
interface AdminCinemaTableProps {
  cinemas: AdminCinema[] | undefined;
  pagination: IPaginationMeta | undefined;
  hasFilters: boolean;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  onClearFilters: () => void;
  onCreateClick: () => void;
  onEditClick: (cinema: AdminCinema) => void;
  onDeleteClick: (cinema: AdminCinema) => void;
  onPageChange: (page: number) => void;
}

/**
 * Bảng quản lý danh sách cụm rạp kèm liên kết trực tiếp sang màn phòng chiếu của từng rạp.
 */
export function AdminCinemaTable({
  cinemas,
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
}: AdminCinemaTableProps) {
  if (isPending) {
    return <TableRowsSkeleton rows={5} columns={5} />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách rạp chiếu"
        message={
          error instanceof AppApiError
            ? error.message
            : 'Vui lòng kiểm tra kết nối máy chủ và thử lại.'
        }
        onRetry={onRetry}
      />
    );
  }

  if (!cinemas || cinemas.length === 0) {
    return (
      <EmptyState
        title={hasFilters ? 'Không tìm thấy rạp phù hợp' : 'Chưa có rạp chiếu nào'}
        description={
          hasFilters
            ? 'Thử điều chỉnh từ khóa hoặc xóa bộ lọc để xem toàn bộ cụm rạp.'
            : 'Hãy tạo rạp chiếu đầu tiên để bắt đầu cấu hình phòng chiếu và sơ đồ ghế.'
        }
        action={
          hasFilters ? (
            <Button variant="outline" onClick={onClearFilters}>
              Xóa bộ lọc
            </Button>
          ) : (
            <Button variant="primary" onClick={onCreateClick}>
              Thêm rạp mới
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="min-w-0 rounded-xl border border-app-border bg-app-surface shadow-app-card">
      <div className="min-w-0 overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
            <tr>
              <th className="px-4 py-3">Tên rạp</th>
              <th className="px-4 py-3">Địa chỉ</th>
              <th className="px-4 py-3">Liên hệ</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {cinemas.map((cinema) => (
              <tr key={cinema.id} className="hover:bg-app-bg">
                <td className="px-4 py-3">
                  <p className="font-semibold text-app-text">{cinema.name}</p>
                  <span className="font-mono text-xs tabular-nums text-app-muted">
                    #{cinema.id}
                  </span>
                </td>

                <td className="max-w-[260px] px-4 py-3 text-app-secondary">
                  <div className="flex items-start gap-1.5">
                    <MapPin
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-app-muted"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="break-words">{cinema.address}</span>
                  </div>
                </td>

                <td className="px-4 py-3 text-xs text-app-secondary">
                  <p className="font-mono tabular-nums text-app-text">
                    {cinema.phone || '—'}
                  </p>
                  <p className="mt-0.5 truncate text-app-muted">
                    {cinema.email || '—'}
                  </p>
                </td>

                <td className="px-4 py-3">
                  <Badge variant={FACILITY_STATUS_BADGE[cinema.status]} size="sm">
                    {CINEMA_STATUS_LABELS[cinema.status]}
                  </Badge>
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      to={`/admin/cinemas/${cinema.id}/rooms`}
                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-app-border-strong bg-app-surface px-3 text-xs font-medium text-app-text transition-colors duration-150 hover:bg-app-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      <DoorOpen className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>Phòng chiếu</span>
                    </Link>

                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Sửa rạp ${cinema.name}`}
                      onClick={() => onEditClick(cinema)}
                      leftIcon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    >
                      Sửa
                    </Button>

                    <Button
                      variant="danger"
                      size="sm"
                      aria-label={`Xóa rạp ${cinema.name}`}
                      onClick={() => onDeleteClick(cinema)}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    >
                      Xóa
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3">
          <p className="text-xs tabular-nums text-app-secondary">
            Tổng {pagination.totalItems} rạp · Trang {pagination.page} /{' '}
            {Math.max(pagination.totalPages, 1)}
          </p>

          {pagination.totalPages > 1 && (
            <nav aria-label="Phân trang rạp chiếu" className="flex items-center gap-2">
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
