import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import { httpClient } from '../../../core/api/httpClient';
import { AuthContext } from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';

// Không mở kết nối ghế thật và không dựng ảnh QR trong môi trường test.
vi.mock('../../../core/socket/useSeatSocket', () => ({ useSeatSocket: vi.fn(() => ({ isConnected: true })) }));
vi.mock('qrcode', () => ({ toDataURL: vi.fn(async () => 'data:image/png;base64,QA') }));

const expires = new Date(Date.now() + 300_000).toISOString();
const seatMap = {
  id: 17, movieId: 6, movie: { title: 'Đêm ở rạp', ageRating: 'T16' }, publicStartTime: '2099-01-02T13:30:00.000Z',
  status: 'SCHEDULED', room: { name: 'Phòng 2', cinemaId: 5 }, roomType: 'standard', pricePerSeat: 90_000, seatPrices: [{ seatType: 'STANDARD', adult: 90_000, student: 70_000, child: null }],
  seats: [{ seatId: 1, row: 'A', column: 1, status: 'available', isCouple: false, isMaintenance: false, seatType: 'STANDARD', gridRow: 1, gridColumn: 1 }],
};
const quote = { ticketTotal: 90_000, concessionTotal: 0, promotionDiscount: 0, pointsUsed: 0, pointsDiscount: 0, totalAmount: 90_000 };
const paidOrder = {
  bookingId: 95, bookingCode: 'BK-95', status: 'PAID', customerName: 'Khách Lẻ', movieTitle: 'Đêm ở rạp', cinemaName: 'Rạp A',
  cinemaAddress: '1 Đường A', roomName: 'Phòng 2', publicStartTime: seatMap.publicStartTime, seatLabels: 'A1, A2', totalAmount: 180_000,
  expiredAt: null, concessions: [], refunds: [], scheduleChange: null,
  tickets: [
    { id: 1, seatLabel: 'A1', status: 'ACTIVE', isCheckedIn: false, qrCode: 'TKT-1' },
    { id: 2, seatLabel: 'A2', status: 'USED', isCheckedIn: true, qrCode: null },
  ],
};
const customer: IAuthUser = { id: 4, email: 'a@example.test', fullName: 'Khách A', role: EUserRole.CUSTOMER, status: EUserStatus.ACTIVE, phone: null, loyaltyPoints: 0 };
const ok = (data: unknown) => ({ data: { success: true, data } });

/** Hiện địa chỉ và đích quay lại sau đăng nhập. */
function Probe() {
  const { pathname, search, state } = useLocation();
  return <output aria-label="Vị trí">{pathname + search + ' ' + JSON.stringify(state)}</output>;
}

/** Mở ứng dụng với khách chưa đăng nhập hoặc một tài khoản. */
function open(url: string, user: IAuthUser | null = null) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthContext.Provider value={{
        user, isAuthenticated: !!user, isInitializing: false, setSession: vi.fn(), updateProfileIdentity: vi.fn(), clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
      }}>
        <MemoryRouter initialEntries={[url]}><AppRouter /><Probe /></MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const spyGet = () => vi.spyOn(httpClient, 'get');
const spyPost = () => vi.spyOn(httpClient, 'post');

describe('Mua vé không cần tài khoản', () => {
  let get: ReturnType<typeof spyGet>;
  let post: ReturnType<typeof spyPost>;

  beforeEach(() => {
    sessionStorage.clear();
    get = spyGet().mockImplementation(async (url) => {
      if (url === '/showtimes/17') return ok(seatMap);
      if (url.endsWith('/my-hold')) return ok({ seatIds: [1], expiredAt: expires });
      if (url.endsWith('/seats')) return ok({ heldSeatIds: [1], bookedSeatIds: [] });
      if (url === '/bookings/guest-pending') return ok(null);
      if (url === '/guest-orders/BK-95') return ok(paidOrder);
      if (url.startsWith('/payments/status-by-code/')) return ok({ bookingId: 95, bookingCode: 'BK-95', status: 'PAID' });
      if (url === '/users/loyalty-info') return ok({ loyaltyPoints: 0, pointValue: 1, maxDiscountRate: 0.2 });
      return ok([]);
    });
    post = spyPost().mockImplementation(async (url) => {
      if (url === '/bookings/quote') return ok(quote);
      if (url === '/bookings/claim-guest-hold') return ok({ seatIds: [1], expiredAt: expires });
      if (url === '/guest-orders/lookup') return ok(paidOrder);
      return ok({ id: 95, bookingCode: 'BK-95' });
    });
  });

  afterEach(() => vi.restoreAllMocks());

  /** Điền đủ thông tin nhận vé. */
  async function fillInfo(user: ReturnType<typeof userEvent.setup>, emailConfirm = 'khach@example.test') {
    await user.type(await screen.findByLabelText(/^Họ và tên/), 'Khách Lẻ');
    await user.type(screen.getByLabelText(/^Số điện thoại/), '0901 234 567');
    await user.type(screen.getByLabelText(/^Email nhận vé/), 'Khach@example.test');
    await user.type(screen.getByLabelText(/^Nhập lại email/), emailConfirm);
    await user.click(screen.getByRole('checkbox', { name: 'Tất cả người xem đã đủ 16 tuổi.' }));
    await user.click(screen.getByRole('checkbox', { name: /Tôi đồng ý với/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
  }

  it('không hỏi mã ưu đãi hay điểm, báo đủ ô còn thiếu và gửi đúng thông tin khách', async () => {
    const user = open('/booking/review?showtimeId=17');
    expect(await screen.findByRole('heading', { name: 'Thông tin nhận vé' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Mã ưu đãi')).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/users/loyalty-info', expect.anything());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    expect(await screen.findByText('Vui lòng nhập họ và tên.')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng xác nhận độ tuổi của người xem.')).toBeInTheDocument();
    expect(screen.getByText('Bạn cần đồng ý với điều khoản để đặt vé.')).toBeInTheDocument();
    await fillInfo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings', expect.objectContaining({
      showtimeId: 17, seatIds: [1],
      guest: { fullName: 'Khách Lẻ', phone: '0901 234 567', email: 'khach@example.test', isAgeConfirmed: true, isTermsAccepted: true },
    })));
  });

  it('chặn khi hai email khác nhau', async () => {
    const user = open('/booking/review?showtimeId=17');
    await fillInfo(user, 'khac@example.test');
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    expect(await screen.findByText('Hai email chưa giống nhau.')).toBeInTheDocument();
    expect(post.mock.calls.every(([url]) => url !== '/bookings')).toBe(true);
  });

  it('email đã có tài khoản thì mời đăng nhập và nhớ đúng bước đang đặt', async () => {
    post.mockImplementation(async (url) => {
      if (url === '/bookings/quote') return ok(quote);
      throw new AppApiError('Email này đã có tài khoản.', 409, 'ACCOUNT_EXISTS');
    });
    const user = open('/booking/review?showtimeId=17');
    await fillInfo(user);
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    await user.click(await screen.findByRole('link', { name: 'Đăng nhập để tiếp tục' }));
    expect(screen.getByLabelText('Vị trí')).toHaveTextContent('/login {"from":"/booking/review?showtimeId=17"}');
  });

  it('đăng nhập xong thì chuyển ghế và giỏ bắp nước sang tài khoản', async () => {
    const holdKey = expires + ':1';
    sessionStorage.setItem('cinepulse:guest-hold:17', 'true');
    sessionStorage.setItem('cinepulse:booking:guest:17:cart', JSON.stringify({ holdKey, items: [{ productId: 12, quantity: 2 }] }));
    open('/booking/review?showtimeId=17', customer);
    expect(await screen.findByRole('heading', { name: 'Ưu đãi và điểm' })).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/bookings/claim-guest-hold', { showtimeId: 17 });
    expect(JSON.parse(sessionStorage.getItem('cinepulse:booking:4:17:cart') ?? 'null')).toEqual({ holdKey, items: [{ productId: 12, quantity: 2 }] });
    expect(sessionStorage.getItem('cinepulse:guest-hold:17')).toBe('null');
  });

  it('nhân viên không vào luồng mua vé của khách', async () => {
    open('/booking/seats?showtimeId=17', { ...customer, role: EUserRole.STAFF });
    await waitFor(() => expect(screen.getByLabelText('Vị trí')).toHaveTextContent('/403'));
  });

  it('trả tiền xong hiện mã QR ngay, vé đã soát thì không', async () => {
    open('/booking/payment-result?bookingCode=BK-95');
    expect(await screen.findByAltText('Mã QR vé ghế A1')).toBeInTheDocument();
    expect(screen.getByText('Vé đã soát')).toBeInTheDocument();
    expect(screen.queryByAltText('Mã QR vé ghế A2')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Xem vé của đơn' })).not.toBeInTheDocument();
  });

  it('mở kết quả bằng trình duyệt khác thì chỉ sang trang tra cứu', async () => {
    get.mockRejectedValue(new AppApiError('Vui lòng đăng nhập', 401, 'UNAUTHORIZED'));
    open('/booking/payment-result?bookingCode=BK-95');
    const main = await screen.findByText('Không mở được đơn trên trình duyệt này');
    expect(main).toBeInTheDocument();
    expect(document.querySelector('a[href="/ticket-lookup?code=BK-95"]')).not.toBeNull();
  });

  it('tra cứu bằng mã đơn và số điện thoại, không đưa số điện thoại lên địa chỉ', async () => {
    const user = open('/ticket-lookup?code=BK-95');
    expect(await screen.findByLabelText(/^Mã đơn/)).toHaveValue('BK-95');
    await user.click(screen.getByRole('button', { name: 'Xem vé' }));
    expect(await screen.findByText('Vui lòng nhập email hoặc số điện thoại.')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Email hoặc số điện thoại/), '0901234567');
    await user.click(screen.getByRole('button', { name: 'Xem vé' }));
    expect(await screen.findByAltText('Mã QR vé ghế A1')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/guest-orders/lookup', { bookingCode: 'BK-95', contact: '0901234567' });
    expect(screen.getByLabelText('Vị trí')).not.toHaveTextContent('0901234567');
  });

  it('khách chọn hoàn tiền khi suất đổi giờ', async () => {
    const scheduleChange = { oldStartTime: '2099-01-02T10:00:00Z', newStartTime: seatMap.publicStartTime, deadline: '2099-01-02T08:00:00Z', choice: 'PENDING' };
    post.mockImplementation(async (url) => ok(url === '/guest-orders/lookup' ? { ...paidOrder, scheduleChange } : null));
    const user = open('/ticket-lookup?code=BK-95');
    await user.type(await screen.findByLabelText(/^Email hoặc số điện thoại/), 'khach@example.test');
    await user.click(screen.getByRole('button', { name: 'Xem vé' }));
    await user.click(await screen.findByRole('button', { name: 'Hoàn tiền' }));
    await user.click(screen.getByRole('button', { name: 'Hủy vé và hoàn tiền' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/guest-orders/schedule-choice', { bookingCode: 'BK-95', contact: 'khach@example.test', action: 'REFUND' }));
  });
});
