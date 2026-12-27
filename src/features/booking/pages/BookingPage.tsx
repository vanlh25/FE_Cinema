import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../core/auth/useAuth';
import { formatVietnamDateTime } from '../../../core/utils/formatters';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { BookingClock } from '../components/BookingClock';
import { BookingReview } from '../components/BookingReview';
import { ConcessionSelection } from '../components/ConcessionSelection';
import { PendingOrderNotice } from '../components/PendingOrderNotice';
import { SeatSelection } from '../components/SeatSelection';
import { useBookingSeats } from '../hooks/useBookingSeats';
import { useClaimGuestHold } from '../hooks/useClaimGuestHold';
import { usePendingOrder } from '../hooks/usePendingOrder';
import { bookingScope, readPendingSeats } from '../services/bookingDraft';
import { GUEST_BUYER, toBuyerId, type BuyerId } from '../services/buyer';
import { bookingHref, type BookingStep } from '../services/bookingRoutes';

// Tên các bước dùng thống nhất ở tiêu đề và thanh tiến trình.
const steps: readonly { id: BookingStep; label: string }[] = [
  { id: 'seats', label: 'Chọn ghế' },
  { id: 'concessions', label: 'Bắp nước' },
  { id: 'review', label: 'Xác nhận đơn' },
];

/** Phiên đặt của tài khoản hoặc của khách chưa đăng nhập. */
function BookingContent({ userId, showtimeId, step }: { userId: BuyerId; showtimeId: number; step: BookingStep }) {
  const seatState = useBookingSeats(userId, showtimeId);
  // Hủy đơn cũ có thể trả lại ghế của chính suất này nên phải tải lại sơ đồ.
  const pendingOrder = usePendingOrder(userId, seatState.resync);
  const scope = bookingScope(userId, showtimeId);
  const hold = seatState.activeHold;
  // Cùng một phiên giữ cho phép reload giỏ mà không trộn với lần giữ mới.
  const holdKey = hold?.expiredAt ? hold.expiredAt + ':' + [...hold.seatIds].sort((a, b) => a - b).join(',') : '';
  const pending = readPendingSeats(scope);
  const showtime = seatState.showtime.data;
  const shouldCheckHold = step !== 'seats' && !pending;
  // Tải cấu trúc và quyền giữ trước khi cho truy cập lại các bước sau.
  if (seatState.showtime.isPending || (shouldCheckHold && seatState.reservation.isPending)) return <PageLoader label="Đang tải phiên đặt vé…" />;
  if (!showtime || seatState.showtime.isError) return <ErrorState title="Không thể tải suất chiếu" message={seatState.showtime.error?.message ?? 'Vui lòng thử lại.'} onRetry={() => void seatState.showtime.refetch()} />;
  if (shouldCheckHold && seatState.reservation.isError) return <ErrorState title="Không thể xác nhận ghế đang giữ" message={seatState.reservation.error?.message ?? 'Vui lòng thử lại.'} onRetry={seatState.resync} />;
  if (shouldCheckHold && !hold) {
    return <EmptyState title="Bạn chưa giữ ghế hoặc phiên đã hết hạn" description="Hãy chọn và giữ ghế để tiếp tục." action={<Link className="font-semibold text-brand" to={bookingHref('seats', showtimeId)}>Quay lại chọn ghế</Link>} />;
  }

  // Không bắt đầu bước khác trong khi một yêu cầu tạo đơn chưa rõ kết quả.
  if (pending && step !== 'review') {
    return <EmptyState title="Cần kiểm tra đơn đang gửi" description="Xác minh đơn trước khi thay đổi ghế hoặc bắp nước." action={<Link className="font-semibold text-brand" to={bookingHref('review', showtimeId)}>Kiểm tra đơn</Link>} />;
  }
  const isGuest = userId === GUEST_BUYER;
  const title = steps.find((item) => item.id === step)?.label;
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-14 pt-7 sm:px-6 sm:pt-10 lg:px-8">
      <ol aria-label="Các bước đặt vé" className="flex flex-wrap gap-2 border-b border-app-border pb-4 text-sm font-medium">
        {steps.map((item) => (
          <li key={item.id} aria-current={item.id === step ? 'step' : undefined} className={item.id === step ? 'rounded-lg bg-brand-soft-light px-3 py-2 text-brand-text-light' : 'px-3 py-2 text-app-secondary'}>
            {item.label}
          </li>
        ))}
      </ol>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 break-words text-sm text-app-secondary">{showtime.movie.title} · {showtime.room.name} · {formatVietnamDateTime(showtime.publicStartTime)}</p>
        </div>
        {hold?.expiredAt && <BookingClock expiredAt={hold.expiredAt} />}
      </header>
      {/* Báo sớm từ lúc chọn ghế, không đợi tới khi tạo đơn mới bị từ chối. */}
      {step !== 'concessions' && !pending && <PendingOrderNotice state={pendingOrder} />}
      {step === 'seats' && <SeatSelection showtime={showtime} seatState={seatState} isGuest={isGuest} />}
      {step === 'concessions' && <ConcessionSelection key={holdKey} scope={scope} holdKey={holdKey} showtimeId={showtimeId} cinemaId={showtime.room.cinemaId} />}
      {step === 'review' && <BookingReview buyerId={userId} showtime={showtime} hold={hold} scope={scope} holdKey={holdKey} onRefreshHold={() => {
        // Đơn bị từ chối có thể do ghế hết hạn hoặc do còn đơn chờ, nên kiểm tra cả hai.
        seatState.resync();
        pendingOrder.refresh();
      }} />}
    </div>
  );
}

/** Chuyển ghế của khách sang tài khoản vừa đăng nhập xong mới mở các bước đặt vé. */
function BookingEntry(props: { userId: BuyerId; showtimeId: number; step: BookingStep }) {
  const isClaiming = useClaimGuestHold(props.userId, props.showtimeId);
  return isClaiming ? <PageLoader label="Đang chuyển ghế sang tài khoản…" /> : <BookingContent {...props} />;
}

/** Mở cho khách và tài khoản khách hàng, kiểm tra ID trước mọi yêu cầu. */
export default function BookingPage({ step }: { step: BookingStep }) {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const showtimeId = parsePublicId(params.get('showtimeId'));
  const buyerId = toBuyerId(user);
  if (showtimeId === null) {
    return <EmptyState title="Chưa chọn suất chiếu" action={<Link className="font-semibold text-brand" to="/showtimes">Xem lịch chiếu</Link>} />;
  }
  // Đổi tài khoản hoặc suất sẽ không tái dùng state bản nháp của suất trước.
  return <BookingEntry key={buyerId + ':' + showtimeId} userId={buyerId} showtimeId={showtimeId} step={step} />;
}
