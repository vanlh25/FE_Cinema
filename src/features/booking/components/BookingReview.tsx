import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { AGE_RATINGS } from '../../../shared/utils/ageRating';
import { checkBookingPromotion, createBooking, getConcessions, getLoyalty, recoverPendingBooking } from '../services/bookingApi';
import { areConcessionsAvailable, readCart, readPendingSeats, writeCart, writePendingSeats } from '../services/bookingDraft';
import { GUEST_BUYER, type BuyerId } from '../services/buyer';
import { createReviewSchema, EMPTY_REVIEW, type ReviewValues } from '../services/reviewSchema';
import { bookingHref, bookingReceiptHref } from '../services/bookingRoutes';
import { MAX_BOOKING_SEATS, type BookingShowtime, type CreatedBooking, type SeatReservation } from '../types/booking.types';
import { useBookingQuote } from '../hooks/useBookingQuote';
import { DiscountSection } from './DiscountSection';
import { GuestInfoSection } from './GuestInfoSection';
import { OrderTotals } from './OrderTotals';
import { TicketPolicyNote } from './TicketPolicyNote';

interface BookingReviewProps {
  // Tài khoản hoặc khách chưa đăng nhập.
  buyerId: BuyerId;
  showtime: BookingShowtime;
  hold: SeatReservation | undefined;
  holdKey: string;
  scope: string;
  onRefreshHold: () => void;
}

/** Chốt các tùy chọn trước khi tạo đơn; backend là nguồn giá cuối cùng. */
export function BookingReview({ buyerId, showtime, hold, holdKey, scope, onRefreshHold }: BookingReviewProps) {
  const navigate = useNavigate();
  // Intent chỉ chứa ID ghế, giữ qua reload khi kết quả POST chưa biết.
  const [pending, setPending] = useState(() => readPendingSeats(scope));
  const [hasCheckedPending, setHasCheckedPending] = useState(false);
  const cart = readCart(scope, holdKey);
  const [feedback, setFeedback] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const inFlight = useRef(false);
  const isGuest = buyerId === GUEST_BUYER;
  const { ageRating } = showtime.movie;
  const form = useForm<ReviewValues>({
    resolver: zodResolver(createReviewSchema({ isGuest, needsAgeConfirm: AGE_RATINGS[ageRating].confirm !== null })),
    defaultValues: EMPTY_REVIEW,
  });
  const { handleSubmit, getValues, setError, clearErrors, watch } = form;
  // Máy chủ báo email đã có tài khoản thì mời đăng nhập ngay trong form
  const [mustLogin, setMustLogin] = useState(false);
  const voucher = watch('voucher').trim().toUpperCase();
  const redeem = watch('redeem');
  const typedPoints = watch('points').trim();
  const catalog = useQuery({ queryKey: ['booking-concessions'], queryFn: ({ signal }) => getConcessions(signal), staleTime: 0 });
  const loyalty = useQuery({ queryKey: ['booking-loyalty', scope], queryFn: ({ signal }) => getLoyalty(signal), staleTime: 0, enabled: !isGuest });
  const checkVoucher = useMutation({ mutationFn: (code: string) => checkBookingPromotion(code, showtime.movieId) });
  // Chỉ báo mã khớp với nội dung người dùng đang gõ là đã xác minh.
  const checked = checkVoucher.data?.code === voucher ? checkVoucher.data : undefined;
  const products = catalog.data ?? [];
  const pointBalance = loyalty.data?.loyaltyPoints ?? 0;
  const isCartReady = cart.length === 0 || (catalog.isSuccess && areConcessionsAvailable(cart, products));
  const seatIds = hold?.seatIds ?? [];
  const seatNames = showtime.seats.filter((seat) => seatIds.includes(seat.seatId)).map((seat) => seat.row + seat.column);
  const isHoldValid = !!hold?.expiredAt && seatIds.length > 0 && seatIds.length <= MAX_BOOKING_SEATS
    && Date.parse(hold.expiredAt) > Date.now() && Date.parse(showtime.publicStartTime) > Date.now()
    && (showtime.status === 'ACTIVE' || showtime.status === 'SCHEDULED');

  // Lựa chọn hiện tại, dùng y nguyên cho cả xem trước tiền và tạo đơn.
  const order = {
    showtimeId: showtime.id, seatIds, concessions: cart, promotionCode: checked?.code,
    pointsToUse: !redeem && /^\d+$/.test(typedPoints) && Number(typedPoints) <= pointBalance ? Number(typedPoints) || undefined : undefined,
    redeemConcessionId: Number(redeem) || undefined,
  };
  const { quote, isCurrent } = useBookingQuote(order, isHoldValid && !pending);

  // Chuyển đến trang đọc xác nhận, không gọi tạo giao dịch thanh toán.
  function showCreated(booking: CreatedBooking) {
    writePendingSeats(scope, null);
    writeCart(scope, holdKey, []);
    navigate(bookingReceiptHref(booking.id), { replace: true });
  }

  async function recover(seats: number[]) {
    // Với mất kết nối không biết POST đã commit chưa, chỉ tra đơn trước.
    const booking = await recoverPendingBooking(buyerId, showtime.id, seats);
    if (booking) {
      showCreated(booking);
      return;
    }
    // Không xác nhận thành công hoặc tự động gửi lại khi chưa thấy đơn.
    setHasCheckedPending(true);
    setFeedback('Chưa tìm thấy đơn. Bạn có thể kiểm tra lại hoặc tiếp tục theo trạng thái giữ ghế hiện tại.');
    onRefreshHold();
  }

  async function checkEnteredVoucher() {
    // Mã đã sửa sau khi kiểm tra không kế thừa kết quả của mã cũ.
    const code = getValues('voucher').trim();
    if (!code || code.length > 50) {
      setError('voucher', { message: 'Nhập mã ưu đãi từ 1 đến 50 ký tự.' });
      return;
    }
    try {
      clearErrors('voucher');
      await checkVoucher.mutateAsync(code);
    } catch (error) {
      setError('voucher', { message: error instanceof Error ? error.message : 'Không thể kiểm tra mã.' });
    }
  }

  const submit = handleSubmit(async (values) => {
    // Ref khóa trước await, kể cả hai lần Enter trong cùng một khung hình.
    if (inFlight.current || !isHoldValid || !isCartReady || pending) return;
    const redeemId = Number(values.redeem);
    const points = values.redeem ? 0 : Number(values.points);
    if (!Number.isSafeInteger(points) || points > pointBalance) {
      setError('points', { message: 'Số điểm vượt số dư hiện có.' });
      return;
    }
    if (values.redeem) {
      const product = products.find((item) => item.id === redeemId);
      // Số điểm thực trừ bị giới hạn theo tỉ lệ đơn nên máy chủ mới là nơi xác định đủ điểm.
      if (!product || product.stockQuantity < 1 || pointBalance <= 0) {
        setError('redeem', { message: 'Không đủ điểm hoặc sản phẩm không còn hàng.' });
        return;
      }
    }
    inFlight.current = true;
    setIsWorking(true);
    setFeedback('');
    try {
      // Mã gõ mà chưa áp dụng thì tổng tiền đang hiện chưa trừ, phải cho khách xem lại trước.
      if (values.voucher && !checked) {
        await checkVoucher.mutateAsync(values.voucher);
        setFeedback('Đã áp dụng mã. Hãy xem lại tổng tiền rồi tạo đơn.');
        return;
      }
      // Không gửi POST nếu thời hạn đã qua trong lúc kiểm mã.
      if (!hold?.expiredAt || Date.parse(hold.expiredAt) <= Date.now()) {
        setFeedback('Đã hết thời gian giữ ghế. Hãy quay lại chọn ghế.');
        return;
      }
      // Lưu dấu vết trước POST để không tạo lại một đơn chưa rõ kết quả.
      setHasCheckedPending(false);
      setPending(seatIds);
      writePendingSeats(scope, seatIds);
      try {
        const { fullName, phone, email, isAgeConfirmed, isTermsAccepted } = values;
        showCreated(await createBooking(isGuest
          ? { ...order, guest: { fullName, phone, email, isAgeConfirmed, isTermsAccepted } }
          : order));
      } catch (error) {
        // Lỗi xác định (4xx) không commit; lỗi mạng/5xx có thể mất phản hồi sau commit.
        if (error instanceof AppApiError && error.status >= 400 && error.status < 500) {
          setPending(null);
          writePendingSeats(scope, null);
          setFeedback(error.message);
          setMustLogin(error.code === 'ACCOUNT_EXISTS');
          onRefreshHold();
          void quote.refetch();
          if (error.code.includes('STOCK') || error.code.includes('CONCESSION')) void catalog.refetch();
          if (error.code === 'INSUFFICIENT_POINTS') void loyalty.refetch();
        } else {
          await recover(seatIds);
        }
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Không thể xác minh yêu cầu.');
    } finally {
      inFlight.current = false;
      setIsWorking(false);
    }
  });

  // UI phục hồi không bao giờ gọi lại POST; có thể kiểm lại ngay sau reload.
  if (pending) {
    return (
      <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
        <h2 className="text-xl font-semibold">{isWorking ? 'Đang xác nhận đơn' : 'Kiểm tra đơn đặt vé'}</h2>
        <p className="text-sm text-app-secondary">{feedback || (isWorking
          ? 'Đang đối chiếu đơn với máy chủ.'
          : 'Chưa nhận được kết quả tạo đơn. Hãy kiểm tra trạng thái trước khi thử lại.')}</p>
        {!isWorking && (
          <div className="flex flex-wrap gap-3">
            <Button onClick={async () => {
              if (inFlight.current) return;
              inFlight.current = true;
              setIsWorking(true);
              try { await recover(pending); } catch { setFeedback('Không thể kiểm tra đơn. Vui lòng thử lại.'); }
              finally { inFlight.current = false; setIsWorking(false); }
            }}>Kiểm tra lại</Button>
            {hasCheckedPending && isHoldValid && pending.every((id) => seatIds.includes(id)) && (
              <Button variant="outline" onClick={() => {
                // Backend vẫn xác nhận toàn bộ ghế đang ở trạng thái HOLDING của tài khoản.
                setPending(null);
                writePendingSeats(scope, null);
              }}>Quay lại tóm tắt</Button>
            )}
            {hasCheckedPending && !isHoldValid && (
              <Button variant="outline" onClick={() => {
                // Đã kiểm tra lịch sử mà không thấy đơn; không giữ chặn một phiên đã hết hạn.
                writePendingSeats(scope, null);
                navigate(bookingHref('seats', showtime.id), { replace: true });
              }}>Quay lại chọn ghế</Button>
            )}
          </div>
        )}
      </section>
    );
  }

  const redeemProduct = products.find((product) => product.id === Number(redeem));
  return (
    <form noValidate onSubmit={submit} className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {/* Khách nhập thông tin nhận vé; mã ưu đãi và điểm chỉ dành cho tài khoản. */}
      {isGuest ? (
        <GuestInfoSection form={form} ageRating={ageRating} isDisabled={isWorking} mustLogin={mustLogin} />
      ) : (
        <DiscountSection
          form={form}
          isDisabled={isWorking}
          products={products}
          loyalty={loyalty.data}
          isLoyaltyError={loyalty.isError}
          onReloadLoyalty={() => void loyalty.refetch()}
          appliedCode={checked?.code}
          isCheckingVoucher={checkVoucher.isPending}
          onApplyVoucher={() => void checkEnteredVoucher()}
        />
      )}
      <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
        <h2 className="text-xl font-semibold">Tóm tắt đơn</h2>
        <p className="break-words text-sm">Ghế: {seatNames.join(', ')}</p>
        {cart.length > 0 && (
          <ul className="space-y-1 text-sm text-app-secondary">
            {cart.map((line) => <li key={line.productId}>{products.find((product) => product.id === line.productId)?.name ?? 'Sản phẩm chưa xác minh'} × {line.quantity}</li>)}
          </ul>
        )}
        {redeemProduct && <p className="text-sm text-app-secondary">Đổi điểm cho 1 × {redeemProduct.name}</p>}
        <OrderTotals quote={quote.data} seatCount={seatIds.length} isCurrent={isCurrent} error={quote.error} onRetry={() => void quote.refetch()} />
        {!isCartReady && <p role="alert" className="text-sm text-surface-danger-text">Chưa xác minh được số lượng bắp nước. Hãy kiểm tra lại giỏ.</p>}
        {feedback && <p role="alert" className="text-sm text-surface-danger-text">{feedback}</p>}
        <Button type="submit" isFullWidth isLoading={isWorking} disabled={!isHoldValid || !isCartReady || !isCurrent || checkVoucher.isPending}>Tạo đơn đặt vé</Button>
        <TicketPolicyNote />
        <Link className="inline-block rounded-sm py-2 text-sm font-semibold text-brand focus-visible:outline-brand" to={bookingHref('concessions', showtime.id)}>Chỉnh bắp nước</Link>
      </section>
    </form>
  );
}
