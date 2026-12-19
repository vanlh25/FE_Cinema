import { useEffect, useState } from 'react';
import { formatCountdown } from '../../../core/utils/formatters';

/** Đếm theo hạn server; chỉ đồng hồ render mỗi giây thay vì cả sơ đồ ghế. */
export function BookingClock({ expiredAt }: { expiredAt: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    // Không giữ timer sau khi rời bước đặt vé.
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((Date.parse(expiredAt) - now) / 1_000));
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">
      Giữ ghế còn <time className="font-mono font-tabular font-semibold">{formatCountdown(seconds)}</time>
    </span>
  );
}
