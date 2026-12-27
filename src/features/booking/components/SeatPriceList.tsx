import { SEAT_TYPE_LABELS } from '../../../core/types/seat.types';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import type { SeatTypePrice } from '../types/booking.types';

/** Giá người lớn của từng loại ghế trong phòng, để khách biết trước khi chọn. */
export function SeatPriceList({ prices }: { prices: readonly SeatTypePrice[] }) {
  return (
    <dl className="space-y-1.5 text-sm">
      {prices.map((price) => (
        <div key={price.seatType} className="flex justify-between gap-3">
          {/* Ghế đôi bán cho hai người nên phải nói rõ để khách không tưởng là giá một người. */}
          <dt className="text-app-secondary">{SEAT_TYPE_LABELS[price.seatType]}{price.seatType === 'COUPLE' && ' (2 người)'}</dt>
          <dd className="font-mono font-tabular">{formatCurrencyVnd(price.adult)}</dd>
        </div>
      ))}
    </dl>
  );
}
