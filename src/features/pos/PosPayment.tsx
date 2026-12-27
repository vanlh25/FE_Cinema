import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { AppApiError } from '../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../core/utils/formatters';
import { Button } from '../../shared/components/Button';
import { seatLabel } from '../account/services/ticketHistoryApi';
import { BookingClock } from '../booking/components/BookingClock';
import { cancelCustomerBooking } from '../booking/services/bookingApi';
import { SHIFTS_QUERY_KEY } from '../shifts/hooks/useCurrentShift';
import { PosCollect } from './PosCollect';
import { PosPaidOrder } from './PosPaidOrder';
import { collectPayment, readStaffOrder, type CounterMethod } from './posApi';

/** Thu tiền hoặc hủy đơn tại quầy; chỉ hiện vé sau khi đọc lại trạng thái từ máy chủ. */
export function PosPayment({ bookingId, onDone }: { bookingId: number; onDone: () => void }) {
  const client = useQueryClient();
  const order = useQuery({
    queryKey: ['staff-pos-order', bookingId],
    queryFn: ({ signal }) => readStaffOrder(bookingId, signal),
    retry: false,
  });
  const [message, setMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  // Thu ngân cần nhìn số tiền thối ngay sau khi bấm xác nhận.
  const [change, setChange] = useState(0);
  // Bấm hủy phải xác nhận thêm một lần vì ghế sẽ được nhả ngay.
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const paymentKey = 'staff-pos-payment:' + bookingId;
  const [isUncertain, setIsUncertain] = useState(() => sessionStorage.getItem(paymentKey) === 'pending');
  const inFlight = useRef(false);
  const cancel = useMutation({
    mutationFn: () => cancelCustomerBooking(bookingId),
    // Đọc lại cả khi lỗi, vì đơn có thể vừa hết hạn hoặc vừa được thu tiền.
    onSettled: () => order.refetch(),
  });

  async function collect(method: CounterMethod, referenceCode?: string) {
    if (inFlight.current || order.data?.status !== 'PENDING') return;
    // Đánh dấu trước khi gửi để tải lại trang không thu hai lần.
    try {
      sessionStorage.setItem(paymentKey, 'pending');
    } catch {
      setMessage('Không thể lưu phiên thanh toán. Hãy kiểm tra cài đặt trình duyệt.');
      return;
    }
    inFlight.current = true;
    setIsWorking(true);
    setMessage('');
    try {
      await collectPayment({ bookingId, method, referenceCode });
      const result = await order.refetch();
      if (result.data?.status === 'PAID') sessionStorage.removeItem(paymentKey);
      else setIsUncertain(true);
      // Tổng tiền trong ca vừa thay đổi.
      void client.invalidateQueries({ queryKey: SHIFTS_QUERY_KEY });
    } catch (error) {
      // Máy chủ từ chối rõ ràng (chưa mở ca, mã đã dùng) thì sửa rồi thử lại được ngay.
      if (error instanceof AppApiError && error.status >= 400 && error.status < 500 && error.status !== 408) sessionStorage.removeItem(paymentKey);
      else setIsUncertain(true);
      setMessage(error instanceof Error ? error.message : 'Chưa xác nhận được thanh toán.');
      await order.refetch();
    } finally {
      inFlight.current = false;
      setIsWorking(false);
    }
  }

  function finish() {
    // Xóa dấu của đơn này trước khi bán cho khách sau.
    sessionStorage.removeItem(paymentKey);
    onDone();
  }

  if (order.isPending) return <p role="status">Đang tải đơn…</p>;
  if (!order.data)
    return (
      <p role="alert">
        Không tải được đơn. <button onClick={() => void order.refetch()}>Thử lại</button>
      </p>
    );
  const booking = order.data;
  if (booking.source !== 'OFFLINE') return <p role="alert">Đây không phải đơn bán tại quầy.</p>;
  const total = Number(booking.totalAmount);
  return (
    <section className="space-y-5">
      <div className="space-y-2 rounded-xl border border-app-border bg-app-surface p-5 text-sm">
        <h2 className="break-all text-xl font-semibold">Đơn {booking.bookingCode}</h2>
        {booking.showtime && (
          <p>
            {booking.showtime.movie?.title} · {booking.showtime.room?.cinema?.name} · {booking.showtime.room?.name} · {formatVietnamDateTime(booking.showtime.publicStartTime)}
          </p>
        )}
        <p>Ghế: {booking.seatHolds.map((hold) => seatLabel(hold.seat)).join(', ') || 'Chưa có thông tin'}</p>
        {booking.bookingConcessions?.map((item, index) => (
          <p key={index}>{item.product?.name ?? 'Bắp nước'} × {item.quantity} · {formatCurrencyVnd(Number(item.subtotal))}</p>
        ))}
        {Number(booking.discountAmount) > 0 && <p>Đã giảm: {formatCurrencyVnd(Number(booking.discountAmount))}</p>}
        <p className="text-base">Thành tiền: <strong className="font-mono text-xl font-tabular">{formatCurrencyVnd(total)}</strong></p>
      </div>
      {booking.status === 'PAID' && <PosPaidOrder booking={booking} change={change} onReload={() => void order.refetch()} onDone={finish} />}
      {booking.status === 'PENDING' && (
        <div className="space-y-4">
          <BookingClock expiredAt={booking.expiredAt} label="Thu tiền trong" />
          <PosCollect total={total} isWorking={isWorking} isLocked={isUncertain || cancel.isPending} onCollect={(method, code, cashChange = 0) => {
            setChange(cashChange);
            void collect(method, code);
          }} />
          {(message || cancel.isError) && <p role="alert" className="text-sm text-surface-danger-text">{message || cancel.error?.message}</p>}
          {isUncertain && <p className="text-sm">Kiểm tra lại trạng thái trước khi thao tác tiếp.</p>}
          <div className="flex flex-wrap items-center gap-3 border-t border-app-border pt-4">
            <Button
              variant="outline"
              disabled={isWorking}
              onClick={async () => {
                const result = await order.refetch();
                if (!result.isSuccess) return;
                // Đã biết chắc trạng thái nên mở khóa nút thu tiền.
                sessionStorage.removeItem(paymentKey);
                setIsUncertain(false);
              }}
            >
              Kiểm tra đơn
            </Button>
            {isConfirmingCancel ? (
              <>
                <p className="text-sm">Hủy đơn và nhả ghế?</p>
                <Button variant="danger" isLoading={cancel.isPending} disabled={isWorking || isUncertain} onClick={() => cancel.mutate()}>Hủy đơn này</Button>
                <Button variant="ghost" disabled={cancel.isPending} onClick={() => setIsConfirmingCancel(false)}>Giữ lại</Button>
              </>
            ) : (
              <Button variant="ghost" className="text-surface-danger-text hover:bg-surface-danger-bg" disabled={isWorking || isUncertain} onClick={() => setIsConfirmingCancel(true)}>Hủy đơn</Button>
            )}
          </div>
        </div>
      )}
      {(booking.status === 'CANCELLED' || booking.status === 'EXPIRED') && (
        <div className="space-y-3">
          <p role="status">{booking.status === 'CANCELLED' ? 'Đơn đã hủy, ghế đã được nhả.' : 'Đơn đã hết hạn, không thể thu tiền.'}</p>
          <Button onClick={finish}>Bán vé tiếp</Button>
        </div>
      )}
    </section>
  );
}
