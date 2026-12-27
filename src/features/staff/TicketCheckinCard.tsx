import { formatVietnamDateTime } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import { discountedAudience, seatLabel, type AccountTicket } from '../account/services/ticketHistoryApi';

interface TicketCheckinCardProps {
  ticket: AccountTicket;
  isPaid: boolean;
  isDisabled: boolean;
  onConfirm: (ticket: AccountTicket) => void;
}

/** Một vé kèm nút xác nhận, dùng khi chỉ soát lẻ từng vé. */
export function TicketCheckinCard({ ticket, isPaid, isDisabled, onConfirm }: TicketCheckinCardProps) {
  const audience = discountedAudience(ticket);
  return (
    <article className="space-y-2 rounded-xl border border-app-border bg-app-surface p-5">
      <h3 className="font-semibold">{ticket.showtime?.movie?.title || 'Phim chưa rõ'}</h3>
      <p>{ticket.showtime?.room?.cinema?.name} · {ticket.showtime?.room?.name} · Ghế {seatLabel(ticket.seat)}</p>
      <p>{ticket.showtime?.publicStartTime ? formatVietnamDateTime(ticket.showtime.publicStartTime) : 'Chưa rõ giờ chiếu'}</p>
      {/* Vé giảm giá chưa soát: phải xem giấy tờ trước khi bấm. */}
      {audience && (
        <p className="rounded-lg bg-surface-warning-bg px-3 py-2 text-surface-warning-text">
          <strong>Vé {audience.toLowerCase()}.</strong>{' '}
          {ticket.audienceType === 'CHILD' ? 'Kiểm tra giấy tờ cho thấy khách dưới 13 tuổi.' : 'Kiểm tra thẻ học sinh, sinh viên của khách.'}{' '}
          Không đúng thì không cho vào bằng vé này.
        </p>
      )}
      <p>{ticket.isCheckedIn ? 'Đã soát' : ticket.status === 'CANCELLED' ? 'Đã hủy' : 'Chưa soát'}</p>
      <Button disabled={isDisabled || ticket.isCheckedIn || ticket.status !== 'ACTIVE' || !ticket.qrCode || !isPaid} onClick={() => onConfirm(ticket)}>
        {audience ? 'Đã xem giấy tờ, cho vào' : 'Xác nhận soát vé'}
      </Button>
    </article>
  );
}
