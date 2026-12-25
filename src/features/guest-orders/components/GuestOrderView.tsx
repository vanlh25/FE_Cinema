import type { ReactNode } from 'react';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge, type BadgeVariant } from '../../../shared/components/Badge';
import { TicketQr } from '../../account/components/TicketQr';
import { discountedAudience } from '../../account/services/ticketHistoryApi';
import { RefundList } from '../../booking/components/RefundList';
import { ResendTicketsButton } from '../../booking/components/ResendTicketsButton';
import type { ResendResult } from '../../booking/types/booking.types';
import type { GuestOrder, GuestTicket } from '../services/guestOrdersApi';

// Nhãn trạng thái đơn bằng lời dễ hiểu.
const STATUS_META: Record<GuestOrder['status'], { label: string; variant: BadgeVariant }> = {
  PAID: { label: 'Đã thanh toán', variant: 'success' },
  PENDING: { label: 'Chờ thanh toán', variant: 'warning' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
  EXPIRED: { label: 'Đã hết hạn', variant: 'neutral' },
};

/** Lý do một vé không còn mã QR. */
function closedTicketText(ticket: GuestTicket) {
  if (ticket.isCheckedIn || ticket.status === 'USED') return 'Vé đã soát';
  return ticket.status === 'CANCELLED' ? 'Vé đã hủy' : 'Vé chưa dùng được';
}

/** Đơn của khách không tài khoản: thông tin suất, từng mã QR và tình trạng hoàn tiền. */
export function GuestOrderView({ order, onResend, children }: { order: GuestOrder; onResend: () => Promise<ResendResult>; children?: ReactNode }) {
  const status = STATUS_META[order.status];
  return (
    <div className="space-y-5">
      {/* Mã QR là thứ khách cần nhất nên đứng đầu. */}
      {order.tickets.length > 0 && (
        <ul aria-label="Vé trong đơn" className="grid gap-4 sm:grid-cols-2">
          {order.tickets.map((ticket) => (
            <li key={ticket.id} className="min-w-0 space-y-2">
              <p className="text-sm font-semibold">Ghế {ticket.seatLabel}{discountedAudience(ticket) && ' · ' + discountedAudience(ticket)}</p>
              {ticket.qrCode
                ? <TicketQr key={ticket.qrCode} code={ticket.qrCode} seat={ticket.seatLabel} />
                : <p className="rounded-xl border border-app-border bg-app-subtle p-4 text-sm text-app-secondary">{closedTicketText(ticket)}</p>}
            </li>
          ))}
        </ul>
      )}
      {/* Chỉ nhắc khi còn vé giảm giá chưa dùng. */}
      {order.tickets.some((ticket) => ticket.qrCode && discountedAudience(ticket)) && (
        <p className="rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">Vé học sinh, sinh viên và trẻ em cần thẻ hoặc giấy tờ có ngày sinh khi soát vé.</p>
      )}
      <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-xl font-bold">{order.movieTitle}</h2>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-app-secondary">Mã đơn</dt><dd className="break-all font-mono font-semibold">{order.bookingCode}</dd></div>
          <div><dt className="text-app-secondary">Giờ chiếu</dt><dd className="font-semibold">{formatVietnamDateTime(order.publicStartTime)}</dd></div>
          <div><dt className="text-app-secondary">Rạp</dt><dd>{order.cinemaName} · {order.roomName}<span className="block text-xs text-app-secondary">{order.cinemaAddress}</span></dd></div>
          <div><dt className="text-app-secondary">Ghế</dt><dd className="font-semibold">{order.seatLabels ?? 'Đang cập nhật'}</dd></div>
          {order.concessions.length > 0 && <div><dt className="text-app-secondary">Bắp nước</dt><dd>{order.concessions.map((item) => item.name + ' × ' + item.quantity).join(', ')}{order.status === 'PAID' && <span className="block text-xs text-app-secondary">{order.concessionsDeliveredAt ? 'Đã nhận lúc ' + formatVietnamDateTime(order.concessionsDeliveredAt) : 'Đưa mã đơn tại quầy để nhận'}</span>}</dd></div>}
          <div><dt className="text-app-secondary">Tổng tiền</dt><dd className="font-semibold">{formatCurrencyVnd(order.totalAmount)}</dd></div>
        </dl>
        <RefundList refunds={order.refunds} />
        {/* Chỉ gửi lại khi còn vé dùng được. */}
        {order.tickets.some((ticket) => ticket.qrCode) && <ResendTicketsButton onSend={onResend} />}
        {/* Chỗ cho lựa chọn khi suất chiếu đổi giờ */}
        {children}
      </section>
    </div>
  );
}
