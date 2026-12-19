import { ImageOff } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge } from './Badge';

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
  // Nội dung bổ sung của từng nơi, chẳng hạn nhãn đang chiếu trong danh sách.
  children?: ReactNode;
}

/** Hiển thị dữ liệu phim trong thẻ tĩnh, không giả lập liên kết chi tiết. */
export function MovieCard({ movie, children }: MovieCardProps) {
  // Ghi nhận URL lỗi để poster mới của cùng phim vẫn có thể tải.
  const [failedPosterUrl, setFailedPosterUrl] = useState<string>();
  // Loại URL trống hoặc chỉ có khoảng trắng trước khi tạo thẻ img.
  const posterUrl = movie.posterUrl?.trim();
  // Chỉ render ảnh nếu URL hiện tại chưa báo lỗi.
  const shouldShowImage = posterUrl && failedPosterUrl !== posterUrl;

  // Giữ nguyên tỷ lệ 2:3 ở cả Trang chủ và Danh sách phim.
  return (
    <article className="min-w-0">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-app-border bg-app-subtle">
        {/* Thay ảnh lỗi bằng vùng giữ chỗ có cùng kích thước. */}
        {shouldShowImage ? (
          <img
            src={posterUrl}
            alt={`Poster phim ${movie.title}`}
            loading="lazy"
            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.03]"
            onError={() => setFailedPosterUrl(posterUrl)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center text-app-muted">
            <ImageOff className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-xs">Chưa có poster</span>
          </div>
        )}
        {/* Chỉ hiển thị giới hạn độ tuổi có giá trị thực. */}
        {movie.ageLimit !== null && movie.ageLimit > 0 && (
          <Badge variant="brand" size="sm" className="absolute left-2 top-2">
            T{movie.ageLimit}
          </Badge>
        )}
      </div>
      {/* Tên phim dài vẫn nằm trong khung lưới trên màn hình hẹp. */}
      <h3 className="mt-3 line-clamp-2 break-words text-sm font-semibold leading-snug text-app-text">
        {movie.title}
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
