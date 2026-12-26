import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import { httpClient } from '../../../core/api/httpClient';
import { AuthContext } from '../../../core/auth/authContextInstance';
import { useSeatSocket } from '../../../core/socket/useSeatSocket';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';

// Mô phỏng đường truyền, giữ nguyên router, provider và business logic frontend.
vi.mock('../../../core/socket/useSeatSocket', () => ({ useSeatSocket: vi.fn(() => ({ isConnected: true })) }));

const showtimeId = 17;
const userId = 4;
const path = (step: string) => '/booking/' + step + '?showtimeId=' + showtimeId;
const movie = { title: 'Đêm ở rạp', ageRating: 'P' };
const products = [{ id: 12, name: 'Bắp caramel', description: null, imageUrl: null, price: 45_000, stockQuantity: 2, isActive: true }];
const seatMap = {
  id: showtimeId, movieId: 6, movie, publicStartTime: '2099-01-02T13:30:00.000Z',
  status: 'SCHEDULED', room: { name: 'Phòng 2', cinemaId: 5 }, roomType: 'standard', pricePerSeat: 90_000,
  seatPrices: [{ seatType: 'STANDARD', adult: 90_000, student: 70_000, child: 60_000 }],
  seats: [
    { seatId: 1, row: 'A', column: 1, status: 'available', isCouple: false, isMaintenance: false, seatType: 'STANDARD', gridRow: 1, gridColumn: 1 },
    { seatId: 2, row: 'A', column: 2, status: 'available', isCouple: false, isMaintenance: false, seatType: 'STANDARD', gridRow: 1, gridColumn: 2 },
    { seatId: 3, row: 'A', column: 3, status: 'booked', isCouple: false, isMaintenance: true, seatType: 'STANDARD', gridRow: 1, gridColumn: 3 },
  ],
};
const expires = new Date(Date.now() + 300_000).toISOString();
const receipt = {
  bookingId: 95, bookingCode: 'CP95', showtime: movie, concessions: [], seats: [{ id: 1, row: 'A', column: 1 }],
  totalAmount: 118_000, discountAmount: 62_000, expiredAt: expires,
};
const emptyHold = { seatIds: [], expiredAt: null };
const ownHold = { seatIds: [1], expiredAt: expires };
/** Số tiền máy chủ trả theo mã giảm giá được gửi lên. */
function quoteFor(body: unknown) {
  const hasVoucher = typeof body === 'object' && body !== null && 'promotionCode' in body && body.promotionCode === 'CINE';
  return {
    ticketTotal: 90_000, concessionTotal: 45_000, promotionDiscount: hasVoucher ? 50_000 : 0,
    pointsUsed: 0, pointsDiscount: 0, totalAmount: hasVoucher ? 85_000 : 135_000,
  };
}
const ok = (data: unknown) => ({ data: { success: true, data } });

// Cấu hình ứng dụng như một khách hàng đã đăng nhập bằng dữ liệu tổng hợp.
function openBooking(url: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{
        user: { id: userId, email: 'guest@example.test', fullName: 'Khách kiểm thử', role: EUserRole.CUSTOMER, status: EUserStatus.ACTIVE, phone: null, loyaltyPoints: 100_000 },
        isAuthenticated: true, isInitializing: false, setSession: vi.fn(), updateProfileIdentity: vi.fn(), clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
      }}>
        <MemoryRouter initialEntries={[url]}><AppRouter /></MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), ...view };
}

const spyGet = () => vi.spyOn(httpClient, 'get');
const spyPost = () => vi.spyOn(httpClient, 'post');

describe('Luồng đặt vé trước thanh toán', () => {
  let get: ReturnType<typeof spyGet>;
  let post: ReturnType<typeof spyPost>;
  let hold: { seatIds: number[]; expiredAt: string | null };
  let stock: number;
  let latestBooking: unknown[];

  beforeEach(() => {
    // Tách cửa sổ giữ, giỏ và ý định tạo đơn giữa các ca.
    sessionStorage.clear();
    hold = emptyHold;
    stock = 2;
    latestBooking = [];
    get = spyGet().mockImplementation(async (url) => {
      if (url === '/notifications/unread-count') return ok({ count: 0 });
      if (url === '/showtimes/17') return ok(seatMap);
      if (url.endsWith('/my-hold')) return ok(hold);
      if (url.endsWith('/seats')) return ok({ heldSeatIds: hold.seatIds, bookedSeatIds: [] });
      if (url === '/concessions') return ok(products.map((product) => ({ ...product, stockQuantity: stock })));
      if (url === '/loyalty/me') return ok({ loyaltyPoints: 100_000, pointValue: 1, maxDiscountRate: 0.2 });
      if (url === '/payments/prepare/95') return ok(receipt);
      if (url.startsWith('/bookings/my-bookings')) return ok(latestBooking);
      throw new Error('Request test không khớp ' + url);
    });
    post = spyPost().mockImplementation(async (url, body) => {
      if (url === '/bookings/hold-seats') {
        hold = ownHold;
        return ok(hold);
      }
      if (url === '/promotions/check-promotion') return ok({ code: 'CINE', discountType: 'FIXED_AMOUNT', discountValue: 50_000 });
      if (url === '/bookings/quote') return ok(quoteFor(body));
      if (url === '/bookings') return ok({ id: 95, bookingCode: receipt.bookingCode });
      throw new Error('POST test không khớp ' + url);
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('giữ ghế, khôi phục bắp nước khi reload, xác nhận voucher/điểm và chỉ tạo một đơn', async () => {
    const initial = openBooking(path('seats'));
    await initial.user.click(await screen.findByRole('button', { name: 'A1 — Ghế thường' }));
    await initial.user.click(screen.getByRole('button', { name: 'Giữ ghế và tiếp tục' }));
    await initial.user.click(await screen.findByRole('button', { name: 'Tăng Bắp caramel' }));
    expect(post.mock.calls.every(([url]) => url !== '/bookings/release-seats' && url !== '/bookings')).toBe(true);
    initial.unmount();

    const reopened = openBooking(path('concessions'));
    expect(await screen.findByLabelText('Số lượng Bắp caramel')).toHaveTextContent('1');
    await reopened.user.click(screen.getByRole('button', { name: 'Xem lại đơn' }));
    await reopened.user.type(await screen.findByLabelText('Mã ưu đãi'), 'cine');
    // Tổng tiền hiện trước khi có đơn và giảm ngay khi áp dụng mã.
    expect(await screen.findByText(/135\.000/)).toBeInTheDocument();
    await reopened.user.click(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(await screen.findByText('Đã áp dụng mã CINE.')).toBeInTheDocument();
    expect(await screen.findByText(/85\.000/)).toBeInTheDocument();
    expect(screen.getByText(/-50\.000/)).toBeInTheDocument();
    expect(post.mock.calls.every(([url]) => url !== '/bookings')).toBe(true);
    await reopened.user.type(screen.getByLabelText('Điểm trừ vào đơn'), '1000');
    // Nút tạo đơn chỉ mở lại khi tổng tiền đã tính cho số điểm mới.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
    await reopened.user.dblClick(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    expect(await screen.findByText('CP95')).toBeInTheDocument();
    expect(screen.getByText(/118.000/)).toBeInTheDocument();
    expect(post.mock.calls.filter(([url]) => url === '/bookings')).toHaveLength(1);
    expect(post).toHaveBeenCalledWith('/bookings', {
      showtimeId, seatIds: [1], concessions: [{ productId: 12, quantity: 1 }],
      promotionCode: 'CINE', pointsToUse: 1000,
    });
    expect(post.mock.calls.every(([url]) => !url.startsWith('/payments'))).toBe(true);
  });

  it('chặn chừa một ghế lẻ và cho giữ khi chọn sát vào', async () => {
    // Dãy năm ghế trống: chọn A2 sẽ bỏ lại A1.
    const seats = [1, 2, 3, 4, 5].map((column) => ({
      seatId: column, row: 'A', column, status: 'available', isCouple: false, isMaintenance: false, seatType: 'STANDARD', gridRow: 1, gridColumn: column,
    }));
    const readBase = get.getMockImplementation();
    get.mockImplementation(async (url, config) => (url === '/showtimes/17' ? ok({ ...seatMap, seats }) : readBase?.(url, config)));
    const { user } = openBooking(path('seats'));
    await user.click(await screen.findByRole('button', { name: 'A2 — Ghế thường' }));
    expect(screen.getByText(/Ghế A1 đang bị để trống một mình/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Giữ ghế và tiếp tục' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'A1 — Ghế thường' }));
    expect(screen.queryByText(/để trống một mình/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Giữ ghế và tiếp tục' })).toBeEnabled();
    // Hai ghế người lớn.
    expect(screen.getByText(/180\.000/)).toBeInTheDocument();
  });

  it('gửi loại vé học sinh của từng ghế và nhắc mang thẻ', async () => {
    hold = ownHold;
    const { user } = openBooking(path('review'));
    await user.selectOptions(await screen.findByLabelText('Loại vé ghế A1'), 'STUDENT');
    expect(screen.getByText(/Nhớ mang thẻ học sinh/)).toBeInTheDocument();
    const audiences = [{ seatId: 1, audienceType: 'STUDENT' }];
    // Tổng tiền phải được hỏi lại máy chủ với loại vé mới trước khi cho tạo đơn.
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings/quote', expect.objectContaining({ audiences }), expect.anything()));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings', expect.objectContaining({ audiences })));
  });

  it('nhận ghế người khác qua socket và tải lại quyền giữ sau khi join lại', async () => {
    openBooking(path('seats'));
    expect(await screen.findByRole('button', { name: 'A1 — Ghế thường' })).toBeEnabled();
    const socket = vi.mocked(useSeatSocket).mock.calls.at(-1)?.[0];
    await act(async () => socket?.onSeatUpdate({ showtimeId, heldSeatIds: [1], bookedSeatIds: [], allUnavailableSeatIds: [1] }));
    expect(await screen.findByRole('button', { name: 'A1 — Đang có người giữ' })).toBeDisabled();
    hold = ownHold;
    await act(async () => socket?.onJoined?.());
    expect(await screen.findByRole('button', { name: 'A1 — Đã chọn' })).toBeDisabled();
    expect(get.mock.calls.filter(([url]) => url.endsWith('/my-hold')).length).toBeGreaterThan(1);
  });

  it('phân biệt rõ ghế bảo trì và ghế đã bán trên sơ đồ ghế', async () => {
    const readBase = get.getMockImplementation();
    get.mockImplementation(async (url, config) => (
      url.endsWith('/seats')
        ? ok({ heldSeatIds: [], bookedSeatIds: [2] })
        : readBase?.(url, config)
    ));
    openBooking(path('seats'));
    expect(await screen.findByRole('button', { name: 'A2 — Đã bán' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'A3 — Đang bảo trì' })).toBeDisabled();
    expect(screen.getByText('Bảo trì')).toBeInTheDocument();
    expect(screen.getByText('Đã bán')).toBeInTheDocument();
  });

  it('báo suất chưa mở bán khi chưa có giá vé thay vì cho chọn ghế', async () => {
    get.mockImplementation(async (url) => {
      if (url === '/showtimes/17') return ok({ ...seatMap, pricePerSeat: null });
      if (url.endsWith('/my-hold')) return ok(emptyHold);
      if (url.endsWith('/seats')) return ok({ heldSeatIds: [], bookedSeatIds: [] });
      return ok([]);
    });
    openBooking(path('seats'));
    expect(await screen.findByText('Suất chiếu chưa mở bán')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'A1 — Ghế thường' })).not.toBeInTheDocument();
  });

  it('không chuyển bước khi server báo ghế đã bị giữ', async () => {
    post.mockRejectedValueOnce(new AppApiError('Ghế đang được giữ.', 409, 'SEAT_ALREADY_HELD'));
    const { user } = openBooking(path('seats'));
    await user.click(await screen.findByRole('button', { name: 'A1 — Ghế thường' }));
    await user.click(screen.getByRole('button', { name: 'Giữ ghế và tiếp tục' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ghế đang được giữ.');
    expect(screen.getByRole('heading', { name: 'Chọn ghế' })).toBeInTheDocument();
  });

  it('chặn deep link khi ghế đã hết hạn', async () => {
    hold = { seatIds: [1], expiredAt: '2000-01-01T00:00:00Z' };
    openBooking(path('concessions'));
    expect(await screen.findByText(/phiên đã hết hạn/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('chặn món đã hết tồn sau reload và cho phép bỏ qua bắp nước', async () => {
    hold = ownHold;
    const initial = openBooking(path('concessions'));
    await initial.user.click(await screen.findByRole('button', { name: 'Tăng Bắp caramel' }));
    initial.unmount();
    stock = 0;
    const reopened = openBooking(path('concessions'));
    expect(await screen.findByRole('alert')).toHaveTextContent('không còn đủ hàng');
    expect(screen.getByRole('button', { name: 'Xem lại đơn' })).toBeDisabled();
    await reopened.user.click(screen.getByRole('button', { name: 'Bỏ qua bắp nước' }));
    expect(await screen.findByRole('heading', { name: 'Tóm tắt đơn' })).toBeInTheDocument();
    expect(post.mock.calls.every(([url]) => url === '/bookings/quote')).toBe(true);
  });

  it('mất phản hồi POST thì tìm đơn theo suất và ghế thay vì gửi lại', async () => {
    hold = ownHold;
    // Máy chủ đã tạo đơn nhưng phản hồi bị mất, nên đơn chỉ xuất hiện sau khi gửi POST.
    post.mockImplementation(async (url, body) => {
      if (url === '/bookings/quote') return ok(quoteFor(body));
      latestBooking = [{ id: 95, bookingCode: 'CP95', showtimeId, status: 'PENDING', expiredAt: expires, seatHolds: [{ seatId: 1 }] }];
      throw new AppApiError('Mất kết nối', 0, 'NETWORK_ERROR');
    });
    const { user } = openBooking(path('review'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    expect(await screen.findByText('CP95')).toBeInTheDocument();
    expect(post.mock.calls.filter(([url]) => url === '/bookings')).toHaveLength(1);
    expect(get).toHaveBeenCalledWith('/bookings/my-bookings?page=1&pageSize=20', expect.anything());
  });

  it('nhắc đơn chưa thanh toán và cho hủy ngay ở bước chọn ghế', async () => {
    latestBooking = [
      { id: 70, bookingCode: 'BK-CU', showtimeId: 8, status: 'PENDING', source: 'ONLINE', expiredAt: expires, seatHolds: [{ seatId: 9 }] },
    ];
    post.mockImplementationOnce(async () => {
      latestBooking = [];
      return ok(null);
    });
    const { user } = openBooking(path('seats'));
    expect(await screen.findByText('BK-CU')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Thanh toán đơn này' })).toHaveAttribute('href', '/booking/payment?bookingId=70');
    await user.click(screen.getByRole('button', { name: 'Hủy đơn' }));
    await user.click(await screen.findByRole('button', { name: 'Xác nhận hủy đơn' }));
    expect(post).toHaveBeenCalledWith('/bookings/70/cancel');
    await waitFor(() => expect(screen.queryByText('BK-CU')).not.toBeInTheDocument());
  });

  it('không nhắc đơn đã hết hạn hoặc đơn bán tại quầy', async () => {
    latestBooking = [
      { id: 71, bookingCode: 'BK-HET', status: 'PENDING', source: 'ONLINE', expiredAt: '2000-01-01T00:00:00Z', seatHolds: [] },
      { id: 72, bookingCode: 'BK-QUAY', status: 'PENDING', source: 'OFFLINE', expiredAt: expires, seatHolds: [] },
    ];
    openBooking(path('seats'));
    await screen.findByRole('button', { name: 'A1 — Ghế thường' });
    expect(screen.queryByRole('region', { name: 'Đơn đang chờ thanh toán' })).not.toBeInTheDocument();
  });

  it('chỉ cho chọn lại sau khi đã tra đơn và phiên giữ không còn', async () => {
    // Mô phỏng reload sau khi trình duyệt chưa nhận phản hồi POST.
    sessionStorage.setItem('cinepulse:booking:' + userId + ':' + showtimeId + ':pending', '[1]');
    const { user } = openBooking(path('review'));
    expect(await screen.findByRole('button', { name: 'Kiểm tra lại' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Quay lại chọn ghế' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Kiểm tra lại' }));
    await user.click(await screen.findByRole('button', { name: 'Quay lại chọn ghế' }));
    expect(await screen.findByRole('heading', { name: 'Chọn ghế' })).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('không tạo đơn với voucher sai hoặc khi điểm vượt số dư', async () => {
    hold = ownHold;
    post.mockImplementation(async (url, body) => {
      if (url === '/bookings/quote') return ok(quoteFor(body));
      throw new AppApiError('Mã khuyến mãi không tồn tại', 400, 'PROMOTION_NOT_FOUND');
    });
    const { user } = openBooking(path('review'));
    const voucher = await screen.findByLabelText('Mã ưu đãi');
    await user.type(voucher, 'SAI');
    await user.click(screen.getByRole('button', { name: 'Áp dụng' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mã khuyến mãi không tồn tại');
    await user.clear(voucher);
    const points = screen.getByLabelText('Điểm trừ vào đơn');
    await waitFor(() => expect(points).toBeEnabled());
    await user.type(points, '100001');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    expect(await screen.findByText('Số điểm vượt số dư hiện có.')).toBeInTheDocument();
    expect(post.mock.calls.every(([url]) => url !== '/bookings')).toBe(true);
  });

  it('hỏi tuổi trước khi giữ ghế phim T18, quay lại thì chưa giữ', async () => {
    const base = get.getMockImplementation();
    get.mockImplementation(async (url, config) => (url === '/showtimes/17'
      ? ok({ ...seatMap, movie: { ...movie, ageRating: 'T18' } })
      : base?.(url, config)));
    const { user } = openBooking(path('seats'));
    await user.click(await screen.findByRole('button', { name: 'A1 — Ghế thường' }));
    await user.click(screen.getByRole('button', { name: 'Giữ ghế và tiếp tục' }));
    expect(await screen.findByText('Tất cả người xem đã đủ 18 tuổi.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quay lại' }));
    expect(post).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Giữ ghế và tiếp tục' }));
    await user.click(await screen.findByRole('button', { name: 'Tôi xác nhận' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/bookings/hold-seats', { showtimeId, seatIds: [1] }));
  });

  it('gõ mã mà chưa áp dụng thì phải xem lại tổng tiền trước khi tạo đơn', async () => {
    hold = ownHold;
    const { user } = openBooking(path('review'));
    await user.type(await screen.findByLabelText('Mã ưu đãi'), 'CINE');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Tạo đơn đặt vé' }));
    expect(await screen.findByText('Đã áp dụng mã. Hãy xem lại tổng tiền rồi tạo đơn.')).toBeInTheDocument();
    expect(await screen.findByText(/85\.000/)).toBeInTheDocument();
    expect(post.mock.calls.every(([url]) => url !== '/bookings')).toBe(true);
  });

  it('không cho tạo đơn khi máy chủ từ chối cách giảm giá đang chọn', async () => {
    hold = ownHold;
    post.mockRejectedValue(new AppApiError('Bạn đã sử dụng mã khuyến mãi này', 400, 'PROMOTION_ALREADY_USED'));
    openBooking(path('review'));
    expect(await screen.findByText('Bạn đã sử dụng mã khuyến mãi này')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tạo đơn đặt vé' })).toBeDisabled();
  });
});
