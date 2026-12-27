import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { AppApiError } from '../../core/types/api.types';
import { Button } from '../../shared/components/Button';
import { BookingClock } from '../booking/components/BookingClock';
import { OrderTotals } from '../booking/components/OrderTotals';
import { TicketTypeSection } from '../booking/components/TicketTypeSection';
import { useBookingQuote } from '../booking/hooks/useBookingQuote';
import { getConcessions } from '../booking/services/bookingApi';
import { areConcessionsAvailable } from '../booking/services/bookingDraft';
import { toSeatAudiences, type AudienceBySeat } from '../booking/services/seatPricing';
import type { BookingShowtime, ConcessionLine, SeatReservation } from '../booking/types/booking.types';
import { PosConcessions } from './PosConcessions';
import { PosCustomerPicker } from './PosCustomerPicker';
import { PosDiscounts } from './PosDiscounts';
import { createStaffOrder, getStaffQuote, type PosCustomer, type StaffOrderRequest } from './posApi';

interface PosOrderFormProps {
  showtime: BookingShowtime;
  hold: SeatReservation;
  pendingKey: string;
  onBack: () => void;
  onCreated: (id: number) => void;
  onStartCreate: () => void;
  onFinishCreate: () => void;
}

/** Loại vé, khách, bắp nước và ưu đãi của đơn tại quầy; tổng tiền luôn do máy chủ tính. */
export function PosOrderForm({ showtime, hold, pendingKey, onBack, onCreated, onStartCreate, onFinishCreate }: PosOrderFormProps) {
  const [customer, setCustomer] = useState<PosCustomer | null>(null);
  const [cart, setCart] = useState<ConcessionLine[]>([]);
  const [promotionCode, setPromotionCode] = useState('');
  const [points, setPoints] = useState(0);
  // Loại vé theo ghế; nhân viên xem thẻ của khách rồi mới chọn vé giảm giá.
  const [audiences, setAudiences] = useState<AudienceBySeat>({});
  const [message, setMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  // Lần gửi trước mất phản hồi thì không cho tạo lại, kể cả sau khi tải lại trang.
  const [isUnknown, setIsUnknown] = useState(
    () => sessionStorage.getItem(pendingKey)?.startsWith('pending:') ?? false,
  );
  const lock = useRef(false);
  const { cinemaId } = showtime.room;
  const catalog = useQuery({
    queryKey: ['booking-concessions', cinemaId],
    queryFn: ({ signal }) => getConcessions(cinemaId, signal),
    // Kho đổi liên tục theo từng đơn nên không dùng lại số cũ.
    staleTime: 0,
  });
  const isCartReady = cart.length === 0 || (catalog.isSuccess && areConcessionsAvailable(cart, catalog.data));

  // Cùng một nội dung cho cả xem trước tiền và tạo đơn, nên hai số không thể khác nhau.
  const request: StaffOrderRequest = {
    showtimeId: showtime.id,
    seatIds: hold.seatIds,
    audiences: toSeatAudiences(hold.seatIds, audiences),
    concessions: cart,
    // Mã và điểm chỉ dành cho khách có tài khoản.
    ...(customer && {
      customerId: customer.id,
      promotionCode: promotionCode || undefined,
      pointsToUse: points || undefined,
    }),
  };
  const { quote, isCurrent } = useBookingQuote(request, isCartReady && !isWorking && !isUnknown, getStaffQuote);
  const isLocked = isWorking || isUnknown;

  function selectCustomer(next: PosCustomer | null) {
    setCustomer(next);
    // Ưu đãi của khách trước không được chuyển sang khách sau.
    setPromotionCode('');
    setPoints(0);
  }

  async function create() {
    // Ghế hết hạn hoặc đang gửi dở thì không tạo đơn.
    if (lock.current || isUnknown || !hold.expiredAt || Date.parse(hold.expiredAt) <= Date.now()) return;
    // Lưu dấu trước khi gửi; tải lại trang không được tạo đơn thứ hai khi kết quả chưa rõ.
    try {
      sessionStorage.setItem(pendingKey, 'pending:' + Date.now() + ':' + hold.seatIds.join(','));
    } catch {
      setMessage('Không thể lưu phiên bán vé. Hãy kiểm tra cài đặt trình duyệt.');
      return;
    }
    lock.current = true;
    setIsWorking(true);
    setMessage('');
    onStartCreate();
    try {
      const order = await createStaffOrder(request);
      sessionStorage.setItem(pendingKey, String(order.id));
      onCreated(order.id);
    } catch (error) {
      // Mất mạng hoặc lỗi máy chủ: đơn có thể đã được tạo nên phải kiểm tra trước.
      if (!(error instanceof AppApiError) || error.status === 0 || error.status >= 500 || error.status === 408) {
        setIsUnknown(true);
        setMessage('Chưa nhận được kết quả. Hãy kiểm tra đơn tại quầy trước khi tạo lại.');
      } else {
        // Máy chủ từ chối rõ ràng: sửa rồi gửi lại được, tải lại kho và tiền cho đúng.
        sessionStorage.removeItem(pendingKey);
        setMessage(error.message);
        void catalog.refetch();
        void quote.refetch();
      }
    } finally {
      lock.current = false;
      setIsWorking(false);
      onFinishCreate();
    }
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-5">
        <TicketTypeSection
          showtime={showtime}
          seatIds={hold.seatIds}
          audiences={audiences}
          isDisabled={isLocked}
          onChange={(seatId, audience) => setAudiences((current) => ({ ...current, [seatId]: audience }))}
        />
        <PosConcessions catalog={catalog} cart={cart} isDisabled={isLocked} onChange={setCart} />
        <PosCustomerPicker customer={customer} isDisabled={isLocked} onChange={selectCustomer} />
        {/* Đổi key theo khách để ô nhập mã không giữ nội dung của khách trước. */}
        {customer && (
          <PosDiscounts
            key={customer.id}
            customer={customer}
            promotionCode={promotionCode}
            points={points}
            isDisabled={isLocked}
            onPromotionChange={setPromotionCode}
            onPointsChange={setPoints}
          />
        )}
      </div>
      <section aria-label="Tổng tiền" className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5 lg:sticky lg:top-24">
        {hold.expiredAt && <BookingClock expiredAt={hold.expiredAt} />}
        {isCartReady
          ? <OrderTotals quote={quote.data} seatCount={hold.seatIds.length} requestedPoints={request.pointsToUse ?? 0} isCurrent={isCurrent} error={quote.error} onRetry={() => void quote.refetch()} />
          : <p role="alert" className="text-sm text-surface-danger-text">Một số sản phẩm không còn đủ hàng, hãy giảm số lượng.</p>}
        {message && <p role="alert" className="text-sm text-surface-danger-text">{message}</p>}
        {isUnknown && <p className="text-sm">Không gửi lại yêu cầu khi chưa xác minh trạng thái đơn.</p>}
        <Button isFullWidth isLoading={isWorking} disabled={isUnknown || !isCartReady || !isCurrent} onClick={() => void create()}>Tạo đơn</Button>
        <Button variant="outline" isFullWidth disabled={isLocked} onClick={onBack}>Quay lại ghế</Button>
      </section>
    </div>
  );
}
