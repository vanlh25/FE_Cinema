import { Search } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { isMovieSort, isMovieStatus, MAX_MOVIE_SEARCH_LENGTH } from '../services/movieListParams';
import {
  MOVIE_SORT_LABELS,
  MOVIE_STATUS_LABELS,
  type MovieFiltersUpdate,
  type MovieListQuery,
} from '../types/movies.types';
import { GenrePicker } from './GenrePicker';

// Kiểm tra từ khóa trước khi điều hướng và gửi request.
const searchSchema = z.object({
  search: z.string().trim().max(MAX_MOVIE_SEARCH_LENGTH, 'Từ khóa tối đa 120 ký tự.'),
});

// Sử dụng cùng style token với Input cho hai select HTML gốc.
const SELECT_CLASS = 'h-11 w-full min-w-0 rounded-lg border border-surface-border-strong bg-surface-card px-3 text-sm text-surface-text hover:border-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

// Ô tìm kiếm có bản nháp; các lựa chọn khác áp dụng ngay lên URL.
interface MovieFiltersProps {
  // Giá trị đang áp dụng từ URL.
  query: MovieListQuery;
  // Ghép các trường thay đổi vào URL và trở về trang đầu.
  onChange: (update: MovieFiltersUpdate) => void;
  // Xóa bộ lọc và sort hiện tại.
  onClear: () => void;
}

/** Thanh tìm kiếm và lọc, có nhãn rõ ràng cho thao tác bàn phím. */
export function MovieFilters({ query, onChange, onClear }: MovieFiltersProps) {
  // Đồng bộ lại ô nhập khi từ khóa trên URL thay đổi.
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(searchSchema),
    values: { search: query.search },
  });
  // Cả Enter và nút Tìm phim đều áp dụng từ khóa.
  const submitSearch = handleSubmit((values) => onChange({ search: values.search }));

  return (
    <form
      aria-label="Lọc phim"
      onSubmit={submitSearch}
      className="grid items-start gap-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]"
    >
      {/* Từ khóa khớp tên phim, đạo diễn hoặc diễn viên ở phía server. */}
      <Input
        type="search"
        label="Tìm kiếm"
        placeholder="Tên phim, đạo diễn, diễn viên"
        maxLength={MAX_MOVIE_SEARCH_LENGTH}
        className="h-11"
        leadingSlot={<Search className="h-4 w-4" strokeWidth={1.75} />}
        error={errors.search?.message}
        {...register('search')}
      />
      {/* Dùng select hệ thống để thao tác tốt bằng bàn phím và trên mobile. */}
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:contents">
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
          Trạng thái
          <select
            className={SELECT_CLASS}
            value={query.status}
            onChange={({ currentTarget: { value } }) => onChange({ status: isMovieStatus(value) ? value : '' })}
          >
            <option value="">Tất cả</option>
            {/* Phim đã ngừng chiếu không nằm trong danh sách của khách. */}
            <option value="NOW_SHOWING">{MOVIE_STATUS_LABELS.NOW_SHOWING}</option>
            <option value="COMING_SOON">{MOVIE_STATUS_LABELS.COMING_SOON}</option>
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
          Sắp xếp
          <select
            className={SELECT_CLASS}
            value={query.sortBy}
            onChange={({ currentTarget: { value } }) => {
              // Không ghi giá trị không hỗ trợ vào URL.
              if (isMovieSort(value)) onChange({ sortBy: value });
            }}
          >
            {Object.entries(MOVIE_SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <GenrePicker selected={query.genres} onChange={(genres) => onChange({ genres })} />
      {/* Nút xóa cũng xóa từ khóa đang gõ dở. */}
      <div className="flex flex-wrap items-center gap-2 lg:col-span-3">
        <Button type="submit" className="min-h-11">Tìm phim</Button>
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => {
            // Dọn ô nhập trước để xóa được cả khi URL đã ở mặc định.
            reset({ search: '' });
            // Ghi bộ lọc mặc định vào URL bằng cùng luồng điều hướng.
            onClear();
          }}
        >
          Xóa bộ lọc
        </Button>
      </div>
    </form>
  );
}
