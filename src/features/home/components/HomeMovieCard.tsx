import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../../shared/components/Badge';
import type { IHomeMovie } from '../types/home.types';

interface IHomeMovieCardProps {
  movie: IHomeMovie;
}

/** Thẻ poster dùng chung cho hai danh sách phim trên Trang chủ. */
export function HomeMovieCard({ movie }: IHomeMovieCardProps) {
  // Ghi nhận ảnh hỏng để chuyển sang vùng thay thế mà không làm vỡ thẻ.
  const [hasImageError, setHasImageError] = useState(false);
  // Chỉ render ảnh khi URL tồn tại và chưa báo lỗi.
  const shouldShowImage = Boolean(movie.posterUrl) && !hasImageError;

  return (
    <article className="min-w-0">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-app-border bg-app-subtle">
        {shouldShowImage ? (
          <img
            src={movie.posterUrl ?? ''}
            alt={`Poster phim ${movie.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 hover:scale-[1.03]"
            onError={() => setHasImageError(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center text-app-muted">
            <ImageOff className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-xs">Chưa có poster</span>
          </div>
        )}
        {movie.ageRating && (
          <Badge
            variant={movie.ageRating === 'P' ? 'success' : 'brand'}
            size="sm"
            className="absolute left-2 top-2"
          >
            {movie.ageRating}
          </Badge>
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-app-text">
        {movie.title}
      </h3>
      <p className="mt-1 line-clamp-1 text-xs text-app-secondary">
        {[movie.genre, movie.durationMinutes ? `${movie.durationMinutes} phút` : null]
          .filter(Boolean)
          .join(' · ') || 'Thông tin đang cập nhật'}
      </p>
    </article>
  );
}
