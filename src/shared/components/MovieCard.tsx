import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MoviePoster } from './MoviePoster';

// Chỉ dùng các trường cần để hiển thị thẻ, không phụ thuộc vào một endpoint.
interface MovieCardProps {
  // Hai trang chuẩn hóa tên phim và poster trước khi đưa vào thẻ.
  movie: {
    title: string;
    posterUrl: string | null;
    genre: string | null;
    durationMinutes: number | null;
    ageLimit: number | null;
  };
  // Một số nơi như danh sách có thể mở trang chi tiết thật.
  detailHref?: string;
  // Nội dung bổ sung của từng nơi, chẳng hạn nhãn đang chiếu trong danh sách.
  children?: ReactNode;
}

/** Hiển thị thẻ phim, chỉ liên kết khi màn gọi cung cấp đích. */
export function MovieCard({ movie, detailHref, children }: MovieCardProps) {
  // Giữ nguyên tỷ lệ 2:3 ở cả Trang chủ và Danh sách phim.
  return (
    <article className="min-w-0">
      {/* Poster cũng bấm được để vào trang chi tiết; tên phim bên dưới đã có link nên ẩn khỏi bàn phím để không bị đọc trùng. */}
      {detailHref ? (
        <Link to={detailHref} tabIndex={-1} aria-hidden="true" className="block rounded-lg">
          <MoviePoster title={movie.title} posterUrl={movie.posterUrl} ageLimit={movie.ageLimit} />
        </Link>
      ) : (
        <MoviePoster title={movie.title} posterUrl={movie.posterUrl} ageLimit={movie.ageLimit} />
      )}
      {/* Tên phim dài vẫn nằm trong khung lưới trên màn hình hẹp. */}
      <h3 className="mt-3 line-clamp-2 break-words text-sm font-semibold leading-snug text-app-text">
        {detailHref ? <Link to={detailHref} className="rounded-sm hover:underline focus-visible:outline-brand">{movie.title}</Link> : movie.title}
      </h3>
      {/* Không hiện dấu ngăn cách cho trường thể loại hoặc thời lượng còn thiếu. */}
      <p className="mt-1 line-clamp-1 text-xs text-app-secondary">
        {[movie.genre, movie.durationMinutes ? `${movie.durationMinutes} phút` : null]
          .filter(Boolean)
          .join(' · ') || 'Thông tin đang cập nhật'}
      </p>
      {/* Cho phép danh sách phim thêm trạng thái mà không làm đổi thẻ Trang chủ. */}
      {children}
    </article>
  );
}
