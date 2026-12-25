import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toDataURL } from 'qrcode';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import { httpClient } from '../../../core/api/httpClient';
import { AuthContext } from '../../../core/auth/authContextInstance';
import { useNotificationSocket } from '../../../core/socket/useNotificationSocket';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import type { INotificationEvent } from '../../../core/types/notification.types';

// Test UI gửi chuỗi nguyên bản đến encoder, không phụ thuộc Canvas của jsdom.
vi.mock('qrcode', () => ({ toDataURL: vi.fn(async () => 'data:image/png;base64,QA') }));
vi.mock('../../../core/socket/useNotificationSocket', () => ({
  useNotificationSocket: vi.fn(() => ({ isConnected: true })),
}));

const account = { id: 4, fullName: 'Khách Đặt Vé', email: 'qa@example.test', phone: null, role: EUserRole.CUSTOMER, status: EUserStatus.ACTIVE, loyaltyPoints: 0 };
const profile = { ...account, dateOfBirth: '1999-03-04', gender: 'OTHER', createdAt: '2026-01-01T00:00:00Z' };
const ticket = {
  id: 12, bookingId: 6, status: 'ACTIVE', isCheckedIn: false, qrCode: 'TKT-QA-VE-001', price: 90_000,
  seat: { row: 'A', number: 1, label: 'A01' }, showtime: { movie: { title: 'Điện ảnh thử' }, publicStartTime: '2099-01-02T13:00:00Z', room: { name: 'Phòng 1', cinema: { name: 'Rạp QA' } } },
  booking: { bookingCode: 'BK-QA-6', status: 'PAID' },
};
const booking = {
  id: 6, bookingCode: 'BK-QA-6', status: 'PAID', totalAmount: 180_000, discountAmount: 0,
  createdAt: '2026-01-01T00:00:00Z', showtime: ticket.showtime,
  tickets: [ticket, { ...ticket, id: 13, seat: { row: 'A', number: 2, label: 'A02' } }],
};
const notice = (id: number, subject: string): INotificationEvent => ({
  id, subject, userId: account.id, content: 'Nội dung thử', link: '/booking-history',
  type: 'ACCOUNT', createdAt: '2026-01-01T00:00:00Z', isRead: false,
});
const ok = (data: unknown, page?: number, totalPages = 1) => ({
  data: { success: true, data, pagination: page ? { page, pageSize: 10, totalItems: 2, totalPages } : undefined },
});

/** Quan sát đường dẫn thay đổi qua các liên kết phân trang trong router thật. */
function LocationProbe() {
  const location = useLocation();
  return <output aria-label="Đường dẫn tài khoản">{location.pathname + location.search}</output>;
}

/** Cấp tài khoản thử và cache mới cho mỗi lần mở trực tiếp route. */
function openAccount(path: string, isSignedIn = true) {
  const updateIdentity = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{
        user: isSignedIn ? account : null, isAuthenticated: isSignedIn, isInitializing: false,
        setSession: vi.fn(), updateProfileIdentity: updateIdentity, clearSession: vi.fn(),
        logout: vi.fn(), refreshSession: vi.fn(),
      }}>
        <MemoryRouter initialEntries={[path]}><AppRouter /><LocationProbe /></MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), updateIdentity, ...view };
}

const spyGet = () => vi.spyOn(httpClient, 'get');
const spyPost = () => vi.spyOn(httpClient, 'post');
const spyPut = () => vi.spyOn(httpClient, 'put');
const spyPatch = () => vi.spyOn(httpClient, 'patch');

describe('Hồ sơ, vé và thông báo của khách hàng', () => {
  let get: ReturnType<typeof spyGet>;
  let post: ReturnType<typeof spyPost>;
  let put: ReturnType<typeof spyPut>;
  let patch: ReturnType<typeof spyPatch>;
  let notifications: INotificationEvent[];
  let activeTicket: { status: string; isCheckedIn: boolean };
  let pendingBookingStatus: 'PENDING' | 'CANCELLED' = 'PENDING';
  let forbidden = false;
  let bookingExtra: object = {};

  beforeEach(() => {
    forbidden = false;
    bookingExtra = {};
    pendingBookingStatus = 'PENDING';
    activeTicket = ticket;
    notifications = [notice(1, 'Thông báo đầu')];
    vi.mocked(toDataURL).mockClear();
    vi.mocked(useNotificationSocket).mockClear();
    get = spyGet().mockImplementation(async (path, config) => {
      if (path === '/users/profile') return ok(profile);
      if (path === '/loyalty/me') {
        return ok({
          loyaltyPoints: null, pointValue: 1, earnRate: 0.1, maxDiscountRate: 0.2, tier: 'MEMBER', yearlySpend: 500_000,
          nextTier: { tier: 'SILVER', minSpend: 2_000_000, earnRate: 0.12 },
          tiers: [{ tier: 'MEMBER', minSpend: 0, earnRate: 0.1 }, { tier: 'SILVER', minSpend: 2_000_000, earnRate: 0.12 }],
        });
      }
      if (path === '/tickets/my-tickets') {
        const params: unknown = config?.params;
        const page = typeof params === 'object' && params !== null && 'page' in params && typeof params.page === 'number' ? params.page : 1;
        return ok([ticket], page, 2);
      }
      if (path === '/tickets/12') {
        if (forbidden) throw new AppApiError('Mã cá nhân không được truy cập', 403, 'FORBIDDEN');
        return ok({ ...ticket, ...activeTicket });
      }
      if (path === '/bookings/my-bookings') return ok([booking], 1);
      if (path === '/bookings/6') return ok({ ...booking, ...bookingExtra });
      if (path === '/bookings/99') {
        return ok({
          ...booking,
          id: 99,
          bookingCode: 'BK-QA-99',
          status: pendingBookingStatus,
          expiredAt: '2099-01-02T12:00:00Z',
          tickets: [],
        });
      }
      if (path === '/notifications/unread-count') return ok({ count: notifications.filter((item) => !item.isRead).length });
      if (path === '/notifications') return ok(notifications, 1);
      throw new Error('API thử chưa khai báo.');
    });
    post = spyPost().mockImplementation(async (path) => {
      if (path === '/bookings/99/cancel') {
        pendingBookingStatus = 'CANCELLED';
        return ok(null);
      }
      throw new Error('POST thử chưa khai báo.');
    });
    put = spyPut().mockImplementation(async (_path, data) => ok({
      ...profile, ...(typeof data === 'object' && data !== null ? data : {}),
    }));
    patch = spyPatch().mockImplementation(async (path) => {
      notifications = notifications.map((item) => path === '/notifications/read-all' || path === '/notifications/' + item.id + '/read'
        ? { ...item, isRead: true } : item);
      return ok(null);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('kiểm tra số điện thoại, lưu đúng trường và hiển thị khi chưa có dữ liệu điểm', async () => {
    const { user, updateIdentity } = openAccount('/account/profile');
    const name = await screen.findByRole('textbox', { name: 'Họ và tên' });
    expect(screen.getByLabelText('Ngày sinh')).toHaveValue('1999-03-04');
    expect(await screen.findByText('Chưa có dữ liệu điểm')).toBeInTheDocument();
    const phone = screen.getByLabelText('Số điện thoại');
    await user.type(phone, 'khong-hop-le');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Số điện thoại không đúng định dạng.')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
    await user.clear(phone);
    await user.clear(name);
    await user.type(name, 'Khách Mới');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Đã lưu hồ sơ.')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith('/users/profile', { fullName: 'Khách Mới', phone: null, dateOfBirth: '1999-03-04', gender: 'OTHER' });
    expect(updateIdentity).toHaveBeenCalledWith(expect.objectContaining({ id: 4, fullName: 'Khách Mới' }));
    expect(screen.getByRole('link', { name: 'Đổi mật khẩu' })).toHaveAttribute('href', '/account/change-password');
  });

  it('đưa khách chưa có phiên về đăng nhập mà không gọi API hồ sơ', async () => {
    openAccount('/account/profile', false);
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/users/profile', expect.anything());
  });

  it('phân trang vé và dựng QR từ mã gốc chỉ khi xem chi tiết', async () => {
    const { user } = openAccount('/account/tickets?page=2');
    expect(await screen.findByText('Trang 2 / 2')).toBeInTheDocument();
    expect(toDataURL).not.toHaveBeenCalled();
    await user.click(screen.getByRole('link', { name: 'Trang trước' }));
    expect(await screen.findByText('Trang 1 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Xem vé ghế A01' }));
    expect(await screen.findByRole('img', { name: 'Mã QR vé ghế A01' })).toBeInTheDocument();
    expect(toDataURL).toHaveBeenCalledWith('TKT-QA-VE-001', expect.objectContaining({ margin: 4 }));
    expect(screen.getByLabelText('Đường dẫn tài khoản')).toHaveTextContent('/account/tickets/12');
  });

  it.each(['USED', 'CANCELLED'])('không hiển thị QR khi vé có trạng thái %s', async (status) => {
    activeTicket = { status, isCheckedIn: status === 'USED' };
    openAccount('/account/tickets/12');
    expect(await screen.findByText(status === 'USED' ? 'Đã soát' : 'Đã hủy')).toBeInTheDocument();
    expect(screen.queryByText('TKT-QA-VE-001')).not.toBeInTheDocument();
    expect(toDataURL).not.toHaveBeenCalled();
  });

  it('không hiện thông tin vé khi backend từ chối quyền', async () => {
    forbidden = true;
    openAccount('/account/tickets/12');
    expect(await screen.findByText('Không tìm thấy vé trong tài khoản này')).toBeInTheDocument();
    expect(screen.queryByText('Mã cá nhân không được truy cập')).not.toBeInTheDocument();
    expect(toDataURL).not.toHaveBeenCalled();
  });

  it('mở đơn nhiều ghế từ lịch sử với một liên kết riêng cho từng vé', async () => {
    const { user } = openAccount('/account/bookings');
    await user.click(await screen.findByRole('link', { name: 'Xem đơn BK-QA-6' }));
    expect(await screen.findByRole('link', { name: 'Xem vé ghế A01' })).toHaveAttribute('href', '/account/tickets/12');
    expect(screen.getByRole('link', { name: 'Xem vé ghế A02' })).toHaveAttribute('href', '/account/tickets/13');
  });

  it('suất đổi giờ: hỏi lại trước khi hoàn tiền rồi hiện khoản chờ hoàn', async () => {
    const scheduleChange = { oldStartTime: '2099-01-02T13:00:00Z', newStartTime: '2099-01-02T15:00:00Z', deadline: '2099-01-02T11:00:00Z', choice: 'PENDING' };
    bookingExtra = { scheduleChange };
    post.mockImplementationOnce(async () => {
      // Máy chủ hủy đơn và mở khoản hoàn sau khi khách đồng ý.
      bookingExtra = {
        status: 'CANCELLED', scheduleChange: { ...scheduleChange, choice: 'REFUNDED' },
        refunds: [{ id: 1, method: 'MOMO', amount: 180_000, reason: 'SCHEDULE_CHANGED', status: 'PENDING', refundCode: null, refundedAt: null, createdAt: '2026-01-01T00:00:00Z' }],
      };
      return ok(null);
    });
    const { user } = openAccount('/account/bookings/6');
    expect(await screen.findByText(/đã đổi sang/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hoàn tiền' }));
    expect(post).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Hủy vé và hoàn tiền' }));
    expect(post).toHaveBeenCalledExactlyOnceWith('/bookings/6/schedule-choice', { action: 'REFUND' });
    expect(await screen.findByText('Chờ hoàn')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Xem kết quả thanh toán' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Giữ vé' })).not.toBeInTheDocument();
  });

  it('quá hạn chọn thì chỉ báo vé được giữ cho giờ mới', async () => {
    bookingExtra = { scheduleChange: { oldStartTime: '2020-01-01T13:00:00Z', newStartTime: '2020-01-01T15:00:00Z', deadline: '2020-01-01T11:00:00Z', choice: 'PENDING' } };
    openAccount('/account/bookings/6');
    expect(await screen.findByText('Vé được giữ cho giờ chiếu mới.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hoàn tiền' })).not.toBeInTheDocument();
  });

  it('không cộng lặp, đồng bộ lại khi reconnect và đánh dấu đọc từng mục/tất cả', async () => {
    const { user } = openAccount('/account/notifications');
    expect(await screen.findByText('1 thông báo chưa đọc')).toBeInTheDocument();
    const event = notice(2, 'Vừa tới');
    notifications = [event, ...notifications];
    const socket = vi.mocked(useNotificationSocket).mock.calls.at(-1)?.[0];
    await act(async () => {
      socket?.onNotification(event);
      socket?.onNotification(event);
    });
    expect(await screen.findByText('2 thông báo chưa đọc')).toBeInTheDocument();
    expect(screen.getAllByText('Vừa tới')).toHaveLength(1);
    notifications = [notice(3, 'Tới khi mất mạng'), ...notifications];
    await act(async () => socket?.onJoined?.());
    expect(await screen.findByText('3 thông báo chưa đọc')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đánh dấu đã đọc: Vừa tới' }));
    expect(await screen.findByText('2 thông báo chưa đọc')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đánh dấu đọc tất cả' }));
    expect(await screen.findByText('0 thông báo chưa đọc')).toBeInTheDocument();
    await waitFor(() => expect(patch).toHaveBeenCalledTimes(2));
  });

  it('cho phép khách hàng tự hủy đơn PENDING đang còn hạn qua hộp thoại xác nhận', async () => {
    const { user } = openAccount('/account/bookings/99');
    expect(await screen.findByText('BK-QA-99')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hủy đơn chờ thanh toán' }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận hủy đơn' }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/bookings/99/cancel');
    });
    expect(
      await screen.findByText(/Đã hủy đơn chờ thanh toán/),
    ).toBeInTheDocument();
  });
});
