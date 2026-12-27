import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../core/utils/formatters';
import { resizeImage } from '../utils/imageUrl';

// Kích thước chuẩn của ảnh thu nhỏ poster trong các bảng quản trị và khung xem trước.
type PosterThumbSize = 'sm' | 'md' | 'preview';

// Props cho component ảnh thu nhỏ poster có cơ chế fallback khi thiếu ảnh hoặc URL lỗi.
interface PosterThumbnailProps {
  // Đường dẫn ảnh hiện tại (có thể null hoặc rỗng).
  src: string | null | undefined;
  // Tên phim dùng làm thuộc tính alt dễ hiểu cho trình đọc màn hình.
  title: string;
  // Kích thước hiển thị cố định để tránh nhảy bố cục (CLS).
  size?: PosterThumbSize;
  // Nhãn ngắn khi chưa có ảnh (thường chỉ hiện ở khung preview lớn).
  emptyLabel?: string;
}

// Bảng kích thước rộng x cao (px) và class tương ứng theo tỷ lệ 2:3 của poster rạp phim.
const THUMB_DIMENSIONS: Record<
  PosterThumbSize,
  { width: number; height: number; boxClass: string }
> = {
  sm: { width: 36, height: 54, boxClass: 'h-[54px] w-9 rounded-md' },
  md: { width: 40, height: 60, boxClass: 'h-[60px] w-10 rounded-md' },
  preview: { width: 112, height: 168, boxClass: 'aspect-[2/3] w-28 rounded-lg' },
};

/**
 * Ảnh poster thu nhỏ dùng chung cho các bảng Admin và khung xem trước form,
 * tự chuyển về biểu tượng thay thế nếu URL trống hoặc tải ảnh thất bại.
 */
export function PosterThumbnail({
  src,
  title,
  size = 'md',
  emptyLabel,
}: PosterThumbnailProps) {
  // Lưu URL vừa báo lỗi để tự động reset khi người dùng chọn ảnh mới khác URL đó.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  // Làm sạch khoảng trắng thừa ở hai đầu chuỗi URL.
  const cleanSrc = src?.trim() || null;
  // Lấy kích thước chuẩn khớp với biến thể kích thước đang dùng.
  const { width, height, boxClass } = THUMB_DIMENSIONS[size];
  // Chỉ render thẻ img khi có URL hợp lệ và URL đó chưa gặp lỗi tải.
  const canShowImage = Boolean(cleanSrc && cleanSrc !== failedUrl);

  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden border border-app-border bg-app-subtle',
        boxClass,
      )}
    >
      {canShowImage && cleanSrc ? (
        <img
          src={resizeImage(cleanSrc, width * 2)}
          alt={title}
          width={width}
          height={height}
          loading="lazy"
          onError={() => setFailedUrl(cleanSrc)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1.5 text-center text-app-muted">
          <ImageOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {emptyLabel && <span className="text-[11px]">{emptyLabel}</span>}
        </div>
      )}
    </div>
  );
}
