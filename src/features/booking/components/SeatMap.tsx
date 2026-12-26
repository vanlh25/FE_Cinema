import { Clock, X } from 'lucide-react';
import { memo, useMemo } from 'react';
import { ESeatDisplayState } from '../../../core/types/seat.types';
import { cn } from '../../../core/utils/formatters';
import { buildSeatGrid, seatGridColumn } from '../../../shared/utils/seatGrid';
import { SeatLegend } from '../../../shared/components/SeatLegend';
import type { BookingSeat, BookingShowtime, SeatAvailability } from '../types/booking.types';

// Từng lớp màu trùng với SeatLegend; màu không phải chỉ dấu duy nhất.
const styles = {
  STANDARD: 'border-seat-standard-border bg-seat-standard-fill text-seat-standard-text hover:bg-seat-standard-hover-fill',
  VIP: 'border-seat-vip-border bg-seat-vip-fill text-seat-vip-text hover:bg-seat-vip-hover-fill after:absolute after:bottom-1 after:h-0.5 after:w-3 after:rounded-full after:bg-vip',
  COUPLE: 'border-seat-couple-border bg-seat-couple-fill text-seat-couple-text hover:bg-seat-couple-hover-fill',
  SELECTED: 'border-seat-selected-border bg-seat-selected-fill text-seat-selected-text',
  HELD: 'border-dashed border-seat-held-border bg-seat-held-fill text-seat-held-text',
  SOLD: 'border-seat-sold-border bg-seat-sold-fill text-seat-sold-text',
  MAINTENANCE: 'border-[var(--seat-maintenance-border)] bg-[var(--seat-maintenance-fill)] text-[var(--seat-maintenance-text)]',
};
const labels = {
  STANDARD: 'Ghế thường', VIP: 'Ghế VIP', COUPLE: 'Ghế đôi',
  SELECTED: 'Đã chọn', HELD: 'Đang có người giữ', SOLD: 'Đã bán', MAINTENANCE: 'Đang bảo trì',
};

// Giá trị đơn lẻ và callback ổn định để ghế khác không render theo mỗi thao tác.
interface SeatTileProps {
  seat: BookingSeat;
  state: ESeatDisplayState;
  isLocked: boolean;
  onToggle: (id: number) => void;
}

const SeatTile = memo(function SeatTile({ seat, state, isLocked, onToggle }: SeatTileProps) {
  // Ngăn ghế đã đặt, đang bị giữ, bảo trì và sơ đồ đã xác nhận trở thành nút hoạt động.
  const isUnavailable =
    state === ESeatDisplayState.HELD ||
    state === ESeatDisplayState.SOLD ||
    state === ESeatDisplayState.MAINTENANCE;
  const label = seat.row + seat.column;
  return (
    <button
      type="button"
      aria-label={label + ' — ' + labels[state]}
      aria-pressed={state === ESeatDisplayState.SELECTED}
      disabled={isLocked || isUnavailable}
      onClick={() => onToggle(seat.seatId)}
      style={{ gridColumn: seatGridColumn(seat) }}
      className={cn('relative flex min-h-11 items-center justify-center gap-1 rounded-t-lg rounded-b-[4px] border px-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed', styles[state])}
    >
      {state === ESeatDisplayState.HELD && <Clock aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />}
      {(state === ESeatDisplayState.SOLD || state === ESeatDisplayState.MAINTENANCE) && (
        <X aria-hidden="true" className="h-3 w-3" strokeWidth={2} />
      )}
      {label}
    </button>
  );
});

interface SeatMapProps {
  showtime: BookingShowtime;
  availability: SeatAvailability;
  ownSeats: readonly number[];
  selected: readonly number[];
  isLocked: boolean;
  onToggle: (id: number) => void;
}

/** Sơ đồ gốc của phòng, chừa trống lối đi và mở rộng ghế đôi. */
export function SeatMap({ showtime, availability, ownSeats, selected, isLocked, onToggle }: SeatMapProps) {
  // Chỉ xếp lại khi danh sách ghế đổi, không xếp theo từng lần chọn.
  const { rows, template } = useMemo(
    () => buildSeatGrid(showtime.seats, { seat: 'minmax(44px, 1fr)', aisle: 'minmax(20px, 0.5fr)' }),
    [showtime.seats],
  );
  // Tra cứu tập ID O(1) khi render cả sơ đồ.
  const held = new Set(availability.heldSeatIds);
  const sold = new Set(availability.bookedSeatIds);
  const mine = new Set(ownSeats);
  const chosen = new Set(selected);

  function getState(seat: BookingSeat) {
    // Tách riêng ghế bảo trì khỏi ghế đã bán để khách không nhầm lẫn.
    if (seat.isMaintenance) return ESeatDisplayState.MAINTENANCE;
    if (sold.has(seat.seatId)) return ESeatDisplayState.SOLD;
    if (mine.has(seat.seatId)) return ESeatDisplayState.SELECTED;
    if (held.has(seat.seatId)) return ESeatDisplayState.HELD;
    if (chosen.has(seat.seatId)) return ESeatDisplayState.SELECTED;
    // Mỗi ghế có loại riêng, một phòng có thể có cả ba loại.
    return ESeatDisplayState[seat.seatType];
  }

  return (
    <section data-surface="theater" aria-label="Sơ đồ ghế" className="min-w-0 rounded-xl bg-theater-bg p-4 text-theater-text sm:p-6">
      <div role="region" tabIndex={0} aria-label="Cuộn sơ đồ ghế" className="overflow-x-auto rounded-md pb-3 focus-visible:outline-brand">
        <div className="mx-auto w-max min-w-full space-y-2 px-2">
          {/* Dùng hình học đơn giản để người xem định hướng về phía màn hình. */}
          <div className="mx-auto mb-6 max-w-lg border-t-2 border-theater-muted pt-2 text-center text-xs font-medium uppercase tracking-widest text-theater-secondary">Màn hình</div>
          {rows.map((row) => (
            // Hàng không có ghế là lối đi ngang nên vẫn chừa chiều cao.
            <div key={row.gridRow} className="grid min-h-6 gap-1.5" style={{ gridTemplateColumns: template }}>
              {row.seats.map((seat) => <SeatTile key={seat.seatId} seat={seat} state={getState(seat)} isLocked={isLocked} onToggle={onToggle} />)}
            </div>
          ))}
        </div>
      </div>
      <SeatLegend className="mt-4 border-t border-theater-border pt-4" />
    </section>
  );
}
