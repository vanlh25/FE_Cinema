import { Link } from 'react-router-dom';
import { cn, formatCurrencyVnd, formatVietnamTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { bookingHref } from '../../booking/services/bookingRoutes';
import type { PublicShowtime } from '../types/showtimes.types';

// Từ mức này trở xuống thì nhấn mạnh số ghế để khách biết sắp hết.
const FEW_SEATS_THRESHOLD = 10;

/** Lý do không đặt được suất này, hoặc null khi còn bán. */
function closedReason(showtime: PublicShowtime) {
  // Suất đã bắt đầu vẫn hiện để khách biết phim có chiếu trong ngày.
  if (Date.parse(showtime.publicStartTime) <= Date.now()) return 'Đã qua giờ';
  // Rạp chưa công bố giá thì chưa bán.
  if (showtime.price === null) return 'Chưa mở bán';
  if (showtime.seatsLeft === 0) return 'Hết vé';
  return null;
}

/** Một suất chiếu: giờ bắt đầu, giờ kết thúc, giá vé và số ghế còn. */
export function ShowtimeSlot({ showtime }: { showtime: PublicShowtime }) {
  const reason = closedReason(showtime);
  const startTime = formatVietnamTime(showtime.publicStartTime);
  // Nội dung giống nhau giữa ô bấm được và ô đã đóng.
  const content = (
    <>
      <span className="flex items-baseline gap-1.5 font-mono font-tabular">
        <time dateTime={showtime.publicStartTime} className="text-base font-semibold">{startTime}</time>
        <span className="text-xs">đến {formatVietnamTime(showtime.movieEndTime)}</span>
      </span>
      {showtime.room?.name && <span className="max-w-full break-words text-xs text-app-secondary">{showtime.room.name}</span>}
      {reason ? (
        <span className="text-xs">{reason}</span>
      ) : (
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-app-secondary">
          <span className="font-semibold text-app-text">
            {/* Phòng có nhiều loại ghế thì đây là giá thấp nhất. */}
            {(showtime.maxPrice ?? 0) > (showtime.price ?? 0) && 'Từ '}
            <span className="font-mono font-tabular">{formatCurrencyVnd(showtime.price ?? 0)}</span>
          </span>
          <span className={cn(showtime.seatsLeft <= FEW_SEATS_THRESHOLD && 'font-semibold text-surface-warning-text')}>Còn {showtime.seatsLeft} ghế</span>
        </span>
      )}
      {/* Suất trước ngày khởi chiếu cần thấy ngay khi chọn giờ. */}
      {showtime.isEarlyScreening && <Badge variant="info" size="sm">Chiếu sớm</Badge>}
    </>
  );
  // Kích thước chung để các ô thẳng hàng.
  const boxClass = 'flex h-full min-h-20 w-40 max-w-full flex-col items-start justify-center gap-1 rounded-lg border px-3 py-2';
  if (reason) return <div className={cn(boxClass, 'border-app-border bg-app-subtle text-app-muted')}>{content}</div>;
  return (
    <Link
      to={bookingHref('seats', showtime.id)}
      aria-label={'Chọn ghế lúc ' + startTime + (showtime.room?.name ? ', ' + showtime.room.name : '') + ', còn ' + showtime.seatsLeft + ' ghế' + (showtime.isEarlyScreening ? ', chiếu sớm' : '')}
      className={cn(boxClass, 'border-app-border-strong bg-app-surface text-app-text transition-colors duration-150 hover:border-brand hover:bg-brand-soft-light focus-visible:outline-brand')}
    >
      {content}
    </Link>
  );
}
