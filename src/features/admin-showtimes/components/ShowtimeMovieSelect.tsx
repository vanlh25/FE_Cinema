import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import type { ShowtimeMovieOption } from '../types/adminShowtimes.types';

interface ShowtimeMovieSelectProps {
  id: string;
  movies: ShowtimeMovieOption[];
  selectedMovieId: string;
  selectClassName: string;
  registration: UseFormRegisterReturn;
  onSelectMovie: (movieId: string) => void;
  errorMessage?: string;
}

/** Bỏ dấu tiếng Việt, dấu câu và chuẩn hóa khoảng trắng để tìm tên phim linh hoạt. */
function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Ô chọn phim cho modal tạo suất chiếu (đơn lẻ & hàng loạt):
 * chỉ hiện phim đang chiếu / sắp chiếu (ẩn phim đã ngừng chiếu) kèm ô tìm nhanh theo tên phim.
 */
export function ShowtimeMovieSelect({
  id,
  movies,
  selectedMovieId,
  selectClassName,
  registration,
  onSelectMovie,
  errorMessage,
}: ShowtimeMovieSelectProps) {
  const [keyword, setKeyword] = useState('');

  // Loại bỏ phim đã ngừng chiếu; ưu tiên phim đang chiếu lên trước phim sắp chiếu.
  const activeMovies = useMemo(
    () =>
      movies
        .filter((movie) => movie.status !== 'STOPPED')
        .sort((a, b) => {
          if (a.status === b.status) return 0;
          return a.status === 'NOW_SHOWING' ? -1 : 1;
        }),
    [movies],
  );

  const normalizedKeyword = normalizeSearchText(keyword);

  // Lọc theo tên phim không phân biệt hoa thường/dấu.
  const matchedMovies = useMemo(() => {
    if (!normalizedKeyword) return activeMovies;
    return activeMovies.filter((movie) =>
      normalizeSearchText(movie.title).includes(normalizedKeyword),
    );
  }, [activeMovies, normalizedKeyword]);

  // Giữ lại phim đang được chọn trong danh sách option để thẻ select không bị mất giá trị khi gõ tìm.
  const selectOptions = useMemo(() => {
    if (!selectedMovieId) return matchedMovies;
    if (matchedMovies.some((movie) => String(movie.id) === selectedMovieId)) {
      return matchedMovies;
    }
    const current = activeMovies.find((movie) => String(movie.id) === selectedMovieId);
    return current ? [current, ...matchedMovies] : matchedMovies;
  }, [matchedMovies, activeMovies, selectedMovieId]);

  return (
    <div className="space-y-2 sm:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-app-text">
          Phim chiếu
        </label>
        <span className="text-xs text-app-muted">
          {normalizedKeyword
            ? `${matchedMovies.length} / ${activeMovies.length} phim`
            : `${activeMovies.length} phim đang/sắp chiếu`}
        </span>
      </div>

      {/* Khung tìm phim theo tên */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm phim theo tên..."
          aria-label="Tìm phim theo tên"
          className="h-9 w-full rounded-lg border border-app-border-strong bg-app-surface pl-9 pr-8 text-sm text-app-text placeholder:text-app-muted transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => setKeyword('')}
            aria-label="Xóa từ khóa tìm phim"
            className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-app-muted hover:bg-app-subtle hover:text-app-text"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Danh sách gợi ý bấm chọn nhanh ngay khi đang gõ tìm */}
      {normalizedKeyword && (
        <div className="max-h-40 overflow-y-auto rounded-lg border border-app-border bg-app-surface p-1">
          {matchedMovies.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-app-muted">
              Không tìm thấy phim phù hợp với &ldquo;{keyword.trim()}&rdquo;.
            </p>
          ) : (
            <ul aria-label="Kết quả tìm phim" className="space-y-0.5">
              {matchedMovies.map((movie) => {
                const isSelected = String(movie.id) === selectedMovieId;
                return (
                  <li key={movie.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectMovie(String(movie.id));
                        setKeyword('');
                      }}
                      className={
                        isSelected
                          ? 'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md bg-brand-soft-light px-2.5 py-1.5 text-left text-xs font-semibold text-brand-text-light'
                          : 'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-app-text hover:bg-app-subtle'
                      }
                    >
                      <span className="truncate font-medium">{movie.title}</span>
                      <span className="shrink-0 text-[11px] text-app-muted">
                        {movie.durationMinutes} phút
                        {movie.status === 'COMING_SOON' ? ' · Sắp chiếu' : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Thẻ select chuẩn đồng bộ với React Hook Form */}
      <select id={id} {...registration} className={selectClassName}>
        <option value="">
          {activeMovies.length === 0 ? '-- Chưa có phim đang/sắp chiếu --' : '-- Chọn phim --'}
        </option>
        {selectOptions.map((movie) => (
          <option key={movie.id} value={movie.id}>
            {movie.title} ({movie.durationMinutes} phút
            {movie.status === 'COMING_SOON' ? ' · Sắp chiếu' : ''})
          </option>
        ))}
      </select>

      {errorMessage && (
        <p role="alert" className="text-xs font-medium text-surface-danger-text">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
