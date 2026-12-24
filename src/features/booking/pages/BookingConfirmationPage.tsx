import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { AppApiError } from '../../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { checkoutHref, paymentResultHref } from '../../payment/services/paymentRoutes';
import { BookingClock } from '../components/BookingClock';
import { TicketPolicyNote } from '../components/TicketPolicyNote';
import { CancelPendingBookingModal } from '../components/CancelPendingBookingModal';
import { cancelCustomerBooking, getBookingData, getBookingReceipt } from '../services/bookingApi';
import { toBuyerId, type BuyerId } from '../services/buyer';
import type { CreatedBooking } from '../types/booking.types';

/** Xác nhận đơn đã tạo, tổng tiền lấy từ backend ngay cả khi reload. */
function ReceiptContent({ bookingId, userId }: { bookingId: number; userId: BuyerId }) {
  // Quản lý xác nhận hủy đơn PENDING và thông báo kết quả sau khi hủy.
  const queryClient = useQueryClient();
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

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

  // Gọi POST /bookings/:id/cancel khi khách muốn hủy ngay đơn vừa tạo.
  const cancelMutation = useMutation({
    mutationFn: () => cancelCustomerBooking(bookingId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['booking-receipt', userId, bookingId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-booking', userId, bookingId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-bookings'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-loyalty'] }),
      ]);
      setIsCancelModalOpen(false);
      setCancelNotice('Đã hủy đơn thành công. Ghế đang giữ, điểm và mã khuyến mãi đã được giải phóng.');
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge variant={receipt ? 'warning' : 'neutral'}>{status}</Badge>
        {/* Đếm ngược chỉ có ý nghĩa khi đơn còn chờ thanh toán. */}
        {receipt && <BookingClock expiredAt={receipt.expiredAt} label="Thanh toán trong" />}
      </div>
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
      {cancelNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-surface-success-text/25 bg-surface-success-bg px-3.5 py-2.5 text-sm text-surface-success-text"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{cancelNotice}</span>
        </div>
      )}
      {receipt && <p className="text-sm text-app-secondary">Đơn chưa được thanh toán. Ghế được giữ tới khi hết giờ.</p>}
      {/* Nhắc quy định trước khi khách trả tiền. */}
      {receipt && <TicketPolicyNote />}
      {/* Đơn đang chờ mở màn chọn cổng; đơn đã kết thúc chỉ đọc kết quả. */}
      <div className="flex flex-wrap items-center gap-3">
        {receipt ? (
          <>
            <Link to={checkoutHref(bookingId)} className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-brand">
              Chọn phương thức thanh toán
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="md"
              className="text-surface-danger-text hover:bg-surface-danger-bg"
              leftIcon={<XCircle className="h-4 w-4" strokeWidth={1.75} />}
              onClick={() => {
                cancelMutation.reset();
                setIsCancelModalOpen(true);
              }}
            >
              Hủy đơn này
            </Button>
          </>
        ) : order && (
          <Link to={paymentResultHref(order.bookingCode)} className="inline-block rounded-sm py-2 text-sm font-semibold text-brand-text-light focus-visible:outline-brand">
            Xem kết quả thanh toán
          </Link>
        )}
        <Link className="inline-block rounded-sm py-2 text-sm font-semibold text-brand focus-visible:outline-brand" to="/showtimes">Về lịch chiếu</Link>
      </div>
      <CancelPendingBookingModal
        isOpen={isCancelModalOpen}
        bookingCode={receipt?.bookingCode ?? order?.bookingCode ?? `#${bookingId}`}
        isSubmitting={cancelMutation.isPending}
        error={cancelMutation.error}
        onClose={() => {
          if (!cancelMutation.isPending) setIsCancelModalOpen(false);
        }}
        onConfirm={() => cancelMutation.mutate()}
      />
    </section>
  );
}

/** Đọc bookingId từ URL của trang xác nhận của tài khoản hoặc khách chưa đăng nhập. */
export default function BookingConfirmationPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const bookingId = parsePublicId(params.get('bookingId'));
  return (
    <div className="px-4 sm:px-6">
      {bookingId !== null ? <ReceiptContent bookingId={bookingId} userId={toBuyerId(user)} /> : <EmptyState title="Không tìm thấy mã đơn" />}
    </div>
  );
}
