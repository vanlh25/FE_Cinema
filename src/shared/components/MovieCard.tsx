import { Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { AgeRating } from '../utils/ageRating';
import { MoviePoster } from './MoviePoster';

// Chỉ dùng các trường cần để hiển thị thẻ, không phụ thuộc vào một endpoint.
interface MovieCardProps {
  // Hai trang chuẩn hóa tên phim và poster trước khi đưa vào thẻ.
  movie: {
    id: number;
    title: string;
    posterUrl: string | null;
    genre: string | null;
    durationMinutes: number | null;
    ageRating: AgeRating | null;
    status: 'NOW_SHOWING' | 'COMING_SOON' | 'STOPPED';
    // Điểm khán giả chấm, bỏ trống khi nơi gọi không có dữ liệu.
    ratingAverage?: number | null;
  };
  // Nút đặt ở góc poster, chẳng hạn nút yêu thích.
  posterAction?: ReactNode;
  // Nội dung bổ sung của từng nơi, chẳng hạn nhãn đang chiếu trong danh sách.
  children?: ReactNode;
}

/** Thẻ phim dẫn tới trang chi tiết, phim đang chiếu có thêm nút đặt vé. */
export function MovieCard({ movie, posterAction, children }: MovieCardProps) {
  // Mọi liên kết trong thẻ đều về cùng một phim.
  const detailHref = '/movies/' + movie.id;
  return (
    <article className="flex h-full min-w-0 flex-col">
      {/* Tên phim bên dưới đã có link nên poster ẩn khỏi bàn phím để không bị đọc trùng. */}
      <div className="relative">
        <Link to={detailHref} tabIndex={-1} aria-hidden="true" className="block rounded-lg">
          <MoviePoster title={movie.title} posterUrl={movie.posterUrl} ageRating={movie.ageRating} />
        </Link>
        {posterAction && <div className="absolute bottom-2 right-2">{posterAction}</div>}
      </div>
      {/* Tên phim dài vẫn nằm trong khung lưới trên màn hình hẹp. */}
      <h3 className="mt-3 line-clamp-2 break-words text-sm font-semibold leading-snug text-app-text">
        <Link to={detailHref} className="rounded-sm hover:underline focus-visible:outline-brand">{movie.title}</Link>
      </h3>
      {/* Thời lượng đứng trước vì danh sách thể loại dài có thể bị cắt. */}
      <p className="mb-3 mt-1 line-clamp-2 text-xs text-app-secondary">
        {[movie.durationMinutes ? `${movie.durationMinutes} phút` : null, movie.genre]
          .filter(Boolean)
          .join(' · ') || 'Thông tin đang cập nhật'}
      </p>
      {movie.ratingAverage != null && (
        <p className="-mt-2 mb-3 inline-flex items-center gap-1 text-xs font-semibold">
          <Star className="h-3.5 w-3.5 fill-vip text-vip" strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Khán giả chấm </span>{movie.ratingAverage.toLocaleString('vi-VN', { minimumFractionDigits: 1 })}/5
        </p>
      )}
      {/* Đẩy phần dưới xuống đáy để các nút thẳng hàng trong lưới. */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        {children}
        {movie.status === 'NOW_SHOWING' && (
          <Link
            to={detailHref + '#lich-chieu'}
            aria-label={'Đặt vé phim ' + movie.title}
            className="inline-flex min-h-10 flex-1 items-center justify-center whitespace-nowrap rounded-lg border border-brand px-3 text-sm font-semibold text-brand-text-light transition-colors duration-150 hover:bg-brand-soft-light focus-visible:outline-brand"
          >
            Đặt vé
          </Link>
        )}
      </div>
    </article>
  );
}
