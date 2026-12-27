import { formatCurrencyVnd } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import { TicketQr } from '../account/components/TicketQr';
import { discountedAudience, seatLabel } from '../account/services/ticketHistoryApi';
import { ResendTicketsButton } from '../booking/components/ResendTicketsButton';
import { resendTickets } from '../booking/services/bookingApi';
import { ConcessionHandover } from '../staff/ConcessionHandover';
import type { PosOrder } from './posApi';

interface PosPaidOrderProps {
  booking: PosOrder;
  // Tiền thối của lần thu vừa rồi, 0 khi không phải thối.
  change: number;
  onReload: () => void;
  onDone: () => void;
}

/** Đơn đã thu tiền: in vé, giao bắp nước rồi bán tiếp. */
export function PosPaidOrder({ booking, change, onReload, onDone }: PosPaidOrderProps) {
  const tickets = booking.tickets ?? [];
  const foods = (booking.bookingConcessions ?? []).map((item) => ({ name: item.product?.name ?? 'Bắp nước', quantity: item.quantity }));
  return (
    <div className="space-y-5">
      <p role="status" className="print:hidden">Đã thanh toán. Vé đã sẵn sàng.</p>
      {change > 0 && (
        <p className="flex max-w-xl items-baseline justify-between gap-3 rounded-lg bg-surface-success-bg px-4 py-3 text-surface-success-text print:hidden">
          Tiền thối <strong className="font-mono text-xl font-tabular">{formatCurrencyVnd(change)}</strong>
        </p>
      )}
      {tickets.length === 0 && <p>Chưa tải được vé. Hãy kiểm tra lại đơn.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {tickets.map((ticket) =>
          ticket.qrCode && ticket.status === 'ACTIVE' && !ticket.isCheckedIn ? (
            <div key={ticket.id} className="space-y-1">
              {/* In kèm loại vé để người soát vé biết cần xem thẻ. */}
              <p className="font-semibold">
                Ghế {seatLabel(ticket.seat)}
                {discountedAudience(ticket) && ' · ' + discountedAudience(ticket)}
              </p>
              <TicketQr code={ticket.qrCode} seat={seatLabel(ticket.seat)} />
            </div>
          ) : (
            <p key={ticket.id}>Vé ghế {seatLabel(ticket.seat)} không còn hiệu lực.</p>
          ),
        )}
      </div>
      {/* Phần thao tác của nhân viên không nằm trên vé in. */}
      <div className="space-y-4 print:hidden">
        {foods.length > 0 && (
          <ConcessionHandover bookingId={booking.id} items={foods} deliveredAt={booking.concessionsDeliveredAt ?? null} canDeliver onChanged={onReload} />
        )}
        {booking.userId && <ResendTicketsButton onSend={() => resendTickets(booking.id)} />}
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => window.print()}>In vé</Button>
          <Button onClick={onDone}>Bán vé tiếp</Button>
        </div>
      </div>
    </div>
  );
}
