import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { AppApiError } from '../../core/types/api.types';
import { formatCurrencyVnd } from '../../core/utils/formatters';
import { getConcessions } from '../booking/services/bookingApi';
import { TicketTypeSection } from '../booking/components/TicketTypeSection';
import { sumSeatPrices, toSeatAudiences, type AudienceBySeat } from '../booking/services/seatPricing';
import { BookingClock } from '../booking/components/BookingClock';
import {
  MAX_CONCESSION_LINES,
  MAX_CONCESSION_QUANTITY,
  type BookingShowtime,
  type ConcessionLine,
  type SeatReservation,
} from '../booking/types/booking.types';
import { createStaffOrder, searchCustomers, type PosCustomer } from './posApi';

/** Khách vãng lai là mặc định; tổng cuối luôn do backend xác nhận. */
export function PosOrderForm({
  showtime,
  hold,
  pendingKey,
  onBack,
  onCreated,
  onStartCreate,
  onFinishCreate,
}: {
  showtime: BookingShowtime;
  hold: SeatReservation;
  pendingKey: string;
  onBack: () => void;
  onCreated: (id: number) => void;
  onStartCreate: () => void;
  onFinishCreate: () => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [customers, setCustomers] = useState<PosCustomer[]>([]);
  const [customer, setCustomer] = useState<PosCustomer | null>(null);
  const [cart, setCart] = useState<ConcessionLine[]>([]);
  // Loại vé theo ghế; nhân viên xem thẻ của khách rồi mới chọn vé giảm giá.
  const [audiences, setAudiences] = useState<AudienceBySeat>({});
  const [message, setMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);
  const [isUnknown, setIsUnknown] = useState(
    () => sessionStorage.getItem(pendingKey)?.startsWith('pending:') ?? false,
  );
  const lock = useRef(false);
  const catalog = useQuery({
    queryKey: ['booking-concessions'],
    queryFn: ({ signal }) => getConcessions(signal),
  });

  async function search() {
    if (!keyword.trim() || lock.current) return;
    lock.current = true;
    setIsWorking(true);
    setMessage('');
    try {
      const matches = await searchCustomers(keyword.trim());
      setCustomers(matches);
      if (!matches.length) setMessage('Không tìm thấy khách hàng.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Không tìm được khách hàng.',
      );
    } finally {
      lock.current = false;
      setIsWorking(false);
    }
  }

  async function create() {
    if (
      lock.current ||
      isUnknown ||
      !hold.expiredAt ||
      Date.parse(hold.expiredAt) <= Date.now()
    )
      return;
    // Lưu dấu trước khi gửi; reload không được tạo đơn thứ hai khi kết quả chưa rõ.
    try {
      sessionStorage.setItem(
        pendingKey,
        'pending:' + Date.now() + ':' + hold.seatIds.join(','),
      );
    } catch {
      setMessage(
        'Không thể lưu phiên bán vé. Hãy kiểm tra cài đặt trình duyệt.',
      );
      return;
    }
    lock.current = true;
    setIsWorking(true);
    setMessage('');
    onStartCreate();
    try {
      const order = await createStaffOrder(
        showtime.id,
        hold.seatIds,
        cart,
        customer?.id,
        toSeatAudiences(hold.seatIds, audiences),
      );
      sessionStorage.setItem(pendingKey, String(order.id));
      onCreated(order.id);
    } catch (error) {
      if (
        !(error instanceof AppApiError) ||
        error.status === 0 ||
        error.status >= 500 ||
        error.status === 408
      ) {
        setIsUnknown(true);
        setMessage(
          'Chưa nhận được kết quả. Hãy kiểm tra đơn tại quầy trước khi tạo lại.',
        );
      } else {
        sessionStorage.removeItem(pendingKey);
        setMessage(error.message);
      }
    } finally {
      lock.current = false;
      setIsWorking(false);
      onFinishCreate();
    }
  }

  const products = catalog.data ?? [];
  const hasInvalidCart = cart.some((line) => {
    const product = products.find((item) => item.id === line.productId);
    return !product || line.quantity > product.stockQuantity;
  });
  function changeQuantity(productId: number, quantity: number) {
    setCart((current) => {
      const rest = current.filter((item) => item.productId !== productId);
      return quantity > 0 ? [...rest, { productId, quantity }] : rest;
    });
  }

  return (
    <div className="space-y-5">
      {hold.expiredAt && <BookingClock expiredAt={hold.expiredAt} />}
      <TicketTypeSection
        showtime={showtime}
        seatIds={hold.seatIds}
        audiences={audiences}
        isDisabled={isWorking || isUnknown}
        onChange={(seatId, audience) =>
          setAudiences((current) => ({ ...current, [seatId]: audience }))
        }
      />
      <p className="flex flex-wrap justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-5 py-3">
        Tiền vé{' '}
        <strong className="font-mono font-tabular">
          {formatCurrencyVnd(sumSeatPrices(showtime, hold.seatIds, audiences))}
        </strong>
      </p>
      <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
        <h2 className="text-lg font-semibold">Khách hàng</h2>
        <p>Không chọn khách để bán vé vãng lai.</p>
        <label htmlFor="pos-customer">Email hoặc số điện thoại</label>
        <div className="flex flex-wrap gap-2">
          <input
            id="pos-customer"
            className="min-w-0 flex-1 rounded-lg border border-app-border-strong px-3 py-2"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <button
            disabled={isWorking || !keyword.trim()}
            onClick={() => void search()}
            className="rounded-lg border border-app-border-strong px-4 py-2"
          >
            Tìm khách
          </button>
        </div>
        {customers.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setCustomer(item);
              setCustomers([]);
            }}
            className="block w-full rounded-lg border border-app-border p-3 text-left"
          >
            {item.fullName} · {item.email}
          </button>
        ))}
        {customer && (
          <p>
            Đã chọn: {customer.fullName} · {customer.loyaltyPoints} điểm{' '}
            <button onClick={() => setCustomer(null)} className="underline">
              Bỏ chọn
            </button>
          </p>
        )}
      </section>
      <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-5">
        <h2 className="text-lg font-semibold">Bắp nước</h2>
        {catalog.isPending && <p>Đang tải sản phẩm…</p>}
        {catalog.isError && (
          <p role="alert">
            Không tải được sản phẩm.{' '}
            <button onClick={() => void catalog.refetch()}>Thử lại</button>
          </p>
        )}
        {catalog.isSuccess && !products.length && (
          <p>Không có sản phẩm đang bán.</p>
        )}
        {products.map((product) => {
          const quantity =
            cart.find((item) => item.productId === product.id)?.quantity ?? 0;
          return (
            <div
              key={product.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border py-2"
            >
              <span>
                {product.name} · {formatCurrencyVnd(product.price)}{' '}
                {product.stockQuantity === 0 && '· Hết hàng'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  aria-label={'Giảm ' + product.name}
                  disabled={!quantity}
                  onClick={() => changeQuantity(product.id, quantity - 1)}
                >
                  −
                </button>
                <output>{quantity}</output>
                <button
                  aria-label={'Tăng ' + product.name}
                  disabled={
                    quantity >=
                      Math.min(
                        product.stockQuantity,
                        MAX_CONCESSION_QUANTITY,
                      ) ||
                    (!quantity && cart.length >= MAX_CONCESSION_LINES)
                  }
                  onClick={() => changeQuantity(product.id, quantity + 1)}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
        {hasInvalidCart && (
          <p role="alert">Một số sản phẩm không còn đủ hàng.</p>
        )}
      </section>
      {message && <p role="alert">{message}</p>}
      {isUnknown && (
        <p>Không gửi lại yêu cầu khi chưa xác minh trạng thái đơn.</p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          disabled={isWorking || isUnknown}
          onClick={onBack}
          className="rounded-lg border border-app-border-strong px-4 py-2"
        >
          Quay lại ghế
        </button>
        <button
          disabled={
            isWorking ||
            isUnknown ||
            (cart.length > 0 && (catalog.isPending || catalog.isError)) ||
            hasInvalidCart
          }
          onClick={() => void create()}
          className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50"
        >
          Tạo đơn
        </button>
      </div>
    </div>
  );
}
