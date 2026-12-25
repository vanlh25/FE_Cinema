import { CircleAlert, CircleCheck, CircleX, Clock3, Hourglass } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { AppApiError } from '../../../core/types/api.types';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { Badge, type BadgeVariant } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { usePaymentResult } from '../hooks/usePaymentResult';
import { checkoutHref, parsePaymentBookingCode } from '../services/paymentRoutes';
import { readCustomerPaymentMethod, type PaymentState } from '../types/payment.types';

// Chỉ bốn trạng thái backend được trình bày bằng nhãn và nội dung riêng.
const displays = {
  PENDING: { label: 'Đang chờ', title: 'Đang chờ xác nhận thanh toán', detail: 'Nếu đã bị trừ tiền, hãy đợi cổng gửi kết quả về CinePulse và không thanh toán lại.', icon: Clock3, variant: 'warning' },
  PAID: { label: 'Đã thanh toán', title: 'Thanh toán thành công', detail: 'CinePulse đã xác nhận thanh toán cho đơn này.', icon: CircleCheck, variant: 'success' },
  FAILED: { label: 'Không thành công', title: 'Thanh toán không thành công', detail: 'Giao dịch đã thất bại hoặc đã bị hủy. Bạn có thể đặt vé lại.', icon: CircleX, variant: 'danger' },
  EXPIRED: { label: 'Hết hạn', title: 'Đơn đặt vé đã hết hạn', detail: 'Đã hết thời gian thanh toán. Hãy chọn suất và ghế để đặt vé lại.', icon: Hourglass, variant: 'neutral' },
} satisfies Record<PaymentState, { label: string; title: string; detail: string; icon: typeof Clock3; variant: BadgeVariant }>;

// Lần trả vừa rồi hỏng nhưng đơn còn hạn: khác với đơn đã kết thúc vì vẫn trả tiếp được.
const retryDisplay = { label: 'Chưa thanh toán', title: 'Thanh toán chưa thành công', detail: 'Ghế của bạn vẫn được giữ. Hãy thử lại hoặc chọn cách thanh toán khác trước khi hết hạn.', icon: CircleAlert, variant: 'warning' } satisfies { label: string; title: string; detail: string; icon: typeof Clock3; variant: BadgeVariant };

/** Trang đọc riêng, không bao giờ phát lệnh tạo hoặc xác nhận thanh toán. */
function PaymentResult({ bookingCode, userId }: { bookingCode: string; userId: number }) {
  const result = usePaymentResult(userId, bookingCode);
  // Các nền tảng có thể trả về trước khi callback cập nhật DB.
  if (result.isPending) return <PageLoader label="Đang kiểm tra trạng thái thanh toán…" />;
  // Cùng nội dung cho đơn không tồn tại và đơn không thuộc tài khoản hiện tại.
  if (result.error instanceof AppApiError && [403, 404].includes(result.error.status)) {
    return <EmptyState title="Không tìm thấy đơn trong tài khoản này" description="Kiểm tra lại liên kết hoặc đăng nhập bằng tài khoản đã đặt vé." />;
  }
  if (result.isError) {
    return <ErrorState title="Chưa thể xác minh thanh toán" message="Vui lòng kiểm tra kết nối và kiểm tra lại. Không thanh toán lại nếu bạn đã bị trừ tiền." onRetry={() => void result.refetch()} />;
  }
  const payment = result.data;
  // Chỉ đơn còn chờ mới được mời thanh toán lại.
  const canRetry = payment.status === 'PENDING' && payment.isLastAttemptFailed === true;
  const display = canRetry ? retryDisplay : displays[payment.status];
  if (!display) return <ErrorState title="Chưa thể xác minh thanh toán" message="Máy chủ chưa cung cấp trạng thái hợp lệ." onRetry={() => void result.refetch()} />;
  const StatusIcon = display.icon;
  const method = readCustomerPaymentMethod(payment.paymentMethod);
  return (
    <section className="mx-auto max-w-xl space-y-5 rounded-xl border border-app-border bg-app-surface p-5 sm:p-8">
      <div role="status" className="space-y-3">
        <Badge variant={display.variant} size="md" leadingIcon={<StatusIcon className="h-4 w-4" strokeWidth={1.75} />}>{display.label}</Badge>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{display.title}</h1>
        <p className="text-sm leading-relaxed text-app-secondary">{display.detail}</p>
      </div>
      {/* Tiền đã nhận nhưng không dùng cho đơn: báo ngay để khách không trả thêm lần nữa. */}
      {payment.hasPendingRefund && (
        <p role="status" className="rounded-lg bg-surface-warning-bg p-3 text-sm text-surface-warning-text">
          Có một khoản tiền của đơn này đang chờ hoàn lại cho bạn. Xem chi tiết trong lịch sử đặt vé.
        </p>
      )}
      {/* Chỉ hiển thị mã và dữ liệu giao dịch sau khi backend đã xác minh quyền. */}
      <dl className="divide-y divide-app-border rounded-lg border border-app-border bg-app-subtle px-4 text-sm">
        <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Mã đơn</dt><dd className="break-all font-mono font-semibold">{payment.bookingCode}</dd></div>
        {method && <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Phương thức</dt><dd>{method.label}</dd></div>}
        {canRetry && payment.expiredAt && <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Giữ ghế đến</dt><dd>{formatVietnamDateTime(payment.expiredAt)}</dd></div>}
        {payment.status === 'PAID' && payment.transactionCode && <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Mã giao dịch</dt><dd className="break-all font-mono">{payment.transactionCode}</dd></div>}
        {payment.status === 'PAID' && payment.paymentDate && <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Thời điểm</dt><dd>{formatVietnamDateTime(payment.paymentDate)}</dd></div>}
      </dl>
      <div className="flex flex-wrap items-center gap-3">
        {payment.status === 'PAID' && (
          <Link to={'/account/bookings/' + payment.bookingId} className="rounded-sm py-2 text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Xem vé của đơn</Link>
        )}
        {/* Trả hỏng thì đường chính là chọn lại cách thanh toán. */}
        {canRetry && (
          <Link to={checkoutHref(payment.bookingId)} className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-brand">
            Chọn cách thanh toán khác
          </Link>
        )}
        {payment.status === 'PENDING' && !canRetry && (
          <>
            <Button onClick={() => void result.refetch()} isLoading={result.isFetching}>Kiểm tra lại</Button>
            <Link to={checkoutHref(payment.bookingId)} className="rounded-sm py-2 text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Về bước thanh toán</Link>
          </>
        )}
        <Link to="/showtimes" className="rounded-sm py-2 text-sm font-semibold text-app-secondary hover:underline focus-visible:outline-brand">Về lịch chiếu</Link>
      </div>
    </section>
  );
}

/** Đọc mã trong URL trả về; ProtectedRoute giữ đích qua đăng nhập lại. */
export default function PaymentResultPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const code = parsePaymentBookingCode(params.get('bookingCode'));
  return (
    <div className="px-4 py-8 sm:py-12">
      {user && code ? <PaymentResult key={user.id + ':' + code} userId={user.id} bookingCode={code} /> : (
        <EmptyState title="Thiếu mã đơn thanh toán" description="Hãy mở lại liên kết kết quả của đơn vừa đặt." action={<Link to="/showtimes" className="font-semibold text-brand-text-light">Xem lịch chiếu</Link>} />
      )}
    </div>
  );
}
