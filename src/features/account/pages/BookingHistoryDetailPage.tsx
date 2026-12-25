import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { CancelPendingBookingModal } from '../../booking/components/CancelPendingBookingModal';
import { RefundList } from '../../booking/components/RefundList';
import { ScheduleChoicePanel } from '../../booking/components/ScheduleChoicePanel';
import { ResendTicketsButton } from '../../booking/components/ResendTicketsButton';
import { cancelCustomerBooking, resendTickets } from '../../booking/services/bookingApi';
import { checkoutHref, paymentResultHref } from '../../payment/services/paymentRoutes';
import { AccountBookingBadge, ShowtimeCaption, TicketBadge } from '../components/TicketHistoryCards';
import { isAccountResourceMissing } from '../services/accountApi';
import { discountedAudience, loadBookingDetail, seatLabel } from '../services/ticketHistoryApi';

const backToBookings = <Link to="/account/bookings" className="font-semibold text-brand-text-light">Về lịch sử đặt vé</Link>;

/** Đơn nhiều ghế liệt kê từng vé đã xuất, không tái tạo hoặc gửi email. */
function BookingDetail({ bookingId, userId }: { bookingId: number; userId: number }) {
  // Quản lý hộp thoại xác nhận hủy đơn và thông báo sau khi hủy thành công.
  const queryClient = useQueryClient();
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const result = useQuery({
    queryKey: ['customer-booking', userId, bookingId],
    queryFn: ({ signal }) => loadBookingDetail(bookingId, signal),
    staleTime: 0,
  });

  // Gọi POST /bookings/:id/cancel để tự hủy đơn PENDING và làm mới toàn bộ cache liên quan.
  const cancelMutation = useMutation({
    mutationFn: () => cancelCustomerBooking(bookingId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customer-booking', userId, bookingId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-bookings'] }),
        queryClient.invalidateQueries({ queryKey: ['booking-receipt', userId, bookingId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-loyalty'] }),
      ]);
      setIsCancelModalOpen(false);
      setCancelNotice('Đã hủy đơn chờ thanh toán. Ghế, điểm tích lũy và mã khuyến mãi đã được hoàn lại.');
    },
  });
  if (result.isPending) return <PageLoader label="Đang tải chi tiết đơn…" />;
  if (isAccountResourceMissing(result.error)) return <EmptyState title="Không tìm thấy đơn trong tài khoản này" action={backToBookings} />;
  if (result.isError) return <ErrorState title="Không thể tải chi tiết đơn" message="Vui lòng kiểm tra kết nối và thử lại." onRetry={() => void result.refetch()} />;
  const booking = result.data;
  const tickets = booking.tickets ?? [];
  const concessions = booking.bookingConcessions ?? [];
  const canPay = booking.status === 'PENDING' && !!booking.expiredAt && Date.parse(booking.expiredAt) > Date.now();
  // Đơn cũ có thể chưa lưu tên ghế nên đọc từ ghế đang giữ.
  const seats = booking.seatLabels ?? (booking.seatHolds ?? []).filter((hold) => hold.seat).map((hold) => seatLabel(hold.seat)).join(', ');

  return (
    <div className="space-y-4">
      {backToBookings}
      <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="break-words text-2xl font-bold">{booking.showtime?.movie?.title ?? 'Chi tiết đơn đặt vé'}</h1>
          <AccountBookingBadge booking={booking} />
        </header>
        <ShowtimeCaption showtime={booking.showtime} />
        <dl className="grid gap-3 border-t border-app-border pt-4 text-sm sm:grid-cols-2">
          <div><dt className="text-app-secondary">Mã đơn</dt><dd className="break-all font-mono font-semibold">{booking.bookingCode}</dd></div>
          <div><dt className="text-app-secondary">Ngày đặt</dt><dd>{formatVietnamDateTime(booking.createdAt)}</dd></div>
          {seats && <div><dt className="text-app-secondary">Ghế</dt><dd className="break-words">{seats}</dd></div>}
          <div><dt className="text-app-secondary">Tổng tiền</dt><dd className="font-semibold">{formatCurrencyVnd(Number(booking.totalAmount))}</dd></div>
          {Number(booking.discountAmount) > 0 && <div><dt className="text-app-secondary">Đã giảm</dt><dd>{formatCurrencyVnd(Number(booking.discountAmount))}</dd></div>}
        </dl>
        {/* Cho khách thấy tình trạng khoản tiền được trả lại. */}
        <RefundList refunds={booking.refunds} />
        {/* Suất đổi giờ thì khách được chọn giữ vé hoặc hoàn tiền. */}
        <ScheduleChoicePanel bookingId={booking.id} change={booking.scheduleChange} isPaid={booking.status === 'PAID'} />
        {cancelNotice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-surface-success-text/25 bg-surface-success-bg px-3.5 py-2.5 text-sm text-surface-success-text"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{cancelNotice}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {/* Đơn được hoàn tiền đã có tình trạng ở trên, trang kết quả thanh toán không còn đúng nghĩa. */}
          {!booking.refunds?.length && (
            <Link to={canPay ? checkoutHref(booking.id) : paymentResultHref(booking.bookingCode)} className="inline-flex min-h-11 items-center rounded-lg border border-app-border-strong px-4 text-sm font-semibold text-brand-text-light hover:bg-app-subtle focus-visible:outline-brand">
              {canPay ? 'Tiếp tục thanh toán' : 'Xem kết quả thanh toán'}
            </Link>
          )}
          {canPay && (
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
              Hủy đơn chờ thanh toán
            </Button>
          )}
        </div>
      </section>
      <CancelPendingBookingModal
        isOpen={isCancelModalOpen}
        bookingCode={booking.bookingCode}
        isSubmitting={cancelMutation.isPending}
        error={cancelMutation.error}
        onClose={() => {
          if (!cancelMutation.isPending) setIsCancelModalOpen(false);
        }}
        onConfirm={() => cancelMutation.mutate()}
      />
      <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6" aria-label="Vé trong đơn">
        <h2 className="text-lg font-semibold">Vé trong đơn</h2>
        {tickets.length === 0 ? <p className="text-sm text-app-secondary">Đơn này chưa có vé điện tử.</p> : (
          <ul className="divide-y divide-app-border">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-sm font-semibold">Ghế {seatLabel(ticket.seat)}{discountedAudience(ticket) && <span className="font-normal text-app-secondary"> · {discountedAudience(ticket)}</span>}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <TicketBadge ticket={ticket} />
                  <Link to={'/account/tickets/' + ticket.id} aria-label={'Xem vé ghế ' + seatLabel(ticket.seat)} className="inline-flex min-h-10 items-center rounded-sm text-sm font-semibold text-brand-text-light focus-visible:outline-brand">Xem vé</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {/* Còn vé chưa dùng thì khách gửi lại được vào email của mình. */}
        {booking.status === 'PAID' && tickets.some((ticket) => ticket.status === 'ACTIVE' && !ticket.isCheckedIn) && (
          <ResendTicketsButton onSend={() => resendTickets(booking.id)} />
        )}
      </section>
      {concessions.length > 0 && (
        <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6" aria-label="Bắp nước">
          <h2 className="text-lg font-semibold">Bắp nước</h2>
          <ul className="space-y-2 text-sm">
            {concessions.map((line) => <li key={line.productId} className="flex flex-wrap justify-between gap-2"><span>{line.product?.name ?? 'Bắp nước'} × {line.quantity}</span><span>{formatCurrencyVnd(Number(line.subtotal))}</span></li>)}
          </ul>
          {booking.status === 'PAID' && (
            <p className="text-sm text-app-secondary">
              {booking.concessionsDeliveredAt ? 'Đã nhận lúc ' + formatVietnamDateTime(booking.concessionsDeliveredAt) : 'Đưa mã đơn hoặc mã vé tại quầy để nhận bắp nước.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

/** Đơn lịch sử là một route có thể mở lại sau khi đăng nhập. */
export default function BookingHistoryDetailPage() {
  const { bookingId } = useParams();
  const { user } = useAuth();
  const id = parsePublicId(bookingId);
  return user && id !== null ? <BookingDetail userId={user.id} bookingId={id} /> : <EmptyState title="Mã đơn không hợp lệ" action={backToBookings} />;
}
