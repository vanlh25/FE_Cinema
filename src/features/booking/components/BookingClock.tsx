import { useEffect, useState } from 'react';
import { formatCountdown } from '../../../core/utils/formatters';

// Mốc hết hạn có thể là chuỗi ISO hoặc mili-giây đã chỉnh theo giờ máy chủ.
interface BookingClockProps {
  expiredAt: string | number;
  label?: string;
}

/** Đếm theo hạn server; chỉ đồng hồ render mỗi giây thay vì cả trang. */
export function BookingClock({ expiredAt, label = 'Giữ ghế còn' }: BookingClockProps) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    // Không giữ timer sau khi rời bước đặt vé.
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);
  // Dữ liệu cũ thiếu hạn thì không hiện đồng hồ sai.
  const deadline = new Date(expiredAt).getTime();
  if (!Number.isFinite(deadline)) return null;
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1_000));
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">
      {label} <time className="font-mono font-tabular font-semibold">{formatCountdown(seconds)}</time>
    </span>
  );
}
