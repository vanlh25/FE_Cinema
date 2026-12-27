import { Link } from 'react-router-dom';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { MoviePoster } from '../../../shared/components/MoviePoster';
import { bookingHref } from '../../booking/services/bookingRoutes';
import type { ISuggestedMovie } from '../types/aiAdvisor.types';

interface ISuggestionCardProps {
  movie: ISuggestedMovie;
  // Chỉ tài khoản khách hàng mới vào được luồng chọn ghế
  canBook: boolean;
}

/** Thẻ phim gợi ý: bấm tên để xem phim, bấm giờ chiếu để chọn ghế. */
export function SuggestionCard({ movie, canBook }: ISuggestionCardProps) {
  return (
    <li className="flex gap-3 rounded-xl border border-app-border bg-app-surface p-3">
      {/* Poster thu nhỏ có sẵn ảnh dự phòng */}
      <div className="w-14 shrink-0">
        <MoviePoster title={movie.title} posterUrl={movie.posterUrl} ageRating={null} />
      </div>
      <div className="min-w-0 flex-1">
        {/* Tên phim dẫn tới trang chi tiết */}
        <Link to={`/movies/${movie.movieId}`} className="text-sm font-semibold text-app-text hover:text-brand-text-light focus-visible:outline-brand">
          {movie.title}
        </Link>
        <p className="mt-0.5 text-xs text-app-secondary">{movie.reason}</p>
        {/* Mỗi suất là một đường dẫn đặt vé kèm giá và ghế trống khi có */}
        {movie.showtimes.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {movie.showtimes.map((showtime) => {
              const meta = [
                showtime.price != null ? formatCurrencyVnd(showtime.price) : null,
                showtime.seatsLeft != null ? (showtime.seatsLeft > 0 ? `Còn ${showtime.seatsLeft} ghế` : 'Hết ghế') : null,
              ].filter(Boolean).join(' · ');
              return (
                <li key={showtime.showtimeId}>
                  <Link
                    to={canBook ? bookingHref('seats', showtime.showtimeId) : `/movies/${movie.movieId}`}
                    className="inline-flex min-h-9 flex-col justify-center rounded-lg border border-app-border-strong px-2.5 py-1 text-xs hover:border-brand hover:text-brand-text-light focus-visible:outline-brand"
                  >
                    <span className="font-mono font-medium tabular-nums">{formatVietnamDateTime(showtime.startTime)}</span>
                    <span className="text-app-muted">{showtime.cinemaName}</span>
                    {meta && <span className="text-[11px] text-app-secondary">{meta}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </li>
  );
}
