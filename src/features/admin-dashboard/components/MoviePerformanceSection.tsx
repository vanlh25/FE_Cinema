import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppApiError, type IPaginationMeta } from '../../../core/types/api.types';
import { cn, formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PosterThumbnail } from '../../../shared/components/PosterThumbnail';
import { TableRowsSkeleton } from '../../../shared/components/Skeleton';
import { formatIntegerVi } from '../services/statisticsService';
import type { MoviePerformanceItem } from '../types/dashboard.types';

// Props cho bảng hiệu suất doanh thu và tỷ lệ lấp đầy từng phim.
interface MoviePerformanceSectionProps {
  // Danh sách hiệu suất phim ở trang hiện tại.
  items: MoviePerformanceItem[] | undefined;
  // Thông tin phân trang do Backend trả về.
  pagination: IPaginationMeta | undefined;
  // Cờ đang tải hoặc đang tự điều chỉnh trang deep link vượt giới hạn.
  isPending: boolean;
  // Cờ báo lỗi khi gọi API.
  isError: boolean;
  // Đối tượng lỗi gốc.
  error: unknown;
  // Chuyển sang trang khác của bảng phim.
  onPageChange: (page: number) => void;
  // Thử tải lại khi API gặp lỗi.
  onRetry: () => void;
}

/**
 * Chọn màu thanh tiến trình tỷ lệ lấp đầy theo ngưỡng trực quan dễ đọc.
 *
 * @param rate Tỷ lệ lấp đầy ghế tính bằng phần trăm (0–100+)
 * @returns Lớp màu nền từ Design System
 */
function getOccupancyBarTone(rate: number): string {
  // Lấp đầy từ 70% trở lên là hiệu suất tốt (xanh lục).
  if (rate >= 70) return 'bg-surface-success-text';
  // Mức trung bình từ 35% đến dưới 70% (xanh thông tin).
  if (rate >= 35) return 'bg-surface-info-text';
  // Dưới 35% dùng tông xám trung tính tránh gây nhiễu màu cảnh báo.
  return 'bg-app-muted';
}

/**
 * Bảng thống kê hiệu suất bán vé, doanh thu (VND) và tỷ lệ lấp đầy ghế theo từng phim.
 *
 * @param props Dữ liệu phim, metadata phân trang và hàm chuyển trang
 * @returns Khung bảng dữ liệu có cuộn ngang an toàn trên mobile và phân trang server
 */
export function MoviePerformanceSection({
  items,
  pagination,
  isPending,
  isError,
  error,
  onPageChange,
  onRetry,
}: MoviePerformanceSectionProps) {
  return (
    <section
      aria-labelledby="movie-performance-heading"
      className="min-w-0 rounded-xl border border-app-border bg-app-surface p-5 shadow-app-card"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="movie-performance-heading"
            className="text-base font-semibold text-app-text"
          >
            Hiệu suất theo phim &amp; tỷ lệ lấp đầy
          </h2>
          <p className="mt-0.5 text-xs text-app-muted">
            Sắp xếp giảm dần theo số vé đã bán (đơn thanh toán thành công)
          </p>
        </div>

        {pagination && !isPending && !isError && (
          <p className="text-xs font-medium text-app-secondary">
            Tổng {formatIntegerVi(pagination.totalItems)} phim
          </p>
        )}
      </div>

      {isPending ? (
        <TableRowsSkeleton rows={5} columns={4} />
      ) : isError ? (
        <ErrorState
          title="Không thể tải hiệu suất phim"
          message={
            error instanceof AppApiError
              ? error.message
              : 'Vui lòng kiểm tra kết nối và thử lại.'
          }
          onRetry={onRetry}
        />
      ) : !items || items.length === 0 ? (
        <EmptyState
          title="Chưa có dữ liệu hiệu suất phim"
          description="Khi có phim và lượt đặt vé hoàn tất, số liệu bán vé và tỷ lệ lấp đầy sẽ hiển thị tại đây."
        />
      ) : (
        <>
          <div className="min-w-0 overflow-x-auto rounded-lg border border-app-border">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-app-subtle text-xs font-semibold text-app-secondary">
                <tr>
                  <th className="px-4 py-3">Phim</th>
                  <th className="px-4 py-3 text-right">Vé đã bán</th>
                  <th className="px-4 py-3 text-right">Doanh thu (VND)</th>
                  <th className="w-52 px-4 py-3">Tỷ lệ lấp đầy (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {items.map((movie) => {
                  // Giới hạn chiều rộng thanh hiển thị trong [0, 100] nhưng vẫn giữ số % thật của BE.
                  const barWidth = Math.max(0, Math.min(100, movie.occupancyRate));
                  return (
                    <tr key={movie.id} className="hover:bg-app-bg">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* Ảnh poster thu nhỏ có fallback tự động khi URL trống hoặc lỗi */}
                          <PosterThumbnail
                            src={movie.poster}
                            title={`Poster ${movie.title}`}
                            size="sm"
                          />
                          <span className="min-w-0 truncate font-medium text-app-text">
                            {movie.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-app-text">
                        {formatIntegerVi(movie.ticketsSold)} vé
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-app-text">
                        {formatCurrencyVnd(movie.revenue)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            role="progressbar"
                            aria-label={`Tỷ lệ lấp đầy của ${movie.title}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={barWidth}
                            className="h-2 flex-1 overflow-hidden rounded-full bg-app-subtle"
                          >
                            <div
                              className={cn(
                                'h-full rounded-full transition-[width] duration-200',
                                getOccupancyBarTone(movie.occupancyRate),
                              )}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          <span className="w-11 shrink-0 text-right font-mono text-xs font-semibold tabular-nums text-app-text">
                            {movie.occupancyRate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <nav
              aria-label="Phân trang hiệu suất phim"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-app-border pt-4"
            >
              <span className="text-xs tabular-nums text-app-secondary">
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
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
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
