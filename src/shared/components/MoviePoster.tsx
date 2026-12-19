import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { Badge } from './Badge';

// Poster dùng cùng kích thước và fallback ở danh sách, Trang chủ và chi tiết.
interface MoviePosterProps {
  // Tựa phim dùng làm mô tả ảnh.
  title: string;
  // Không render img với URL trống.
  posterUrl: string | null;
  // Chỉ hiển thị nhãn khi có giới hạn tuổi cụ thể.
  ageLimit: number | null;
}

/** Giữ chỗ đúng tỷ lệ khi poster chưa có hoặc tải lỗi. */
export function MoviePoster({ title, posterUrl, ageLimit }: MoviePosterProps) {
  // Chỉ đánh dấu URL hiện tại lỗi, không ẩn URL mới của cùng phim.
  const [failedUrl, setFailedUrl] = useState<string>();
  // Bỏ khoảng trắng thừa từ dữ liệu server.
  const src = posterUrl?.trim();
  // Render fallback cho dữ liệu thiếu và ảnh báo lỗi.
  return (
    <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-app-border bg-app-subtle">
      {src && src !== failedUrl ? (
        <img
          src={src}
          alt={'Poster phim ' + title}
          loading="lazy"
          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.03]"
          onError={() => setFailedUrl(src)}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center text-app-muted">
          <ImageOff className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-xs">Chưa có poster</span>
        </div>
      )}
      {/* Giữ nhãn độ tuổi ở một vị trí nhất quán trên poster. */}
      {ageLimit !== null && ageLimit > 0 && (
        <Badge variant="brand" size="sm" className="absolute left-2 top-2">T{ageLimit}</Badge>
      )}
    </div>
  );
}
