import type { UseFormRegisterReturn } from 'react-hook-form';
import { MAX_GENRES_PER_MOVIE, MOVIE_GENRES } from '../../movies/types/movies.types';

// Kết nối React Hook Form và lỗi của nhóm ô chọn.
interface GenreCheckboxesProps {
  registration: UseFormRegisterReturn<'genres'>;
  error?: string;
}

/** Chọn thể loại từ danh mục có sẵn để không nhập sai tên. */
export function GenreCheckboxes({ registration, error }: GenreCheckboxesProps) {
  return (
    <fieldset aria-describedby={error ? 'genre-error' : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-surface-text">Thể loại (tối đa {MAX_GENRES_PER_MOVIE})</legend>
      <div className="grid grid-cols-2 gap-x-3 rounded-lg border border-surface-border-strong p-3 sm:grid-cols-4">
        {MOVIE_GENRES.map((genre) => (
          <label key={genre} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-surface-text">
            <input type="checkbox" value={genre} className="h-4 w-4 shrink-0 accent-brand" {...registration} />
            {genre}
          </label>
        ))}
      </div>
      {error && <p id="genre-error" role="alert" className="mt-1 text-xs font-medium text-surface-danger-text">{error}</p>}
    </fieldset>
  );
}
