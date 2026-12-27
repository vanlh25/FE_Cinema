import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { ShowtimeCaption, TicketBadge } from '../components/TicketHistoryCards';
import { TicketQr } from '../components/TicketQr';
import { isAccountResourceMissing } from '../services/accountApi';
import { discountedAudience, loadTicket, seatLabel } from '../services/ticketHistoryApi';

const backToTickets = <Link to="/account/tickets" className="font-semibold text-brand-text-light">Về vé điện tử</Link>;

/** Đọc chi tiết chính thức, không dùng QR đã lưu từ cache danh sách. */
function TicketDetail({ ticketId, userId }: { ticketId: number; userId: number }) {
  const result = useQuery({
    queryKey: ['customer-ticket', userId, ticketId],
    queryFn: ({ signal }) => loadTicket(ticketId, signal),
    // Khi mở lại vé, xác minh trạng thái soát/hủy trước khi người dùng đưa QR vào cổng.
    staleTime: 0,
    gcTime: 0,
  });
  if (result.isPending || (!result.isError && result.isFetching)) return <PageLoader label="Đang xác minh vé…" />;
  if (isAccountResourceMissing(result.error)) return <EmptyState title="Không tìm thấy vé trong tài khoản này" action={backToTickets} />;
  if (result.isError) return <ErrorState title="Không thể tải thông tin vé" message="Vui lòng kiểm tra kết nối và thử lại." onRetry={() => void result.refetch()} />;
  const ticket = result.data;
  const seat = seatLabel(ticket.seat);
  // Vé giảm giá phải kèm giấy tờ khi vào phòng chiếu.
  const audience = discountedAudience(ticket);
  // Không hiển thị lại mã của vé đã dùng, đã hủy hoặc chưa được thanh toán.
  const code = ticket.status === 'ACTIVE' && !ticket.isCheckedIn && ticket.booking?.status === 'PAID' ? ticket.qrCode : null;
  return (
    <div className="space-y-4">
      {backToTickets}
      <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="min-w-0 break-words text-2xl font-bold">{ticket.showtime?.movie?.title ?? 'Chi tiết vé'}</h1>
          <TicketBadge ticket={ticket} />
        </div>
        <ShowtimeCaption showtime={ticket.showtime} />
        <dl className="grid gap-3 border-t border-app-border pt-4 text-sm sm:grid-cols-3">
          <div><dt className="text-app-secondary">Ghế</dt><dd className="font-semibold">{seat}</dd></div>
          <div><dt className="text-app-secondary">Loại vé</dt><dd>{audience ?? 'Người lớn'}</dd></div>
          <div><dt className="text-app-secondary">Giá vé</dt><dd>{formatCurrencyVnd(Number(ticket.price))}</dd></div>
          {ticket.checkedInAt && <div><dt className="text-app-secondary">Đã soát lúc</dt><dd>{formatVietnamDateTime(ticket.checkedInAt)}</dd></div>}
        </dl>
        {audience && code && <p className="rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">Hãy mang theo thẻ hoặc giấy tờ có ngày sinh, nhân viên sẽ kiểm tra khi soát vé.</p>}
        <Link to={'/account/bookings/' + ticket.bookingId} className="inline-flex min-h-10 items-center rounded-sm text-sm font-semibold text-brand-text-light focus-visible:outline-brand">
          Xem đơn {ticket.booking?.bookingCode ?? 'đặt vé'}
        </Link>
      </section>
      {code ? <TicketQr key={code} code={code} seat={seat} /> : (
        <p className="text-sm text-app-secondary">{ticket.status === 'ACTIVE' && !ticket.isCheckedIn ? 'Vé này chưa có mã QR khả dụng.' : 'Vé này không còn dùng để soát vé.'}</p>
      )}
    </div>
  );
}

/** Kiểm tra ID trước khi mở truy vấn vé. */
export default function TicketDetailPage() {
  const { ticketId } = useParams();
  const { user } = useAuth();
  const id = parsePublicId(ticketId);
  return user && id !== null ? <TicketDetail userId={user.id} ticketId={id} /> : <EmptyState title="Mã vé không hợp lệ" action={backToTickets} />;
}
