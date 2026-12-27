import { CalendarClock, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import type { IPaginationMeta } from '../../../core/types/api.types';
import { formatVietnamTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { extractVietnamDate } from '../services/adminShowtimesService';
import {
  MOVIE_FORMAT_META,
  SHOWTIME_STATUS_META,
  type AdminShowtimeRecord,
} from '../types/adminShowtimes.types';
import { LANGUAGE_LABELS } from '../../showtimes/types/showtimes.types';

// Props cho bảng danh sách suất chiếu quản trị.
interface AdminShowtimeTableProps {
  // Danh sách suất chiếu của trang hiện tại.
  showtimes: AdminShowtimeRecord[];
  // Thông tin phân trang từ server.
  pagination?: IPaginationMeta;
  // Cờ đang tải lần đầu hoặc đang điều chỉnh số trang URL.
  isLoading: boolean;
  // Cờ lỗi truy vấn danh sách.
  isError: boolean;
  // Thông điệp lỗi khi truy vấn thất bại.
  errorMessage?: string;
  // Cờ có bộ lọc đang bật để hiển thị thông điệp rỗng phù hợp.
  hasActiveFilters: boolean;
  // Hàm thử tải lại danh sách khi gặp lỗi.
  onRetry: () => void;
  // Hàm đổi trang phân trang.
  onPageChange: (page: number) => void;
  // Hàm mở hộp thoại chỉnh sửa 1 suất chiếu.
  onEdit: (showtime: AdminShowtimeRecord) => void;
  // Hàm mở hộp thoại xác nhận xóa 1 suất chiếu.
  onDelete: (showtime: AdminShowtimeRecord) => void;
  // Hàm mở hộp thoại thêm suất chiếu mới từ trạng thái rỗng.
  onCreate: () => void;
  // Hàm xóa bộ lọc từ trạng thái rỗng.
  onClearFilters: () => void;
}

/** Định dạng ngày YYYY-MM-DD sang chuỗi dd/MM/yyyy dễ đọc cho người dùng Việt Nam. */
function formatDisplayVietnamDate(isoString: string): string {
  const [year, month, day] = extractVietnamDate(isoString).split('-');
  if (!year || !month || !day) return '—';
  return `${day}/${month}/${year}`;
}

/**
 * Bảng quản lý danh sách suất chiếu: hiển thị phim, định dạng, rạp/phòng,
 * khung giờ mở cửa đến trả phòng theo giờ Việt Nam, trạng thái và thao tác sửa/xóa.
 */
export function AdminShowtimeTable({
  showtimes,
  pagination,
  isLoading,
  isError,
  errorMessage,
  hasActiveFilters,
  onRetry,
  onPageChange,
  onEdit,
  onDelete,
  onCreate,
  onClearFilters,
}: AdminShowtimeTableProps) {
  // Trạng thái đang tải lần đầu bằng skeleton giữ ổn định bố cục bảng.
  if (isLoading) {
    return (
      <div className="rounded-xl border border-app-border bg-app-surface p-4">
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  // Trạng thái lỗi API kèm nút thử lại.
  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách suất chiếu"
        message={errorMessage ?? 'Đã xảy ra lỗi khi đọc dữ liệu suất chiếu từ hệ thống.'}
        onRetry={onRetry}
      />
    );
  }

  // Trạng thái danh sách rỗng phân biệt rõ khi có bộ lọc và khi chưa có dữ liệu.
  if (showtimes.length === 0) {
    return (
      <EmptyState
        icon={<CalendarClock className="h-7 w-7" strokeWidth={1.75} />}
        title={
          hasActiveFilters
            ? 'Không tìm thấy suất chiếu phù hợp'
            : 'Chưa có suất chiếu nào được lên lịch'
        }
        description={
          hasActiveFilters
            ? 'Thử thay đổi rạp, phim, trạng thái hoặc chọn ngày chiếu khác.'
            : 'Tạo suất chiếu đơn lẻ hoặc lên lịch hàng loạt theo khung giờ để mở bán vé.'
        }
        action={
          hasActiveFilters ? (
            <Button type="button" variant="secondary" onClick={onClearFilters}>
              Xóa bộ lọc
            </Button>
          ) : (
            <Button type="button" onClick={onCreate}>
              Thêm suất chiếu
            </Button>
          )
        }
      />
    );
  }

  // Tính phạm vi bản ghi đang hiển thị ở chân bảng.
  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalItems = pagination?.totalItems ?? showtimes.length;

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-app-border bg-app-surface">
      {/* Vùng cuộn ngang an toàn cho bảng trên màn hình hẹp */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-app-border bg-app-subtle text-xs font-semibold text-app-secondary">
              <th className="px-4 py-3">Phim &amp; Định dạng</th>
              <th className="px-4 py-3">Rạp / Phòng chiếu</th>
              <th className="px-4 py-3">Ngày &amp; Khung giờ (VN)</th>
              <th className="px-4 py-3">Thời gian đệm</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-app-border">
            {showtimes.map((item) => {
              // Lấy nhãn và màu badge thân thiện từ cấu hình chuẩn.
              const statusMeta = SHOWTIME_STATUS_META[item.status];
              const formatMeta = MOVIE_FORMAT_META[item.format];
              const movieTitle = item.movie?.title ?? `Phim #${item.movieId}`;
              const cinemaName = item.room?.cinema?.name ?? 'Chưa rõ rạp';
              const roomName = item.room?.name ?? `Phòng #${item.roomId}`;

              return (
                <tr
                  key={item.id}
                  className="transition-colors duration-150 hover:bg-app-subtle/50"
                >
                  {/* Cột Phim & Định dạng chiếu */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold text-app-text">{movieTitle}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={formatMeta.variant}>{formatMeta.label}</Badge>
                        <Badge>{LANGUAGE_LABELS[item.languageVersion]}</Badge>
                        {item.isEarlyScreening && <Badge variant="info">Chiếu sớm</Badge>}
                        {item.movie?.durationMinutes ? (
                          <span className="font-mono text-xs text-app-muted font-tabular">
                            {item.movie.durationMinutes} phút
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </td>

                  {/* Cột Rạp & Phòng chiếu */}
                  <td className="px-4 py-3">
                    <p className="font-medium text-app-text">{cinemaName}</p>
                    <p className="text-xs text-app-secondary">{roomName}</p>
                  </td>

                  {/* Cột Ngày & Khung giờ theo múi giờ Việt Nam */}
                  <td className="px-4 py-3">
                    <p className="font-mono text-sm font-semibold text-app-text font-tabular">
                      {formatVietnamTime(item.publicStartTime)} –{' '}
                      {formatVietnamTime(item.movieEndTime)}
                    </p>
                    <p className="font-mono text-xs text-app-muted font-tabular">
                      {formatDisplayVietnamDate(item.publicStartTime)} · Trả phòng{' '}
                      {formatVietnamTime(item.roomReleaseTime)}
                    </p>
                  </td>

                  {/* Cột Thời gian đầu giờ và dọn phòng */}
                  <td className="px-4 py-3 font-mono text-xs text-app-secondary font-tabular">
                    <p>Đầu giờ: {item.preShowMinutes} phút</p>
                    <p>Dọn phòng: {item.postMovieBufferMinutes} phút</p>
                  </td>

                  {/* Cột Trạng thái suất chiếu */}
                  <td className="px-4 py-3">
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  </td>

                  {/* Cột Thao tác Sửa & Xóa */}
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Sửa suất chiếu ${movieTitle}`}
                        // Suất đã hủy hoặc đã chiếu xong không thay đổi được nữa.
                        disabled={item.status === 'CANCELLED' || item.status === 'COMPLETED'}
                        leftIcon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onEdit(item)}
                      >
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Xóa suất chiếu ${movieTitle}`}
                        className="text-surface-danger-text hover:bg-surface-danger-bg"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={() => onDelete(item)}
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

      {/* Thanh phân trang đồng bộ số trang thực tế từ server */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border px-4 py-3 text-xs text-app-secondary">
        <p className="font-mono font-tabular">
          Tổng <strong className="text-app-text">{totalItems}</strong> suất chiếu · Trang{' '}
          <strong className="text-app-text">
            {currentPage}/{totalPages}
          </strong>
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Sau
          </Button>
        </div>
      </div>
    </div>
  );
}
