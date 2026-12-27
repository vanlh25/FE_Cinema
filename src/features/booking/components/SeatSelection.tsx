import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import type { BookingSeatsState } from '../hooks/useBookingSeats';
import { releaseBookingSeats, reserveSeats } from '../services/bookingApi';
import { markGuestHold } from '../services/bookingDraft';
import { findSingleSeatGaps } from '../services/seatGap';
import { sumSeatPrices } from '../services/seatPricing';
import { bookingHref } from '../services/bookingRoutes';
import { MAX_BOOKING_SEATS, type BookingShowtime } from '../types/booking.types';
import { AGE_RATINGS } from '../../../shared/utils/ageRating';
import { AgeConfirmModal } from './AgeConfirmModal';
import { SeatMap } from './SeatMap';
import { SeatPriceList } from './SeatPriceList';

/** Khách chọn bản nháp, sau đó giữ một lần trước khi chuyển bước. */
export function SeatSelection({ showtime, seatState, isGuest }: { showtime: BookingShowtime; seatState: BookingSeatsState; isGuest: boolean }) {
  const navigate = useNavigate();
  const [selection, setSelection] = useState<number[]>([]);
  const [message, setMessage] = useState('');
  // Khóa đồng bộ, kể cả double click trước khi React render trạng thái mới.
  const inFlight = useRef(false);
  const [isWorking, setIsWorking] = useState(false);
  const [isAskingAge, setIsAskingAge] = useState(false);
  // Phim loại P không cần hỏi; đã giữ ghế nghĩa là đã xác nhận trước đó.
  const ageRating = showtime.movie.ageRating;
  const needsAgeConfirm = AGE_RATINGS[ageRating].confirm !== null;
  const availability = seatState.availability.data;
  const ownSeats = seatState.activeHold?.seatIds ?? [];
  const unavailable = useMemo(() => new Set([
    ...(availability?.bookedSeatIds ?? []),
    ...(availability?.heldSeatIds ?? []),
  ]), [availability]);
  // Khi sự kiện mới đến, tự loại bản nháp không còn khả dụng khỏi lệnh giữ.
  const selected = selection.filter((id) => !unavailable.has(id));
  const picked = ownSeats.length ? ownSeats : selected;
  // Ghế đã giữ thì máy chủ đã kiểm tra, chỉ nhắc khi còn đang chọn.
  const gaps = ownSeats.length ? [] : findSingleSeatGaps(showtime.seats, unavailable, selected);
  const isOpen = (showtime.status === 'ACTIVE' || showtime.status === 'SCHEDULED') && Date.parse(showtime.publicStartTime) > Date.now();
  const onToggle = useCallback((id: number) => {
    // Dùng cập nhật hàm để không tạo callback mới theo từng ghế.
    setSelection((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      const next = current.filter((value) => !unavailable.has(value));
      return next.length < MAX_BOOKING_SEATS ? [...next, id] : next;
    });
  }, [unavailable]);

  async function updateSeats(action: 'hold' | 'release' | 'change') {
    // Không chạy yêu cầu song song khi nhả hoặc giữ cùng một nhóm ghế.
    if (inFlight.current) return;
    inFlight.current = true;
    setIsWorking(true);
    setMessage('');
    try {
      if (action === 'hold') {
        // Không gia hạn lại phiên khi chỉ chuyển tiếp một nhóm đã giữ.
        if (!ownSeats.length) {
          const hold = await reserveSeats(showtime.id, selected);
          // Nhớ lại để chuyển ghế sang tài khoản nếu khách đăng nhập giữa chừng
          if (isGuest) markGuestHold(showtime.id);
          await seatState.setReservation(hold);
        }
        navigate(bookingHref('concessions', showtime.id));
      } else {
        // Chủ động nhả theo từng lô đúng DTO; không nhả trong cleanup hoặc khi reload.
        for (let start = 0; start < ownSeats.length; start += MAX_BOOKING_SEATS) {
          await releaseBookingSeats(showtime.id, ownSeats.slice(start, start + MAX_BOOKING_SEATS));
        }
        await seatState.setReservation({ seatIds: [], expiredAt: null });
        setSelection([]);
        if (action === 'change') navigate('/showtimes');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật ghế.');
      seatState.resync();
    } finally {
      inFlight.current = false;
      setIsWorking(false);
    }
  }

  if (!isOpen) return <EmptyState title="Suất chiếu không còn mở bán" action={<Link className="font-semibold text-brand" to="/showtimes">Chọn suất khác</Link>} />;
  // Chưa có giá thì báo ngay, không để khách chọn ghế xong mới lỗi.
  if (showtime.pricePerSeat === null) return <EmptyState title="Suất chiếu chưa mở bán" description="Rạp chưa công bố giá vé cho suất này." action={<Link className="font-semibold text-brand" to="/showtimes">Chọn suất khác</Link>} />;
  if (seatState.availability.isError || seatState.reservation.isError) {
    return <ErrorState message="Chưa thể xác minh trạng thái ghế." onRetry={seatState.resync} />;
  }
  if (!availability) return <p role="status" className="text-app-secondary">Đang tải trạng thái ghế…</p>;
  if (!showtime.seats.length) return <EmptyState title="Chưa có sơ đồ ghế" description="Hãy chọn suất chiếu khác." action={<Link className="font-semibold text-brand" to="/showtimes">Xem lịch chiếu</Link>} />;

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <SeatMap showtime={showtime} availability={availability} ownSeats={ownSeats} selected={selected} isLocked={isWorking || ownSeats.length > 0 || seatState.reservation.isPending} onToggle={onToggle} />
      <section aria-label="Ghế và tạm tính" className="space-y-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-5">
        <p className="text-sm text-app-secondary">{seatState.isConnected ? 'Trạng thái ghế cập nhật trực tiếp' : 'Đang kiểm tra ghế theo định kỳ'}</p>
        <div>
          <h2 className="font-semibold">{ownSeats.length ? 'Ghế của bạn đang được giữ' : 'Ghế đã chọn'}</h2>
          <p className="mt-1 break-words text-sm text-app-secondary">
            {picked.length ? showtime.seats.filter((seat) => picked.includes(seat.seatId)).map((seat) => seat.row + seat.column).join(', ') : 'Chọn tối đa 8 ghế trên sơ đồ.'}
          </p>
        </div>
        <div className="border-t border-app-border pt-4"><SeatPriceList prices={showtime.seatPrices} /></div>
        <p className="flex justify-between gap-3 border-t border-app-border pt-4 text-sm">Tạm tính vé <strong>{formatCurrencyVnd(sumSeatPrices(showtime, picked))}</strong></p>
        <p className="text-xs text-app-secondary">Giá học sinh, sinh viên và trẻ em được chọn ở bước xác nhận đơn.</p>
        {gaps.length > 0 && (
          <p role="status" className="rounded-lg bg-surface-warning-bg px-3 py-2 text-sm text-surface-warning-text">
            Ghế {gaps.join(', ')} đang bị để trống một mình. Hãy chọn sát vào hoặc chừa từ hai ghế trở lên.
          </p>
        )}
        {message && <p role="alert" className="text-sm text-surface-danger-text">{message}</p>}
        <Button isFullWidth isLoading={isWorking} disabled={!picked.length || gaps.length > 0 || picked.length > MAX_BOOKING_SEATS || seatState.reservation.isPending} onClick={() => (needsAgeConfirm && !ownSeats.length ? setIsAskingAge(true) : void updateSeats('hold'))}>
          {ownSeats.length ? 'Tiếp tục' : 'Giữ ghế và tiếp tục'}
        </Button>
        <div className="flex flex-wrap gap-2">
          {ownSeats.length > 0 && <Button variant="outline" disabled={isWorking} onClick={() => void updateSeats('release')}>Bỏ giữ ghế</Button>}
          <Button variant="ghost" disabled={isWorking} onClick={() => void updateSeats('change')}>Đổi suất</Button>
        </div>
      </section>
      <AgeConfirmModal
        isOpen={isAskingAge}
        rating={ageRating}
        movieTitle={showtime.movie.title}
        onClose={() => setIsAskingAge(false)}
        onConfirm={() => {
          setIsAskingAge(false);
          void updateSeats('hold');
        }}
      />
    </div>
  );
}
