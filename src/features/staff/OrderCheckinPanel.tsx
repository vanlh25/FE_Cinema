import { useState } from 'react';
import { formatVietnamDateTime } from '../../core/utils/formatters';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { discountedAudience, seatLabel, type AccountTicket } from '../account/services/ticketHistoryApi';

/** Vé còn soát được. */
const isPending = (ticket: AccountTicket) => ticket.status === 'ACTIVE' && !ticket.isCheckedIn;

interface OrderCheckinPanelProps {
  tickets: AccountTicket[];
  isPaid: boolean;
  isWorking: boolean;
  onConfirm: (ticketIds: number[], isIdChecked: boolean) => void;
}

/** Soát nhiều vé của một đơn trong một lần; bỏ chọn vé của người chưa tới. */
export function OrderCheckinPanel({ tickets, isPaid, isWorking, onConfirm }: OrderCheckinPanelProps) {
  // Lưu vé bị bỏ chọn, nên mặc định mọi vé còn lại đều được chọn.
  const [skippedIds, setSkippedIds] = useState<number[]>([]);
  const [isIdChecked, setIsIdChecked] = useState(false);
  const selected = tickets.filter((ticket) => isPending(ticket) && !skippedIds.includes(ticket.id));
  const discounted = selected.filter((ticket) => discountedAudience(ticket));
  const showtime = tickets[0]?.showtime;
  const canConfirm = isPaid && selected.length > 0 && (discounted.length === 0 || isIdChecked);
  return (
    <section aria-label="Vé trong đơn" className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <div>
        <h3 className="font-semibold">{showtime?.movie?.title ?? 'Phim chưa rõ'}</h3>
        <p className="mt-1 text-sm text-app-secondary">
          {showtime?.room?.cinema?.name} · {showtime?.room?.name}{showtime?.publicStartTime && ' · ' + formatVietnamDateTime(showtime.publicStartTime)}
        </p>
      </div>
      <ul className="divide-y divide-app-border">
        {tickets.map((ticket) => {
          const canSelect = isPending(ticket);
          return (
            <li key={ticket.id}>
              <label className="flex min-h-12 items-center gap-3 py-2">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-brand"
                  disabled={!canSelect || !isPaid || isWorking}
                  checked={canSelect && !skippedIds.includes(ticket.id)}
                  onChange={() => setSkippedIds((current) => (current.includes(ticket.id) ? current.filter((id) => id !== ticket.id) : [...current, ticket.id]))}
                />
                <span className="min-w-0 flex-1 font-semibold">
                  Ghế {seatLabel(ticket.seat)}
                  {discountedAudience(ticket) && <span className="font-normal text-surface-warning-text"> · {discountedAudience(ticket)}</span>}
                </span>
                <Badge variant={ticket.isCheckedIn ? 'success' : ticket.status === 'CANCELLED' ? 'danger' : 'neutral'}>
                  {ticket.isCheckedIn ? 'Đã soát' : ticket.status === 'CANCELLED' ? 'Đã hủy' : 'Chưa soát'}
                </Badge>
              </label>
            </li>
          );
        })}
      </ul>
      {/* Vé giảm giá phải xem giấy tờ của từng khách trước khi mở nút. */}
      {discounted.length > 0 && (
        <label className="flex items-start gap-3 rounded-lg bg-surface-warning-bg px-3 py-3 text-sm text-surface-warning-text">
          <input type="checkbox" className="mt-0.5 h-5 w-5 accent-brand" disabled={isWorking} checked={isIdChecked} onChange={(event) => setIsIdChecked(event.target.checked)} />
          Đã xem giấy tờ của ghế {discounted.map((ticket) => seatLabel(ticket.seat)).join(', ')}
        </label>
      )}
      {tickets.some(isPending) && (
        <Button isLoading={isWorking} disabled={!canConfirm} onClick={() => onConfirm(selected.map((ticket) => ticket.id), isIdChecked)}>
          Soát {selected.length} vé
        </Button>
      )}
    </section>
  );
}
