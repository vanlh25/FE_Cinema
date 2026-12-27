import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { AGE_RATINGS, type AgeRating } from '../utils/ageRating';
import { Badge } from './Badge';
import { resizeImage } from '../utils/imageUrl';

// Thông tin đủ để hiển thị poster, không phụ thuộc nguồn API.
interface MoviePosterProps {
  title: string;
  posterUrl: string | null;
  ageRating: AgeRating | null;
}

/** Giữ chỗ đúng tỷ lệ khi poster chưa có hoặc tải lỗi. */
export function MoviePoster({ title, posterUrl, ageRating }: MoviePosterProps) {
  // Nhớ địa chỉ ảnh lỗi để ảnh mới vẫn được thử tải.
  const [failedUrl, setFailedUrl] = useState<string>();
  // Bỏ khoảng trắng thừa trong dữ liệu cũ.
  const src = posterUrl?.trim();
  return (
    <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-app-border bg-app-subtle">
      {src && src !== failedUrl ? (
        <img
          src={resizeImage(src, 480)}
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
      {/* Nhãn độ tuổi luôn ở một chỗ, rê chuột để xem giải thích. */}
      {ageRating && (
        <Badge variant={ageRating === 'P' ? 'success' : 'brand'} size="sm" title={AGE_RATINGS[ageRating].description} className="absolute left-2 top-2">
          {ageRating}
        </Badge>
      )}
    </div>
  );
}
