import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import {
  isMovieSort,
  isMovieStatus,
  MAX_MOVIE_SEARCH_LENGTH,
} from '../../movies/services/movieListParams';
import {
  MOVIE_SORT_LABELS,
  MOVIE_STATUS_LABELS,
  type MovieFiltersUpdate,
  type MovieListQuery,
} from '../../movies/types/movies.types';

// Props cho thanh lọc danh sách phim ở khu vực Admin.
interface AdminMovieFiltersProps {
  query: MovieListQuery;
  onChange: (update: MovieFiltersUpdate) => void;
  onClear: () => void;
}

// Style dùng chung cho select theo bộ token Light-First.
const SELECT_CLASS =
  'h-10 w-full min-w-0 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text hover:border-app-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/**
 * Thanh tìm kiếm, lọc trạng thái và sắp xếp cho bảng quản lý phim Admin.
 */
export function AdminMovieFilters({
  query,
  onChange,
  onClear,
}: AdminMovieFiltersProps) {
  // Giữ từ khóa nháp cục bộ để đồng bộ mượt khi người dùng quay lại bằng nút Back.
  const [searchDraft, setSearchDraft] = useState(query.search);

  useEffect(() => {
    setSearchDraft(query.search);
  }, [query.search]);

  const hasFilters = Boolean(
    query.search || query.status || query.sortBy !== 'id' || query.genres.length > 0,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onChange({ search: searchDraft.trim() });
  };

  return (
    <form
      aria-label="Lọc danh sách phim quản trị"
      onSubmit={handleSubmit}
      className="grid items-end gap-3 rounded-xl border border-app-border bg-app-surface p-4 shadow-app-card md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,1fr)_auto]"
    >
      <Input
        type="search"
        label="Tìm kiếm phim"
        placeholder="Tên phim, đạo diễn, diễn viên…"
        maxLength={MAX_MOVIE_SEARCH_LENGTH}
        className="h-10"
        leadingSlot={<Search className="h-4 w-4" strokeWidth={1.75} />}
        value={searchDraft}
        onChange={(event) => setSearchDraft(event.currentTarget.value)}
      />

      <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
        Trạng thái
        <select
          className={SELECT_CLASS}
          value={query.status}
          onChange={({ currentTarget: { value } }) =>
            onChange({ status: isMovieStatus(value) ? value : '' })
          }
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(MOVIE_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-app-text">
        Sắp xếp
        <select
          className={SELECT_CLASS}
          value={query.sortBy}
          onChange={({ currentTarget: { value } }) => {
            if (isMovieSort(value)) onChange({ sortBy: value });
          }}
        >
          {Object.entries(MOVIE_SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="md">
          Tìm kiếm
        </Button>
        {hasFilters && (
          <Button
            variant="ghost"
            size="md"
            onClick={() => {
              setSearchDraft('');
              onClear();
            }}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Xóa lọc
          </Button>
        )}
      </div>
    </form>
  );
}
