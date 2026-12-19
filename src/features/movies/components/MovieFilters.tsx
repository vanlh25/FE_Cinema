import { Search } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import {
  isMovieSort,
  isMovieStatus,
  MAX_MOVIE_GENRES,
  MAX_MOVIE_SEARCH_LENGTH,
  normalizeGenres,
} from '../services/movieListParams';
import {
  MOVIE_SORT_LABELS,
  MOVIE_STATUS_LABELS,
  type MovieFiltersUpdate,
  type MovieListQuery,
} from '../types/movies.types';

// Dấu chấm phẩy phân cách những tên thể loại cần khớp chính xác, còn dấu phẩy thuộc tên.
const GENRE_SEPARATOR = ';';

// Chỉ gửi từ khóa và danh sách thể loại trong giới hạn của DTO.
const searchSchema = z.object({
  // Kiểm tra từ khóa trước khi điều hướng và gửi request.
  search: z.string().trim().max(MAX_MOVIE_SEARCH_LENGTH, 'Từ khóa tối đa 120 ký tự.'),
  // Kiểm tra số thể loại sau khi đã bỏ mục trống hoặc lặp.
  genreText: z.string().refine(
    (text) => normalizeGenres(text.split(GENRE_SEPARATOR)).length <= MAX_MOVIE_GENRES,
    'Chọn tối đa 20 thể loại.',
  ),
});

// Sử dụng cùng style token với Input cho hai select HTML gốc.
const SELECT_CLASS = 'h-11 w-full min-w-0 rounded-lg border border-surface-border-strong bg-surface-card px-3 text-sm text-surface-text hover:border-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

// Form giữ bản nháp cho hai ô nhập; select áp dụng ngay lên URL.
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
  // Chuyển danh sách từ URL về cú pháp người dùng có thể chỉnh sửa.
  const genreText = query.genres.join(GENRE_SEPARATOR + ' ');
  // Đồng bộ lại hai ô nhập khi search hoặc genres trên URL thay đổi.
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    // Dùng Zod cùng React Hook Form để hiện lỗi sát ô nhập.
    resolver: zodResolver(searchSchema),
    // Không reset bản nháp chỉ vì người dùng đổi sort hay trạng thái.
    values: { search: query.search, genreText },
  });

  // Cả Enter và nút Tìm phim đều áp dụng hai ô nhập trong một lần điều hướng.
  const submitSearch = handleSubmit((values) => {
    // Bỏ mục trống và mục trùng nhưng không thay đổi cách viết tên thể loại.
    const genres = normalizeGenres(values.genreText.split(GENRE_SEPARATOR));
    // Giữ các select đang áp dụng, chỉ thay hai trường vừa nhập.
    onChange({ search: values.search, genres });
  });

  // Gom các bộ lọc có liên quan, vẫn xếp dọc gọn trên màn hình nhỏ.
  return (
    <form
      aria-label="Lọc phim"
      onSubmit={submitSearch}
      className="grid items-start gap-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)]"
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
      {/* Không dùng danh sách đề xuất giả khi API chưa có danh mục thể loại. */}
      <Input
        label="Thể loại"
        helperText="Nhập đúng tên thể loại; cách nhau bằng dấu chấm phẩy nếu nhập nhiều."
        className="h-11"
        error={errors.genreText?.message}
        {...register('genreText')}
      />
      {/* Dùng select hệ thống để thao tác tốt bằng bàn phím và trên mobile. */}
      <div className="grid min-w-0 grid-cols-[minmax(0,4fr)_minmax(0,5fr)] gap-3 lg:contents">
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
          Trạng thái
          <select
            className={SELECT_CLASS}
            value={query.status}
            onChange={({ currentTarget: { value } }) => onChange({ status: isMovieStatus(value) ? value : '' })}
          >
            <option value="">Tất cả</option>
            {Object.entries(MOVIE_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        {/* Tên tùy chọn phản ánh chiều sắp xếp giảm dần của server. */}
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
      {/* Nút xóa cũng xóa các giá trị nháp chưa áp dụng. */}
      <div className="flex flex-wrap items-center gap-2 border-t border-app-border pt-4 lg:col-span-4">
        <Button type="submit" className="min-h-11">Tìm phim</Button>
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => {
            // Dọn ô nhập trước để xóa được cả khi URL đã ở mặc định.
            reset({ search: '', genreText: '' });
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
