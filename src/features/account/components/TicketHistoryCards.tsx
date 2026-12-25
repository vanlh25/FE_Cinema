import { Link } from 'react-router-dom';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { discountedAudience, seatLabel, type AccountBooking, type AccountTicket, type TicketShowtime } from '../services/ticketHistoryApi';

/** Nhãn trạng thái dùng chung cho danh sách và chi tiết mỗi vé. */
export function TicketBadge({ ticket }: { ticket: AccountTicket }) {
  if (ticket.status === 'CANCELLED') return <Badge variant="danger">Đã hủy</Badge>;
  if (ticket.status === 'USED' || ticket.isCheckedIn) return <Badge>Đã soát</Badge>;
  return <Badge variant="success">Có hiệu lực</Badge>;
}

/** Hiển thị trạng thái đơn từ backend, không lấy trạng thái thanh toán từ URL. */
export function AccountBookingBadge({ booking }: { booking: AccountBooking }) {
  if (booking.status === 'PAID') return <Badge variant="success">Đã thanh toán</Badge>;
  if (booking.status === 'CANCELLED') return <Badge variant="danger">Đã hủy</Badge>;
  if (booking.status === 'EXPIRED') return <Badge>Đã hết hạn</Badge>;
  return <Badge variant="warning">Chờ thanh toán</Badge>;
}

/** Dòng thông tin suất ngắn, giữ giờ Việt Nam và không hiển thị trường thiếu. */
export function ShowtimeCaption({ showtime }: { showtime?: TicketShowtime }) {
  const title = [showtime?.room?.cinema?.name, showtime?.room?.name, showtime?.publicStartTime && formatVietnamDateTime(showtime.publicStartTime)]
    .filter(Boolean).join(' · ');
  return title ? <p className="break-words text-sm text-app-secondary">{title}</p> : null;
}

/** Thẻ vé chỉ cho thấy ghế và trạng thái; mã QR chỉ mở ở chi tiết. */
export function TicketCard({ ticket }: { ticket: AccountTicket }) {
  return (
    <article className="grid min-w-0 gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 space-y-1">
        <h2 className="break-words font-semibold">{ticket.showtime?.movie?.title ?? 'Vé xem phim'}</h2>
        <ShowtimeCaption showtime={ticket.showtime} />
        <p className="text-sm">Ghế <strong>{seatLabel(ticket.seat)}</strong>{discountedAudience(ticket) && ' · ' + discountedAudience(ticket)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <TicketBadge ticket={ticket} />
        <Link to={'/account/tickets/' + ticket.id} aria-label={'Xem vé ghế ' + seatLabel(ticket.seat)} className="inline-flex min-h-11 items-center rounded-lg border border-app-border-strong px-3 text-sm font-semibold text-brand-text-light hover:bg-app-subtle focus-visible:outline-brand">Xem vé</Link>
      </div>
    </article>
  );
}

/** Lịch sử dùng mã đơn thật, số tiền cuối cùng và link đến chi tiết đã bảo vệ. */
export function BookingHistoryCard({ booking }: { booking: AccountBooking }) {
  return (
    <article className="grid min-w-0 gap-3 rounded-xl border border-app-border bg-app-surface p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 space-y-1">
        <h2 className="break-words font-semibold">{booking.showtime?.movie?.title ?? 'Đơn đặt vé'}</h2>
        <p className="break-all font-mono text-xs text-app-muted">{booking.bookingCode}</p>
        <ShowtimeCaption showtime={booking.showtime} />
        <p className="text-sm font-semibold">{formatCurrencyVnd(Number(booking.totalAmount))}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <AccountBookingBadge booking={booking} />
        <Link to={'/account/bookings/' + booking.id} aria-label={'Xem đơn ' + booking.bookingCode} className="inline-flex min-h-11 items-center rounded-lg border border-app-border-strong px-3 text-sm font-semibold text-brand-text-light hover:bg-app-subtle focus-visible:outline-brand">Chi tiết</Link>
      </div>
    </article>
  );
}
