import { AUDIENCE_LABELS, SEAT_TYPE_LABELS, type AudienceType } from '../../../core/types/seat.types';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { seatPrice, type AudienceBySeat } from '../services/seatPricing';
import type { BookingShowtime } from '../types/booking.types';

// Thứ tự lựa chọn trong ô chọn loại vé.
const AUDIENCES: readonly AudienceType[] = ['ADULT', 'STUDENT', 'CHILD'];

interface TicketTypeSectionProps {
  showtime: BookingShowtime;
  seatIds: readonly number[];
  audiences: AudienceBySeat;
  isDisabled: boolean;
  onChange: (seatId: number, audience: AudienceType) => void;
}

/** Chọn loại vé cho từng ghế, dùng chung cho khách đặt online và quầy vé. */
export function TicketTypeSection({ showtime, seatIds, audiences, isDisabled, onChange }: TicketTypeSectionProps) {
  const seats = showtime.seats.filter((seat) => seatIds.includes(seat.seatId));
  // Có vé giảm giá thì nhắc mang giấy tờ ngay tại chỗ chọn.
  const needsId = seatIds.some((seatId) => (audiences[seatId] ?? 'ADULT') !== 'ADULT');
  return (
    <section aria-labelledby="ticket-type-heading" className="min-w-0 space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
      <h2 id="ticket-type-heading" className="text-xl font-semibold">Loại vé</h2>
      <ul className="divide-y divide-app-border">
        {seats.map((seat) => {
          const name = seat.row + seat.column;
          const audience = audiences[seat.seatId] ?? 'ADULT';
          // Loại vé không có giá là loại không bán cho ghế hoặc phim này.
          const options = AUDIENCES.filter((item) => seatPrice(showtime, seat.seatId, item) !== null);
          return (
            <li key={seat.seatId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold">Ghế {name}</p>
                <p className="text-xs text-app-secondary">{SEAT_TYPE_LABELS[seat.seatType]}</p>
              </div>
              <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                {options.length > 1 ? (
                  <select
                    aria-label={'Loại vé ghế ' + name}
                    value={audience}
                    disabled={isDisabled}
                    onChange={(event) => {
                      // Tìm lại trong danh sách để giữ đúng kiểu, không ép kiểu chuỗi từ DOM.
                      const next = options.find((item) => item === event.target.value);
                      if (next) onChange(seat.seatId, next);
                    }}
                    className="min-h-11 rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm focus-visible:outline-brand"
                  >
                    {options.map((item) => <option key={item} value={item}>{AUDIENCE_LABELS[item]}</option>)}
                  </select>
                ) : <span className="text-sm text-app-secondary">Vé 2 người</span>}
                <span className="w-24 text-right font-mono text-sm font-semibold font-tabular">{formatCurrencyVnd(seatPrice(showtime, seat.seatId, audience) ?? 0)}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {needsId && (
        <p role="status" className="rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">
          Nhớ mang thẻ học sinh, sinh viên hoặc giấy tờ có ngày sinh của trẻ dưới 13 tuổi. Nhân viên sẽ kiểm tra khi soát vé; không có giấy tờ thì vé này không vào được phòng chiếu.
        </p>
      )}
    </section>
  );
}
