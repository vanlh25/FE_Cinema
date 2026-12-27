import { useCallback, useMemo, useRef, useState } from 'react';
import { formatVietnamDateTime } from '../../core/utils/formatters';
import { formatCurrencyVnd } from '../../core/utils/formatters';
import { SeatMap } from '../booking/components/SeatMap';
import { SeatPriceList } from '../booking/components/SeatPriceList';
import { findSingleSeatGaps } from '../booking/services/seatGap';
import { sumSeatPrices } from '../booking/services/seatPricing';
import { BookingClock } from '../booking/components/BookingClock';
import type { BookingSeatsState } from '../booking/hooks/useBookingSeats';
import { releaseBookingSeats } from '../booking/services/bookingApi';
import { MAX_BOOKING_SEATS } from '../booking/types/booking.types';
import { getLateMinutes, isCounterSaleOpen } from './counterSale';
import { holdStaffSeats } from './posApi';

/** Giữ ghế dưới danh tính nhân viên; không chuyển quyền giữ sang khách. */
export function PosSeats({
  state,
  onNext,
  onChangeShowtime,
}: {
  state: BookingSeatsState;
  onNext: () => void;
  onChangeShowtime: () => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const showtime = state.showtime.data;
  const availability = state.availability.data;
  const held = state.activeHold?.seatIds ?? [];
  const unavailable = useMemo(
    () =>
      new Set([
        ...(availability?.heldSeatIds ?? []),
        ...(availability?.bookedSeatIds ?? []),
      ]),
    [availability],
  );
  const picked = selected.filter((id) => !unavailable.has(id));
  const toggleSeat = useCallback(
    (id: number) => {
      setSelected((current) => {
        if (current.includes(id))
          return current.filter((value) => value !== id);
        const available = current.filter((value) => !unavailable.has(value));
        return available.length < MAX_BOOKING_SEATS
          ? [...available, id]
          : available;
      });
    },
    [unavailable],
  );

  async function hold() {
    if (!showtime || pending.current || !picked.length) return;
    pending.current = true;
    setIsWorking(true);
    setError('');
    try {
      const reservation = await holdStaffSeats(showtime.id, picked);
      await state.setReservation(reservation);
      onNext();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể giữ ghế.');
      state.resync();
    } finally {
      pending.current = false;
      setIsWorking(false);
    }
  }

  async function releaseSelection(shouldChangeShowtime: boolean) {
    if (!showtime || pending.current) return;
    pending.current = true;
    setIsWorking(true);
    try {
      if (held.length) await releaseBookingSeats(showtime.id, held);
      await state.setReservation({ seatIds: [], expiredAt: null });
      setSelected([]);
      state.resync();
      if (shouldChangeShowtime) onChangeShowtime();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể nhả ghế.');
      state.resync();
    } finally {
      pending.current = false;
      setIsWorking(false);
    }
  }

  if (
    state.showtime.isPending ||
    state.reservation.isPending ||
    state.availability.isPending
  )
    return <p role="status">Đang tải sơ đồ ghế…</p>;
  if (
    !showtime ||
    !availability ||
    state.reservation.isError ||
    state.availability.isError
  )
    return (
      <div role="alert">
        Không thể tải sơ đồ ghế.{' '}
        <button
          onClick={() => {
            void state.showtime.refetch();
            state.resync();
          }}
        >
          Thử lại
        </button>
      </div>
    );
  // Chưa cài giá thì không bán được, báo trước khi nhân viên giữ ghế.
  const isOpen =
    showtime.pricePerSeat !== null &&
    (showtime.status === 'ACTIVE' || showtime.status === 'SCHEDULED') &&
    isCounterSaleOpen(showtime.publicStartTime);
  // Tại quầy chỉ nhắc, nhân viên vẫn bán được khi khách có lý do.
  const gaps = held.length ? [] : findSingleSeatGaps(showtime.seats, unavailable, picked);
  const seatIds = held.length ? held : picked;
  // Suất đã bắt đầu vẫn bán được một lúc, nhắc để nhân viên báo khách.
  const lateMinutes = getLateMinutes(showtime.publicStartTime);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{showtime.movie.title}</h2>
          <p>
            {showtime.room.name} ·{' '}
            {formatVietnamDateTime(showtime.publicStartTime)}
          </p>
        </div>
        {state.activeHold?.expiredAt && (
          <BookingClock expiredAt={state.activeHold.expiredAt} />
        )}
      </div>
      {isOpen && lateMinutes > 0 && (
        <p role="status" className="rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">
          Suất đã bắt đầu {lateMinutes} phút. Hãy báo khách trước khi bán.
        </p>
      )}
      {!isOpen ? (
        <p>{showtime.pricePerSeat === null ? 'Chưa cài giá vé cho loại phòng và ngày này. Hãy báo quản lý.' : 'Suất chiếu không còn mở bán.'}</p>
      ) : showtime.seats.length === 0 ? (
        <p>Chưa có sơ đồ ghế cho suất chiếu này.</p>
      ) : (
        <SeatMap
          showtime={showtime}
          availability={availability}
          ownSeats={held}
          selected={picked}
          isLocked={isWorking || held.length > 0}
          onToggle={toggleSeat}
        />
      )}
      {isOpen && (
        <div className="max-w-sm space-y-2 rounded-xl border border-app-border bg-app-surface p-4">
          <SeatPriceList prices={showtime.seatPrices} />
          <p className="flex justify-between gap-3 border-t border-app-border pt-2">
            Tạm tính {seatIds.length} ghế <strong className="font-mono font-tabular">{formatCurrencyVnd(sumSeatPrices(showtime, seatIds))}</strong>
          </p>
        </div>
      )}
      {gaps.length > 0 && (
        <p role="status" className="rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">
          Ghế {gaps.join(', ')} sẽ bị để trống một mình. Nên gợi ý khách chọn sát vào, bạn vẫn bán được nếu cần.
        </p>
      )}
      <p>
        {state.isConnected
          ? 'Ghế cập nhật trực tiếp'
          : 'Đang kiểm tra ghế định kỳ'}
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isWorking}
          onClick={() => void releaseSelection(true)}
          className="rounded-lg border border-app-border-strong px-4 py-2"
        >
          Đổi suất
        </button>
        {held.length > 0 && (
          <button
            type="button"
            disabled={isWorking}
            onClick={() => void releaseSelection(false)}
            className="rounded-lg border border-app-border-strong px-4 py-2"
          >
            Chọn lại ghế
          </button>
        )}
        <button
          type="button"
          disabled={!isOpen || isWorking || (!held.length && !picked.length)}
          onClick={() => (held.length ? onNext() : void hold())}
          className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50"
        >
          {held.length ? 'Tiếp tục' : 'Giữ ghế'}
        </button>
      </div>
    </section>
  );
}
