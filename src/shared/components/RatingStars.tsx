import { Star } from 'lucide-react';
import { cn } from '../../core/utils/formatters';

// Thang điểm 5 sao dùng ở mọi nơi.
export const STAR_VALUES = [1, 2, 3, 4, 5] as const;

/** Hàng sao chỉ để xem; người dùng trình đọc màn hình nghe được số điểm. */
export function RatingStars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={rating.toLocaleString('vi-VN') + ' trên 5 sao'} className={cn('inline-flex gap-0.5', className)}>
      {STAR_VALUES.map((value) => (
        // Làm tròn tới sao gần nhất, số lẻ đã được ghi bằng chữ bên cạnh.
        <Star key={value} className={cn('h-4 w-4', value <= Math.round(rating) ? 'fill-vip text-vip' : 'text-app-border-strong')} strokeWidth={1.75} aria-hidden="true" />
      ))}
    </span>
  );
}
