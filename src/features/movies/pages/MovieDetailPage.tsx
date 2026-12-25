import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { Badge } from '../../../shared/components/Badge';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { MoviePoster } from '../../../shared/components/MoviePoster';
import { RatingStars } from '../../../shared/components/RatingStars';
import { PageLoader } from '../../../shared/components/PageLoader';
import { labelScheduleDate, parsePublicId } from '../../../shared/utils/publicSchedule';
import { AGE_RATINGS } from '../../../shared/utils/ageRating';
import { FavoriteButton } from '../../favorites/components/FavoriteButton';
import { MovieReviewsSection } from '../../reviews/components/MovieReviewsSection';
import { MovieSchedule } from '../components/MovieSchedule';
import { MovieTrailer } from '../components/MovieTrailer';
import { useMovieDetail } from '../hooks/useMovieDetail';
import { MOVIE_STATUS_LABELS } from '../types/movies.types';

// Liên kết quay về route danh sách đã có.
function BackToMovies() {
  // Dùng link thật để có thể mở bằng bàn phím hoặc trong tab khác.
  return (
    <Link to="/movies" className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">
      <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> Danh sách phim
    </Link>
  );
}

/** Giao diện thống nhất khi ID sai cú pháp hoặc server trả 404. */
function MovieNotFound() {
  // Hướng về danh sách thật thay vì giữ lối đi không hợp lệ.
  return <EmptyState isPageHeading title="Không tìm thấy phim" description="Đường dẫn không hợp lệ hoặc phim không còn trong danh sách." action={<BackToMovies />} />;
}

/** Phần nội dung chỉ mount sau khi ID đã hợp lệ, nên không phát request rác. */
function MovieDetailContent({ movieId }: { movieId: number }) {
  // Tải song song chi tiết và lịch chiếu, mỗi phần có retry riêng.
  const { movie, schedule } = useMovieDetail(movieId);
  const { hash } = useLocation();
  const isLoaded = movie.isSuccess && !schedule.isPending;
  // Nút Đặt vé dẫn thẳng tới lịch, phải chờ cả lịch tải xong mới đủ chỗ để cuộn.
  useEffect(() => {
    if (isLoaded && hash === '#lich-chieu') document.getElementById('lich-chieu')?.scrollIntoView?.();
  }, [isLoaded, hash]);
  // Giữ khung công khai trong lúc tải thông tin phim.
  if (movie.isPending) return <PageLoader label="Đang tải thông tin phim…" />;
  // Không biến lỗi mạng thành thông báo phim không tồn tại.
  if (movie.error instanceof AppApiError && movie.error.status === 404) return <MovieNotFound />;
  // Lỗi API khác có nút thử lại mà không gây chuyển trang.
  if (movie.isError) return <ErrorState title="Không thể tải thông tin phim" message={movie.error.message} onRetry={() => void movie.refetch()} />;
  // Phần metadata chỉ hiển thị trường được cung cấp.
  const film = movie.data;
  // Không hiển thị cụm nhãn rỗng cho phim chưa có đủ thông tin.
  const metadata = [
    { label: 'Khởi chiếu', value: film.releaseDate ? labelScheduleDate(film.releaseDate.slice(0, 10)) : null },
    { label: 'Đạo diễn', value: film.director },
    { label: 'Diễn viên', value: film.cast },
    { label: 'Ngôn ngữ', value: film.language },
  ].filter(({ value }) => Boolean(value?.trim()));
  // Ghép thể loại và thời lượng, không thay bằng dữ liệu tự suy đoán.
  const subtitle = [film.genre, film.durationMinutes > 0 ? film.durationMinutes + ' phút' : null].filter(Boolean).join(' · ');
  // Bố cục poster cạnh thông tin trên desktop và nằm đầu trang trên mobile.
  return (
    <>
      <BackToMovies />
      <div className="mt-3 grid min-w-0 items-start gap-5 sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-9">
        <div className="w-36 sm:w-full"><MoviePoster title={film.title} posterUrl={film.posterUrl} ageRating={film.ageRating} /></div>
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">{film.title}</h1>
          {/* Nhãn trạng thái và nội dung tóm tắt dùng dữ liệu thật. */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant={film.status === 'COMING_SOON' ? 'info' : 'neutral'}>{MOVIE_STATUS_LABELS[film.status]}</Badge>
            {subtitle && <p className="text-sm text-app-secondary">{subtitle}</p>}
          </div>
          {film.ratingAverage != null && (
            <a href="#movie-reviews" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-sm text-sm hover:underline focus-visible:outline-brand">
              <RatingStars rating={film.ratingAverage} />
              <strong>{film.ratingAverage.toLocaleString('vi-VN', { minimumFractionDigits: 1 })}</strong>
              <span className="text-app-secondary">{film.ratingCount} đánh giá</span>
            </a>
          )}
          {/* Giải thích nhãn tuổi bằng chữ, không bắt khách tự nhớ ký hiệu. */}
          <p className="mt-3 text-sm text-app-secondary"><strong className="text-app-text">{film.ageRating}</strong>: {AGE_RATINGS[film.ageRating].description}</p>
          {film.description?.trim() && <p className="mt-4 max-w-3xl whitespace-pre-line break-words text-sm leading-relaxed text-app-secondary">{film.description}</p>}
          {metadata.length > 0 && (
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {metadata.map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <dt className="font-semibold">{label}</dt>
                  <dd className="mt-1 break-words text-app-secondary">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-5"><FavoriteButton movieId={film.id} title={film.title} hasLabel /></div>
          {/* Trailer không có hoặc URL sai sẽ không tạo nút. */}
          <MovieTrailer title={film.title} trailerUrl={film.trailerUrl} />
        </div>
      </div>
      {/* Suất chiếu theo giờ Việt Nam, chọn được ngày và rạp. */}
      <section id="lich-chieu" aria-labelledby="movie-showtimes" className="mt-9 scroll-mt-20 space-y-4 border-t border-app-border pt-6">
        <h2 id="movie-showtimes" className="text-xl font-semibold">Lịch chiếu</h2>
        <MovieSchedule days={schedule.data} isPending={schedule.isPending} error={schedule.error} onRetry={() => void schedule.refetch()} />
      </section>
      <MovieReviewsSection key={movieId} movieId={movieId} />
    </>
  );
}

/** Route công khai chi tiết phim có liên kết chia sẻ theo ID. */
export default function MovieDetailPage() {
  // Kiểm tra ID trước khi mount component dùng query.
  const { movieId: value } = useParams();
  // Server dùng khóa số nguyên dương.
  const movieId = parsePublicId(value);
  // Dùng layout công khai đã cấp main, không lồng thêm landmark.
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 sm:pt-9 lg:px-8">
      {movieId === null ? <MovieNotFound /> : <MovieDetailContent movieId={movieId} />}
    </div>
  );
}
