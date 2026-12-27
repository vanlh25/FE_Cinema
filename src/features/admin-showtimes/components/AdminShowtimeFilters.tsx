import { RotateCcw } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import {
  SHOWTIME_STATUS_OPTIONS,
  type AdminShowtimeStatus,
  type ShowtimeCinemaOption,
  type ShowtimeFilterPatch,
  type ShowtimeListQuery,
  type ShowtimeMovieOption,
} from '../types/adminShowtimes.types';

// Props cho thanh bộ lọc suất chiếu đồng bộ URL.
interface AdminShowtimeFiltersProps {
  // Trạng thái bộ lọc hiện tại đọc từ URL.
  query: ShowtimeListQuery;
  // Danh mục rạp chiếu dùng cho hộp chọn lọc theo rạp.
  cinemas: ShowtimeCinemaOption[];
  // Danh mục phim dùng cho hộp chọn lọc theo phim.
  movies: ShowtimeMovieOption[];
  // Hàm cập nhật từng tiêu chí lọc (tự đưa về trang 1).
  onFilterChange: (patch: ShowtimeFilterPatch) => void;
  // Hàm đặt lại toàn bộ bộ lọc về mặc định.
  onReset: () => void;
}

/**
 * Thanh bộ lọc danh sách suất chiếu theo đúng 4 tham số BE hỗ trợ
 * (rạp chiếu, phim, trạng thái và ngày chiếu theo giờ Việt Nam).
 */
export function AdminShowtimeFilters({
  query,
  cinemas,
  movies,
  onFilterChange,
  onReset,
}: AdminShowtimeFiltersProps) {
  // Kiểm tra có ít nhất 1 bộ lọc đang được bật để hiển thị nút xóa bộ lọc.
  const hasActiveFilters = Boolean(
    query.cinemaId !== null || query.movieId !== null || query.status || query.date,
  );

  // Class dùng chung cho thẻ select khớp đúng chiều cao và viền của Input.
  const selectClassName =
    'h-10 w-full min-w-0 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <section
      aria-label="Bộ lọc danh sách suất chiếu"
      className="rounded-xl border border-app-border bg-app-surface p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Lọc theo rạp chiếu (cinemaId) */}
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
          <span>Rạp chiếu</span>
          <select
            aria-label="Lọc theo rạp chiếu"
            value={query.cinemaId !== null ? String(query.cinemaId) : ''}
            onChange={(event) => {
              const raw = event.currentTarget.value;
              onFilterChange({ cinemaId: raw ? Number(raw) : null });
            }}
            className={selectClassName}
          >
            <option value="">Tất cả rạp</option>
            {cinemas.map((cinema) => (
              <option key={cinema.id} value={cinema.id}>
                {cinema.name}
              </option>
            ))}
          </select>
        </label>

        {/* Lọc theo phim (movieId) */}
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
          <span>Phim</span>
          <select
            aria-label="Lọc theo phim"
            value={query.movieId !== null ? String(query.movieId) : ''}
            onChange={(event) => {
              const raw = event.currentTarget.value;
              onFilterChange({ movieId: raw ? Number(raw) : null });
            }}
            className={selectClassName}
          >
            <option value="">Tất cả phim</option>
            {movies.map((movie) => (
              <option key={movie.id} value={movie.id}>
                {movie.title}
              </option>
            ))}
          </select>
        </label>

        {/* Lọc theo trạng thái suất chiếu (status) */}
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
          <span>Trạng thái</span>
          <select
            aria-label="Lọc theo trạng thái"
            value={query.status}
            onChange={(event) => {
              onFilterChange({
                status: event.currentTarget.value as AdminShowtimeStatus | '',
              });
            }}
            className={selectClassName}
          >
            <option value="">Tất cả trạng thái</option>
            {SHOWTIME_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {/* Lọc theo ngày chiếu theo múi giờ Việt Nam (date) */}
        <Input
          type="date"
          label="Ngày chiếu (giờ VN)"
          value={query.date}
          max="9999-12-31"
          onChange={(event) => {
            onFilterChange({ date: event.currentTarget.value });
          }}
        />
      </div>

      {/* Hàng tóm tắt ghi chú phạm vi lọc và nút xóa nhanh bộ lọc */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-app-border pt-3 text-xs text-app-muted">
        <p>
          Lọc trực tiếp theo rạp, phim, trạng thái và ngày lịch Việt Nam (UTC+7).
        </p>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={onReset}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>
    </section>
  );
}
