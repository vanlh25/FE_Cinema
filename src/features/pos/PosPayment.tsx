import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import {
  formatCurrencyVnd,
  formatVietnamDateTime,
} from '../../core/utils/formatters';
import { discountedAudience, seatLabel } from '../account/services/ticketHistoryApi';
import { TicketQr } from '../account/components/TicketQr';
import { payCash, readStaffOrder } from './posApi';

/** Chỉ hiển thị vé sau khi đọc lại trạng thái đã thanh toán từ server. */
export function PosPayment({
  bookingId,
  onDone,
}: {
  bookingId: number;
  onDone: () => void;
}) {
  const order = useQuery({
    queryKey: ['staff-pos-order', bookingId],
    queryFn: ({ signal }) => readStaffOrder(bookingId, signal),
    retry: false,
  });
  const [message, setMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const paymentKey = 'staff-pos-payment:' + bookingId;
  const [isUncertain, setIsUncertain] = useState(
    () => sessionStorage.getItem(paymentKey) === 'pending',
  );
  const inFlight = useRef(false);
  async function collect() {
    if (inFlight.current || order.data?.status !== 'PENDING') return;
    try {
      sessionStorage.setItem(paymentKey, 'pending');
    } catch {
      setMessage(
        'Không thể lưu phiên thanh toán. Hãy kiểm tra cài đặt trình duyệt.',
      );
      return;
    }
    inFlight.current = true;
    setIsWorking(true);
    setMessage('');
    try {
      await payCash(bookingId);
      const result = await order.refetch();
      if (result.data?.status === 'PAID') sessionStorage.removeItem(paymentKey);
      else setIsUncertain(true);
    } catch (error) {
      setIsUncertain(true);
      setMessage(
        error instanceof Error
          ? error.message
          : 'Chưa xác nhận được thanh toán.',
      );
      await order.refetch();
    } finally {
      inFlight.current = false;
      setIsWorking(false);
    }
  }
  if (order.isPending) return <p role="status">Đang tải đơn…</p>;
  if (order.isError || !order.data)
    return (
      <p role="alert">
        Không tải được đơn.{' '}
        <button onClick={() => void order.refetch()}>Thử lại</button>
      </p>
    );
  const booking = order.data;
  if (booking.source !== 'OFFLINE')
    return <p role="alert">Đây không phải đơn bán tại quầy.</p>;
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Đơn {booking.bookingCode}</h2>
      {booking.showtime && (
        <p>
          {booking.showtime.movie?.title} ·{' '}
          {booking.showtime.room?.cinema?.name} · {booking.showtime.room?.name}{' '}
          · {formatVietnamDateTime(booking.showtime.publicStartTime)}
        </p>
      )}
      <p>
        Ghế:{' '}
        {booking.seatHolds.map((hold) => seatLabel(hold.seat)).join(', ') ||
          'Chưa có thông tin'}
      </p>
      {booking.bookingConcessions?.map((item, index) => (
        <p key={index}>
          {item.product?.name ?? 'Bắp nước'} × {item.quantity} ·{' '}
          {formatCurrencyVnd(Number(item.subtotal))}
        </p>
      ))}
      <p>
        Thành tiền:{' '}
        <strong>{formatCurrencyVnd(Number(booking.totalAmount))}</strong>
      </p>
      {booking.status === 'PAID' ? (
        <>
          <p role="status">Đã thanh toán. Vé đã sẵn sàng.</p>
          {!booking.tickets?.length && (
            <p>Chưa tải được vé. Hãy kiểm tra lại đơn.</p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {booking.tickets?.map((ticket) =>
              ticket.qrCode &&
              ticket.status === 'ACTIVE' &&
              !ticket.isCheckedIn ? (
                <div key={ticket.id} className="space-y-1">
                  {/* In kèm loại vé để người soát vé biết cần xem thẻ. */}
                  <p className="font-semibold">
                    Ghế {seatLabel(ticket.seat)}
                    {discountedAudience(ticket) &&
                      ' · ' + discountedAudience(ticket)}
                  </p>
                  <TicketQr
                    code={ticket.qrCode}
                    seat={seatLabel(ticket.seat)}
                  />
                </div>
              ) : (
                <p key={ticket.id}>
                  Vé ghế {seatLabel(ticket.seat)} không còn hiệu lực.
                </p>
              ),
            )}
          </div>
          <button
            onClick={() => window.print()}
            className="rounded-lg border border-app-border-strong px-4 py-2"
          >
            In vé
          </button>{' '}
          <button
            onClick={() => {
              sessionStorage.removeItem(paymentKey);
              onDone();
            }}
            className="rounded-lg bg-brand px-4 py-2 text-white"
          >
            Bán vé tiếp
          </button>
        </>
      ) : booking.status === 'PENDING' ? (
        <>
          <p>Chờ thu tiền mặt.</p>
          {message && <p role="alert">{message}</p>}
          {isUncertain && (
            <p>Kiểm tra lại trạng thái trước khi thao tác tiếp.</p>
          )}
          <div className="flex gap-3">
            <button
              disabled={isWorking || isUncertain}
              onClick={() => void collect()}
              className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50"
            >
              Xác nhận đã thu tiền
            </button>
            <button
              disabled={isWorking}
              onClick={async () => {
                const result = await order.refetch();
                if (result.isSuccess) {
                  sessionStorage.removeItem(paymentKey);
                  setIsUncertain(false);
                }
              }}
              className="rounded-lg border border-app-border-strong px-4 py-2"
            >
              Kiểm tra đơn
            </button>
          </div>
        </>
      ) : (
        <p>Đơn đã hủy hoặc hết hạn, không thể thu tiền.</p>
      )}
    </section>
  );
}
