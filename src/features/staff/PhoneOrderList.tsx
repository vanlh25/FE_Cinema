import { formatVietnamDateTime } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import type { PhoneOrder } from './staffApi';

// Các đơn tìm được và thao tác mở một đơn.
interface PhoneOrderListProps {
  orders: PhoneOrder[];
  isDisabled: boolean;
  onSelect: (bookingCode: string) => void;
}

/** Danh sách đơn sắp chiếu của một số điện thoại, để nhân viên chọn đúng đơn. */
export function PhoneOrderList({ orders, isDisabled, onSelect }: PhoneOrderListProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Chọn đơn của khách</h2>
      <ul className="divide-y divide-app-border rounded-xl border border-app-border bg-app-surface">
        {orders.map((order) => (
          <li key={order.bookingCode} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{order.customerName} · {order.movieTitle}</p>
              <p className="mt-1 text-app-secondary">{formatVietnamDateTime(order.publicStartTime)} · Ghế {order.seatLabels ?? 'chưa rõ'}</p>
              <p className="mt-1 break-all font-mono text-xs text-app-muted">{order.bookingCode}</p>
            </div>
            <Button variant="outline" disabled={isDisabled} aria-label={'Mở đơn ' + order.bookingCode} onClick={() => onSelect(order.bookingCode)}>Mở đơn</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
