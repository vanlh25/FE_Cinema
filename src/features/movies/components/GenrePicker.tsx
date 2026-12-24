import { useQuery } from '@tanstack/react-query';
import { cn } from '../../../core/utils/formatters';
import { fetchMovieGenres } from '../services/moviesService';

// Thể loại đang lọc và hàm áp dụng lựa chọn mới.
interface GenrePickerProps {
  selected: string[];
  onChange: (genres: string[]) => void;
}

/** Chọn một hoặc nhiều thể loại đang có phim, bấm lần nữa để bỏ. */
export function GenrePicker({ selected, onChange }: GenrePickerProps) {
  // Danh sách ít thay đổi nên dùng lại trong suốt phiên xem.
  const genres = useQuery({ queryKey: ['movie-genres'], queryFn: ({ signal }) => fetchMovieGenres(signal), staleTime: Infinity });
  // Thể loại từ đường dẫn chia sẻ vẫn hiện để khách bỏ chọn được, kể cả khi danh sách tải lỗi.
  const options = [...new Set([...(genres.data ?? []), ...selected])];
  // Không chiếm chỗ khi chưa có gì để chọn.
  if (options.length === 0) return null;
  return (
    <fieldset className="min-w-0 lg:col-span-3">
      <legend className="mb-1.5 text-sm font-medium">Thể loại</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((genre) => {
          // Trạng thái lấy từ URL, không giữ bản sao riêng.
          const isSelected = selected.includes(genre);
          return (
            <button
              key={genre}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(isSelected ? selected.filter((item) => item !== genre) : [...selected, genre])}
              className={cn(
                'min-h-10 cursor-pointer rounded-lg border px-3 text-sm transition-colors duration-150 focus-visible:outline-brand',
                isSelected
                  ? 'border-brand bg-brand-soft-light font-semibold text-brand-text-light'
                  : 'border-app-border-strong bg-app-surface text-app-secondary hover:bg-app-subtle',
              )}
            >
              {genre}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
