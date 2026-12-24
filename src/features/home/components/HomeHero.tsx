import { ArrowDown, ImageOff } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import type { IHomeMovie } from '../types/home.types';

interface IHomeHeroProps {
  movie: IHomeMovie | null;
}

/** Hero duy nhất dùng bề mặt theater để tạo cảm giác phòng chiếu. */
export function HomeHero({ movie }: IHomeHeroProps) {
  // Dùng state cục bộ cho ảnh hero để fallback không lan sang các thẻ phim.
  const [hasImageError, setHasImageError] = useState(false);
  // Chỉ dùng ảnh nếu Backend trả về URL hợp lệ và ảnh chưa lỗi.
  const shouldShowImage = Boolean(movie?.posterUrl) && !hasImageError;

  return (
    <section data-surface="theater" className="relative isolate overflow-hidden bg-theater-bg text-theater-text">
      {shouldShowImage && (
        <img
          src={movie?.posterUrl ?? ''}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm"
          onError={() => setHasImageError(true)}
        />
      )}
      <div className="absolute inset-0 bg-theater-bg/85" aria-hidden="true" />
      <div className="relative mx-auto grid min-h-[360px] max-w-7xl items-center gap-8 px-4 py-12 sm:min-h-[420px] sm:grid-cols-[minmax(0,1fr)_220px] sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_280px] lg:px-8">
        <div className="min-w-0 max-w-2xl">
          <Badge variant="brand" size="md">Đang được yêu thích</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-theater-text sm:text-5xl">Tối nay xem gì?</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-theater-text-secondary sm:text-base">
            Khám phá những bộ phim đang chiếu và chọn trải nghiệm rạp phù hợp với bạn.
          </p>
          {movie && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-theater-text-muted">Gợi ý hôm nay</p>
              <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                {/* Tên phim gợi ý dẫn thẳng tới trang chi tiết phim. */}
                <Link to={`/movies/${movie.id}`} className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{movie.title}</Link>
              </h2>
              <p className="mt-2 line-clamp-2 text-sm text-theater-text-secondary">{movie.description || 'Thông tin phim đang được cập nhật.'}</p>
            </div>
          )}
          <a href="#dang-chieu" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-theater-bg">
            Xem phim đang chiếu <ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </div>
        <div className="relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-lg border border-theater-border bg-theater-surface shadow-app-elevated sm:w-full">
          {shouldShowImage ? (
            <img src={movie?.posterUrl ?? ''} alt={movie ? `Poster phim ${movie.title}` : 'Poster phim nổi bật'} className="h-full w-full object-cover" onError={() => setHasImageError(true)} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-theater-text-muted"><ImageOff className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" /><span className="text-xs">Chưa có poster</span></div>
          )}
        </div>
      </div>
    </section>
  );
}
