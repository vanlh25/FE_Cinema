import { ArrowLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { AppApiError } from '../../../core/types/api.types';
import { formatCurrencyVnd, formatVietnamDateTime } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { BookingClock } from '../../booking/components/BookingClock';
import { TicketPolicyNote } from '../../booking/components/TicketPolicyNote';
import { toBuyerId, type BuyerId } from '../../booking/services/buyer';
import { bookingReceiptHref } from '../../booking/services/bookingRoutes';
import { useCheckout } from '../hooks/useCheckout';
import { paymentResultHref } from '../services/paymentRoutes';
import { customerPaymentMethods } from '../types/payment.types';

/** Màn chọn cổng đọc tổng tiền từ đơn đang chờ thanh toán. */
function CheckoutContent({ userId, bookingId }: { userId: BuyerId; bookingId: number }) {
  const form = useCheckout(userId, bookingId);
  const { status, receipt } = form;
  if (status.isPending) return <PageLoader label="Đang kiểm tra đơn đặt vé…" />;
  const rejected = [status.error, receipt.error].some((error) =>
    error instanceof AppApiError && [401, 403, 404].includes(error.status),
  );
  if (rejected) return <EmptyState title="Không tìm thấy đơn đặt vé" description="Hãy mở lại đơn trên đúng trình duyệt hoặc tài khoản đã đặt." />;
  const booking = status.data;
  // Chỉ chuyển khi backend nói đơn không còn ở trạng thái chờ.
  if (!status.isError && booking && booking.status !== 'PENDING') {
    return <Navigate replace to={paymentResultHref(booking.bookingCode)} />;
  }
  if (receipt.isPending && !status.isError) return <PageLoader label="Đang tải số tiền thanh toán…" />;
  const expiredReply = receipt.error instanceof AppApiError
    && ['BOOKING_NOT_PENDING', 'BOOKING_EXPIRED'].includes(receipt.error.code);
  if (expiredReply && booking) {
    return <Navigate replace to={paymentResultHref(booking.bookingCode)} />;
  }
  if (status.isError || receipt.isError || !receipt.data || !booking || !form.isAmountValid || receipt.data.bookingCode !== booking.bookingCode) {
    return <ErrorState title="Chưa thể tải đơn để thanh toán" message="Vui lòng tải lại để xác minh đơn và số tiền." onRetry={() => {
      void status.refetch();
      void receipt.refetch();
    }} />;
  }
  const prepared = receipt.data;
  const resultHref = paymentResultHref(booking.bookingCode);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 pb-12 pt-7 sm:px-6 sm:pt-10">
      <Link to={bookingReceiptHref(bookingId)} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-brand-text-light focus-visible:outline-brand">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden /> Về đơn đặt vé
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Thanh toán</h1>
        {/* Hạn đã chỉnh theo giờ máy chủ nên không sai khi đồng hồ máy khách lệch. */}
        <BookingClock expiredAt={form.deadline} label="Thanh toán trong" />
      </div>
      <form
        className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)]"
        onSubmit={(event) => {
          event.preventDefault();
          void form.submitCheckout();
        }}
      >
        <section className="min-w-0 space-y-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6">
          {form.isFree ? (
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Không cần thanh toán</h2>
              <p className="text-sm text-app-secondary">Đơn có tổng tiền 0 ₫. Xác nhận đơn để hoàn tất mà không qua cổng thanh toán.</p>
            </div>
          ) : (
            <fieldset disabled={form.isSending || form.isExpired} className="min-w-0 space-y-3">
              <legend className="mb-2 text-lg font-semibold">Chọn cổng thanh toán</legend>
              {customerPaymentMethods.map((method) => (
                // Radio chuẩn hỗ trợ phím mũi tên và trình đọc màn hình.
                <label key={method.value} className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border border-app-border p-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft-light">
                  <input type="radio" name="payment-method" value={method.value} checked={method.value === form.selected} onChange={() => form.setSelection(method.value)} className="h-4 w-4 shrink-0 accent-brand focus-visible:outline-brand" />
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold">{method.label}</span>
                    <span className="mt-0.5 block text-xs text-app-secondary">{method.description}</span>
                  </div>
                </label>
              ))}
            </fieldset>
          )}
          {/* Khách vừa trả hỏng: nói rõ đơn vẫn còn để chọn cách khác. */}
          {booking.isLastAttemptFailed && !form.isExpired && !form.message && <p role="status" className="rounded-lg bg-surface-warning-bg p-3 text-sm text-surface-warning-text">Lần thanh toán vừa rồi chưa thành công. Ghế vẫn được giữ, bạn có thể thử lại hoặc chọn cách khác.</p>}
          {form.isExpired && <p role="status" className="text-sm text-surface-warning-text">Đã đến hạn của đơn. Hãy kiểm tra trạng thái trước khi tiếp tục.</p>}
          {form.message && <p role="alert" className="rounded-lg bg-surface-danger-bg p-3 text-sm text-surface-danger-text">{form.message}</p>}
          {form.gatewayUrl && <a className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand" href={form.gatewayUrl}>Mở lại cổng thanh toán <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden /></a>}
        </section>
        <section aria-label="Tóm tắt thanh toán" className="space-y-4 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Wallet className="h-5 w-5 text-brand" strokeWidth={1.75} aria-hidden /> Đơn đặt vé</h2>
          {prepared.showtime?.movie && <p className="break-words text-sm text-app-secondary">{prepared.showtime.movie}</p>}
          <dl className="space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><dt>Mã đơn</dt><dd className="break-all font-mono font-semibold">{booking.bookingCode}</dd></div>
            {prepared.expiredAt && <div className="flex flex-wrap justify-between gap-2"><dt>Hạn thanh toán</dt><dd>{formatVietnamDateTime(prepared.expiredAt)}</dd></div>}
            {Number(prepared.discountAmount) > 0 && <div className="flex flex-wrap justify-between gap-2"><dt>Đã giảm</dt><dd className="text-surface-success-text">{formatCurrencyVnd(-Number(prepared.discountAmount))}</dd></div>}
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-app-border pt-3"><dt>Tổng phải trả</dt><dd className="text-xl font-bold">{formatCurrencyVnd(form.amount)}</dd></div>
          </dl>
          <Button type="submit" isFullWidth isLoading={form.isSending} disabled={form.isExpired || (!form.isFree && !form.selected)}>
            {form.isFree ? 'Xác nhận đơn 0 ₫' : 'Tiếp tục thanh toán'}
          </Button>
          {/* Lần nhắc cuối trước khi sang cổng thanh toán. */}
          <TicketPolicyNote />
          <Link to={resultHref} className="inline-flex min-h-10 items-center rounded-sm text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Kiểm tra trạng thái thanh toán</Link>
        </section>
      </form>
    </div>
  );
}

/** Mở cho khách và tài khoản khách hàng, ID đơn phải hợp lệ trước khi gọi API. */
export default function PaymentCheckoutPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const bookingId = parsePublicId(params.get('bookingId'));
  const buyerId = toBuyerId(user);
  if (bookingId === null) return <EmptyState title="Thiếu mã đơn cần thanh toán" action={<Link to="/showtimes" className="font-semibold text-brand-text-light">Về lịch chiếu</Link>} />;
  return <CheckoutContent key={buyerId + ':' + bookingId} userId={buyerId} bookingId={bookingId} />;
}
