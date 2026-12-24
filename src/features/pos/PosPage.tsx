import { useSearchParams } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../core/auth/useAuth';
import { parsePublicId } from '../../shared/utils/publicSchedule';
import { useBookingSeats } from '../booking/hooks/useBookingSeats';
import type { SeatReservation } from '../booking/types/booking.types';
import { PosOrderForm } from './PosOrderForm';
import { PosPayment } from './PosPayment';
import { PosRecovery } from './PosRecovery';
import { PosSchedule } from './PosSchedule';
import { PosSeats } from './PosSeats';

/** Cùng hook snapshot/socket với luồng khách, nhưng giữ ghế theo nhân viên. */
function PosSession({
  userId,
  showtimeId,
}: {
  userId: number;
  showtimeId: number;
}) {
  const [params, setParams] = useSearchParams();
  const state = useBookingSeats(userId, showtimeId);
  const [submittingHold, setSubmittingHold] = useState<SeatReservation>();
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);
  const pendingKey = 'staff-pos-order:' + userId + ':' + showtimeId;
  const pendingValue = sessionStorage.getItem(pendingKey);
  const pendingId = parsePublicId(pendingValue);
  const orderId = parsePublicId(params.get('bookingId')) ?? pendingId;
  const isReview = params.get('step') === 'review';
  function goToOrder(id: number) {
    // Không điều hướng người dùng quay lại POS nếu họ đã rời màn hình.
    if (!isMounted.current) return;
    const next = new URLSearchParams(params);
    next.set('bookingId', String(id));
    next.delete('step');
    setParams(next, { replace: true });
  }
  function changeShowtime() {
    const next = new URLSearchParams(params);
    next.delete('showtimeId');
    next.delete('step');
    next.delete('bookingId');
    setParams(next);
  }
  if (orderId)
    return (
      <PosPayment
        bookingId={orderId}
        onDone={() => {
          sessionStorage.removeItem(pendingKey);
          changeShowtime();
        }}
      />
    );
  if (pendingValue?.startsWith('pending:') && !submittingHold)
    return (
      <PosRecovery
        userId={userId}
        showtimeId={showtimeId}
        pendingKey={pendingKey}
        onFound={goToOrder}
        onRetry={async () => {
          const result = await state.reservation.refetch();
          const reservation = result.data;
          const expected = (pendingValue.split(':')[2] ?? '')
            .split(',')
            .map(Number);
          if (
            !result.isSuccess ||
            !reservation?.expiredAt ||
            Date.parse(reservation.expiredAt) <= Date.now() ||
            reservation.seatIds.length !== expected.length ||
            !reservation.seatIds.every((id) => expected.includes(id))
          )
            return false;
          sessionStorage.removeItem(pendingKey);
          const next = new URLSearchParams(params);
          next.set('step', 'review');
          setParams(next, { replace: true });
          return true;
        }}
      />
    );
  if (isReview && state.reservation.isPending && !submittingHold)
    return <p role="status">Đang kiểm tra ghế…</p>;
  if (isReview && state.reservation.isError && !submittingHold)
    return (
      <p role="alert">
        Không xác minh được ghế. <button onClick={state.resync}>Thử lại</button>
      </p>
    );
  const reviewHold = state.activeHold ?? submittingHold;
  if (isReview && !reviewHold)
    return (
      <section>
        <p>Phiên giữ ghế đã hết hạn.</p>
        <button
          onClick={() => {
            const next = new URLSearchParams(params);
            next.delete('step');
            setParams(next);
          }}
        >
          Chọn lại ghế
        </button>
      </section>
    );
  // Cần sơ đồ và bảng giá của suất để chọn loại vé.
  if (isReview && !state.showtime.data)
    return state.showtime.isError ? (
      <p role="alert">
        Không tải được suất chiếu.{' '}
        <button onClick={() => void state.showtime.refetch()}>Thử lại</button>
      </p>
    ) : (
      <p role="status">Đang tải suất chiếu…</p>
    );
  if (isReview && reviewHold && state.showtime.data)
    return (
      <PosOrderForm
        showtime={state.showtime.data}
        hold={reviewHold}
        pendingKey={pendingKey}
        onBack={() => {
          const next = new URLSearchParams(params);
          next.delete('step');
          setParams(next);
        }}
        onCreated={goToOrder}
        onStartCreate={() => setSubmittingHold(reviewHold)}
        onFinishCreate={() => setSubmittingHold(undefined)}
      />
    );
  return (
    <PosSeats
      state={state}
      onChangeShowtime={changeShowtime}
      onNext={() => {
        const next = new URLSearchParams(params);
        next.set('step', 'review');
        setParams(next);
      }}
    />
  );
}

export default function PosPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const showtimeId = parsePublicId(params.get('showtimeId'));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Bán vé tại quầy</h1>
      {user && showtimeId ? (
        <PosSession
          key={user.id + ':' + showtimeId}
          userId={user.id}
          showtimeId={showtimeId}
        />
      ) : (
        <PosSchedule />
      )}
    </div>
  );
}
