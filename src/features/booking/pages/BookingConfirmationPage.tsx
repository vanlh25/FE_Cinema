import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { AppApiError } from '../../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { checkoutHref, paymentResultHref } from '../../payment/services/paymentRoutes';
import { getBookingData, getBookingReceipt } from '../services/bookingApi';
import type { CreatedBooking } from '../types/booking.types';

/** Xác nhận đơn đã tạo, tổng tiền lấy từ backend ngay cả khi reload. */
function ReceiptContent({ bookingId, userId }: { bookingId: number; userId: number }) {
  const result = useQuery({
    queryKey: ['booking-receipt', userId, bookingId],
    queryFn: async ({ signal }) => {
      try {
        // Chỉ đọc thông tin để chuẩn bị thanh toán, không tạo giao dịch.
        return { receipt: await getBookingReceipt(bookingId, signal), order: null };
      } catch (error) {
        // Đơn cũ có thể đã hết hạn, vẫn đọc mã và trạng thái từ API chi tiết.
        if (!(error instanceof AppApiError) || !['BOOKING_EXPIRED', 'BOOKING_NOT_PENDING'].includes(error.code)) throw error;
        return { receipt: null, order: await getBookingData<CreatedBooking>('/bookings/' + bookingId, signal) };
      }
    },
  });
  if (result.isPending) return <PageLoader label="Đang xác nhận đơn với máy chủ…" />;
  if (result.isError) return <ErrorState title="Không thể tải thông tin đơn" message={result.error.message} onRetry={() => void result.refetch()} />;
  const { receipt, order } = result.data;
  const status = receipt ? 'Chờ thanh toán' : order?.status === 'PAID' ? 'Đã thanh toán' : order?.status === 'CANCELLED' ? 'Đã hủy' : 'Đã hết hạn';
  const expiredAt = receipt?.expiredAt ?? order?.expiredAt;
  // Quan hệ phim/rạp và bắp nước có thể thiếu trong dữ liệu xác nhận cũ.
  const showtime = receipt?.showtime;
  const concessions = receipt?.concessions ?? [];
  return (
    <section className="mx-auto my-8 max-w-xl space-y-4 rounded-xl border border-app-border bg-app-surface p-5 sm:p-7">
      <h1 className="text-2xl font-bold tracking-tight">Đơn đặt vé đã được tạo</h1>
      <Badge variant={receipt ? 'warning' : 'neutral'}>{status}</Badge>
      {showtime?.movie && (
        <div className="space-y-1">
          <h2 className="break-words font-semibold">{showtime.movie}</h2>
          <p className="break-words text-sm text-app-secondary">
            {[showtime.cinema, showtime.room, showtime.publicStartTime && formatVietnamDateTime(showtime.publicStartTime)].filter(Boolean).join(' · ')}
          </p>
        </div>
      )}
      <dl className="divide-y divide-app-border text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-3"><dt>Mã đơn</dt><dd className="break-all font-mono font-semibold">{receipt?.bookingCode ?? order?.bookingCode}</dd></div>
        {receipt && <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Ghế</dt><dd>{receipt.seats.map((seat) => seat.row + seat.column).join(', ')}</dd></div>}
        <div className="flex justify-between gap-2 py-3"><dt>Đã giảm</dt><dd>{formatCurrencyVnd(Number(receipt?.discountAmount ?? order?.discountAmount ?? 0))}</dd></div>
        <div className="flex justify-between gap-2 py-3"><dt>Tổng tiền xác nhận</dt><dd className="font-semibold">{formatCurrencyVnd(Number(receipt?.totalAmount ?? order?.totalAmount ?? 0))}</dd></div>
        {receipt && expiredAt && <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Hạn thanh toán</dt><dd>{formatVietnamDateTime(expiredAt)}</dd></div>}
      </dl>
      {concessions.length > 0 && (
        <ul aria-label="Bắp nước trong đơn" className="space-y-2 border-t border-app-border pt-4 text-sm">
          {concessions.map((item) => (
            <li key={item.productId} className="flex justify-between gap-2">
              <span>{item.name ?? 'Bắp nước'} × {item.quantity}</span><span>{formatCurrencyVnd(Number(item.subtotal))}</span>
            </li>
          ))}
        </ul>
      )}
      {receipt && <p className="text-sm text-app-secondary">Đơn chưa được thanh toán. Bạn có thể lưu lại mã đơn.</p>}
      {/* Đơn đang chờ mở màn chọn cổng; đơn đã kết thúc chỉ đọc kết quả. */}
      <div className="flex flex-wrap items-center gap-3">
        {receipt ? (
          <Link to={checkoutHref(bookingId)} className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-brand">
            Chọn phương thức thanh toán
          </Link>
        ) : order && (
          <Link to={paymentResultHref(order.bookingCode)} className="inline-block rounded-sm py-2 text-sm font-semibold text-brand-text-light focus-visible:outline-brand">
            Xem kết quả thanh toán
          </Link>
        )}
        <Link className="inline-block rounded-sm py-2 text-sm font-semibold text-brand focus-visible:outline-brand" to="/showtimes">Về lịch chiếu</Link>
      </div>
    </section>
  );
}

/** Đọc bookingId từ URL của trang xác nhận trong khu vực đã đăng nhập. */
export default function BookingConfirmationPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const bookingId = parsePublicId(params.get('bookingId'));
  return (
    <div className="px-4 sm:px-6">
      {user && bookingId !== null ? <ReceiptContent bookingId={bookingId} userId={user.id} /> : <EmptyState title="Không tìm thấy mã đơn" />}
    </div>
  );
}
