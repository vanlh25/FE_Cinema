import { Clock, X } from 'lucide-react';
import { memo, useMemo } from 'react';
import { ESeatDisplayState } from '../../../core/types/seat.types';
import { cn } from '../../../core/utils/formatters';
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
};
const labels = {
  STANDARD: 'Ghế thường', VIP: 'Ghế VIP', COUPLE: 'Ghế đôi',
  SELECTED: 'Đã chọn', HELD: 'Đang có người giữ', SOLD: 'Không khả dụng',
};

// Giá trị đơn lẻ và callback ổn định để ghế khác không render theo mỗi thao tác.
interface SeatTileProps {
  seat: BookingSeat;
  state: ESeatDisplayState;
  span: number;
  isLocked: boolean;
  onToggle: (id: number) => void;
}

const SeatTile = memo(function SeatTile({ seat, state, span, isLocked, onToggle }: SeatTileProps) {
  // Ngăn ghế đã đặt, đang bị giữ và sơ đồ đã xác nhận trở thành nút hoạt động.
  const isUnavailable = state === ESeatDisplayState.HELD || state === ESeatDisplayState.SOLD;
  const label = seat.row + seat.column;
  return (
    <button
      type="button"
      aria-label={label + ' — ' + labels[state]}
      aria-pressed={state === ESeatDisplayState.SELECTED}
      disabled={isLocked || isUnavailable}
      onClick={() => onToggle(seat.seatId)}
      style={{ gridColumn: String((seat.column - 1) * span + 1) + ' / span ' + span }}
      className={cn('relative flex min-h-11 items-center justify-center gap-1 rounded-t-lg rounded-b-[4px] border px-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed', styles[state])}
    >
      {state === ESeatDisplayState.HELD && <Clock aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />}
      {state === ESeatDisplayState.SOLD && <X aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />}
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

/** Sơ đồ gốc của phòng, giữ khoảng trống trong hàng và mở rộng ghế đôi. */
export function SeatMap({ showtime, availability, ownSeats, selected, isLocked, onToggle }: SeatMapProps) {
  // Gom hàng và giữ đúng cột kể cả khi một số vị trí không có ghế.
  const { rows, maxColumn } = useMemo(() => {
    const rows = new Map<string, BookingSeat[]>();
    let maxColumn = 1;
    for (const seat of showtime.seats) {
      const row = rows.get(seat.row) ?? [];
      row.push(seat);
      rows.set(seat.row, row);
      maxColumn = Math.max(maxColumn, seat.column);
    }
    return { rows, maxColumn };
  }, [showtime.seats]);
  // Ghế đôi trong dữ liệu hiện hành là loại ghế của toàn bộ phòng.
  const span = showtime.roomType === 'couple' ? 2 : 1;
  // Tra cứu tập ID O(1) khi render cả sơ đồ.
  const held = new Set(availability.heldSeatIds);
  const sold = new Set(availability.bookedSeatIds);
  const mine = new Set(ownSeats);
  const chosen = new Set(selected);

  function getState(seat: BookingSeat) {
    // Trạng thái mới từ server thắng bản nháp và bảo trì luôn không khả dụng.
    if (seat.isMaintenance || sold.has(seat.seatId)) return ESeatDisplayState.SOLD;
    if (mine.has(seat.seatId)) return ESeatDisplayState.SELECTED;
    if (held.has(seat.seatId)) return ESeatDisplayState.HELD;
    if (chosen.has(seat.seatId)) return ESeatDisplayState.SELECTED;
    if (seat.isCouple) return ESeatDisplayState.COUPLE;
    return showtime.roomType === 'vip' ? ESeatDisplayState.VIP : ESeatDisplayState.STANDARD;
  }

  return (
    <section data-surface="theater" aria-label="Sơ đồ ghế" className="min-w-0 rounded-xl bg-theater-bg p-4 text-theater-text sm:p-6">
      <div role="region" tabIndex={0} aria-label="Cuộn sơ đồ ghế" className="overflow-x-auto rounded-md pb-3 focus-visible:outline-brand">
        <div className="mx-auto w-max min-w-full space-y-2 px-2">
          {/* Dùng hình học đơn giản để người xem định hướng về phía màn hình. */}
          <div className="mx-auto mb-6 max-w-lg border-t-2 border-theater-muted pt-2 text-center text-xs font-medium uppercase tracking-widest text-theater-secondary">Màn hình</div>
          {[...rows].map(([row, seats]) => (
            <div key={row} className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(' + maxColumn * span + ', minmax(44px, 1fr))' }}>
              {seats.map((seat) => <SeatTile key={seat.seatId} seat={seat} state={getState(seat)} span={span} isLocked={isLocked} onToggle={onToggle} />)}
            </div>
          ))}
        </div>
      </div>
      <SeatLegend className="mt-4 border-t border-theater-border pt-4" />
    </section>
  );
}
