import { ArrowDown, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../shared/components/Badge';
import { resizeImage } from '../../../shared/utils/imageUrl';
import { MOVIE_STATUS_LABELS, type MovieStatus } from '../../movies/types/movies.types';
import type { Banner } from '../../news/services/newsApi';
import type { IHomeMovie } from '../types/home.types';

// Tự chuyển slide sau 6 giây khi có nhiều banner phim, dừng khi khách rê chuột hoặc thao tác.
const AUTO_ADVANCE_MS = 6_000;

interface HeroSlide {
  key: string;
  movieId: number;
  title: string;
  description: string | null;
  status: MovieStatus;
  posterUrl: string | null;
  badgeLabel: string;
  detailHref: string;
  bookingHref: string;
  isExternalLink: boolean;
}

interface IHomeHeroProps {
  banners?: Banner[];
  movie: IHomeMovie | null;
  isBestSeller: boolean;
}

/** Hero duy nhất dùng bề mặt theater; ưu tiên các phim admin chọn ở /admin/banners, không có thì về phim bán chạy. */
export function HomeHero({ banners = [], movie, isBestSeller }: IHomeHeroProps) {
  const slides = useMemo<HeroSlide[]>(() => {
    const adminSlides = (Array.isArray(banners) ? banners : [])
      .filter((banner) => Boolean(banner?.movie))
      .map((banner) => {
        const target = banner.movie;
        const customLink = banner.linkUrl?.trim() || null;
        const isExternal = Boolean(customLink && !customLink.startsWith('/'));
        const badgeLabel =
          banner.title && banner.title !== target.title
            ? banner.title
            : MOVIE_STATUS_LABELS[target.status];
        return {
          key: `banner-${banner.id}`,
          movieId: target.id,
          title: target.title,
          description: target.description,
          status: target.status,
          posterUrl: banner.imageUrl ?? target.posterUrl ?? null,
          badgeLabel,
          detailHref: customLink ?? `/movies/${target.id}`,
          bookingHref: customLink ?? `/movies/${target.id}#lich-chieu`,
          isExternalLink: isExternal,
        };
      });

    if (adminSlides.length > 0) return adminSlides;
    if (!movie) return [];
    return [
      {
        key: `movie-${movie.id}`,
        movieId: movie.id,
        title: movie.title,
        description: movie.description,
        status: movie.status,
        posterUrl: movie.posterUrl,
        badgeLabel: isBestSeller ? 'Bán chạy nhất 7 ngày qua' : MOVIE_STATUS_LABELS[movie.status],
        detailHref: `/movies/${movie.id}`,
        bookingHref: `/movies/${movie.id}#lich-chieu`,
        isExternalLink: false,
      },
    ];
  }, [banners, movie, isBestSeller]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  // Lưu URL ảnh bị lỗi theo từng slide để chuyển slide khác vẫn tải ảnh bình thường.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const current = slides[safeIndex] ?? null;

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  const imageUrl = current?.posterUrl?.trim() || null;
  const shouldShowImage = Boolean(imageUrl) && imageUrl !== failedUrl;

  const move = (step: 1 | -1) => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + step + slides.length) % slides.length);
  };

  return (
    <section
      data-surface="theater"
      aria-label="Phim nổi bật trang chủ"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative isolate overflow-hidden bg-theater-bg text-theater-text"
    >
      {shouldShowImage && imageUrl && (
        <img
          key={current?.key + '-bg'}
          src={resizeImage(imageUrl, 640)}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm transition-opacity duration-300"
          onError={() => setFailedUrl(imageUrl)}
        />
      )}
      <div className="absolute inset-0 bg-theater-bg/85" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid min-h-[340px] items-center gap-8 sm:min-h-[390px] sm:grid-cols-[minmax(0,1fr)_220px] lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0 max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-theater-text sm:text-5xl">Tối nay xem gì?</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-theater-text-secondary sm:text-base">
              Khám phá những bộ phim đang chiếu và chọn trải nghiệm rạp phù hợp với bạn.
            </p>
            {current && (
              <div className="mt-6">
                <Badge variant="brand" size="md">{current.badgeLabel}</Badge>
                <h2 className="mt-3 text-xl font-bold sm:text-2xl">
                  {current.isExternalLink ? (
                    <a
                      href={current.detailHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      {current.title}
                    </a>
                  ) : (
                    <Link
                      to={current.detailHref}
                      className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      {current.title}
                    </Link>
                  )}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-theater-text-secondary">
                  {current.description || 'Thông tin phim đang được cập nhật.'}
                </p>
              </div>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {current && (current.status === 'NOW_SHOWING' ? (
                current.isExternalLink ? (
                  <a
                    href={current.bookingHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-theater-bg"
                  >
                    Đặt vé phim này
                  </a>
                ) : (
                  <Link
                    to={current.bookingHref}
                    className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-theater-bg"
                  >
                    Đặt vé phim này
                  </Link>
                )
              ) : (
                <Link
                  to={current.detailHref}
                  className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-theater-bg"
                >
                  Xem chi tiết phim
                </Link>
              ))}
              <a
                href="#dang-chieu"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-theater-border px-4 text-sm font-semibold text-theater-text transition-colors duration-150 hover:bg-theater-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Xem phim đang chiếu <ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative mx-auto aspect-[2/3] w-40 overflow-hidden rounded-lg border border-theater-border bg-theater-surface shadow-app-elevated sm:w-full">
            {shouldShowImage && imageUrl ? (
              <img
                key={current?.key + '-poster'}
                src={resizeImage(imageUrl, 640)}
                alt={current ? `Poster phim ${current.title}` : 'Poster phim nổi bật'}
                className="h-full w-full object-cover"
                onError={() => setFailedUrl(imageUrl)}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-theater-text-muted">
                <ImageOff className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs">Chưa có poster</span>
              </div>
            )}
          </div>
        </div>

        {/* Thanh điều khiển chuyển slide chỉ hiển thị khi quản lý bật từ 2 banner phim trở lên */}
        {slides.length > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-theater-border/60 pt-4">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Danh sách phim trên banner">
              {slides.map((slide, index) => {
                const isSelected = index === safeIndex;
                return (
                  <button
                    key={slide.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Chọn phim ${slide.title}`}
                    onClick={() => setActiveIndex(index)}
                    className={
                      isSelected
                        ? 'cursor-pointer rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand'
                        : 'cursor-pointer rounded-full border border-theater-border bg-theater-surface/70 px-3 py-1 text-xs font-medium text-theater-text-secondary transition-colors hover:border-theater-border-strong hover:text-theater-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand'
                    }
                  >
                    <span className="block max-w-[160px] truncate">{slide.title}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Banner trước"
                onClick={() => move(-1)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-theater-border bg-theater-surface/80 text-theater-text transition-colors hover:bg-theater-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Banner sau"
                onClick={() => move(1)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-theater-border bg-theater-surface/80 text-theater-text transition-colors hover:bg-theater-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
