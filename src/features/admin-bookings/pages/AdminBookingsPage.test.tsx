import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import * as bookingsService from '../services/adminBookingsService';
import type { AdminBookingRecord } from '../types/adminBookings.types';

vi.mock('../services/adminBookingsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminBookingsService')>();
  return {
    ...actual,
    fetchAdminBookings: vi.fn(),
    fetchAdminBookingDetail: vi.fn(),
    cancelAdminPendingBooking: vi.fn(),
  };
});

const fetchBookingsMock = vi.mocked(bookingsService.fetchAdminBookings);
const fetchDetailMock = vi.mocked(bookingsService.fetchAdminBookingDetail);
const cancelBookingMock = vi.mocked(bookingsService.cancelAdminPendingBooking);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

const CUSTOMER_USER: IAuthUser = { ...ADMIN_USER, id: 5, role: EUserRole.CUSTOMER };

const PAID_BOOKING: AdminBookingRecord = {
  id: 501,
  bookingCode: 'BK-PAID-501',
  userId: 10,
  staffId: null,
  showtimeId: 20,
  totalAmount: 190000,
  discountAmount: 0,
  pointsUsed: 0,
  status: 'PAID',
  source: 'ONLINE',
  createdAt: '2026-12-20T10:00:00+07:00',
  user: { id: 10, fullName: 'Nguyễn Văn A', email: 'a@test.vn' },
  showtime: {
    id: 20,
    publicStartTime: '2026-12-20T19:30:00+07:00',
    movie: { id: 1, title: 'Đào, Phở và Piano' },
    room: { id: 2, name: 'Phòng 01', cinema: { id: 3, name: 'CinePulse Quận 1' } },
  },
  tickets: [
    {
      id: 901,
      qrCode: 'TKT-ABC123',
      price: 95000,
      status: 'ACTIVE',
      seat: { id: 11, row: 'A', number: 1 },
    },
  ],
};

const PENDING_BOOKING: AdminBookingRecord = {
  ...PAID_BOOKING,
  id: 502,
  bookingCode: 'BK-PEND-502',
  status: 'PENDING',
  tickets: [],
};

function UrlProbe() {
  const { pathname } = useLocation();
  return <output aria-label="URL hiện tại">{pathname}</output>;
}

function renderPage(user: IAuthUser = ADMIN_USER) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: IAuthContextValue = {
    user,
    isAuthenticated: true,
    isInitializing: false,
    setSession: vi.fn(),
    updateProfileIdentity: vi.fn(),
    clearSession: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  };
  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext value={authValue}>
        <MemoryRouter initialEntries={['/admin/bookings']}>
          <AppRouter />
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe('AdminBookingsPage (P6.10)', () => {
  beforeEach(() => {
    fetchBookingsMock.mockReset();
    fetchDetailMock.mockReset();
    cancelBookingMock.mockReset();

    fetchBookingsMock.mockResolvedValue({
      bookings: [PAID_BOOKING, PENDING_BOOKING],
      pagination: { page: 1, pageSize: 10, totalItems: 2, totalPages: 1 },
    });
  });

  it('chặn khách hàng không phải ADMIN vào trang quản lý đơn', async () => {
    renderPage(CUSTOMER_USER);
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('/403');
    });
  });

  it('xem chi tiết đơn PAID (không cho hủy), hủy đơn PENDING có xác nhận', async () => {
    fetchDetailMock.mockImplementation(async (bookingId) => {
      if (bookingId === 501) return PAID_BOOKING;
      if (bookingId === 502) return PENDING_BOOKING;
      throw new AppApiError('Không tìm thấy đơn đặt vé', 404, 'BOOKING_NOT_FOUND');
    });
    cancelBookingMock.mockResolvedValueOnce(undefined);

    const { user } = renderPage();
    expect(await screen.findByText('BK-PAID-501')).toBeInTheDocument();

    // Xem đơn PAID -> hiển thị mã vé, không có nút hủy hay hoàn tiền giả.
    const viewButtons = screen.getAllByRole('button', { name: 'Xem đơn' });
    await user.click(viewButtons[0]!);
    const paidDialog = screen.getByRole('dialog');
    expect(await within(paidDialog).findByText(/TKT-ABC123/)).toBeInTheDocument();
    expect(
      within(paidDialog).queryByRole('button', { name: 'Hủy đơn chờ thanh toán' }),
    ).not.toBeInTheDocument();
    await user.click(within(paidDialog).getByRole('button', { name: 'Đóng' }));

    // Xem đơn PENDING -> xác nhận 2 bước và gọi POST /bookings/:id/cancel.
    await user.click(screen.getAllByRole('button', { name: 'Xem đơn' })[1]!);
    const pendingDialog = screen.getByRole('dialog');
    await user.click(
      await within(pendingDialog).findByRole('button', { name: 'Hủy đơn chờ thanh toán' }),
    );
    await user.click(within(pendingDialog).getByRole('button', { name: 'Xác nhận hủy đơn' }));
    await waitFor(() => {
      expect(cancelBookingMock).toHaveBeenCalledWith(502);
    });
    await user.click(within(pendingDialog).getByRole('button', { name: 'Đóng' }));
  });

  it('đưa từ khóa và trạng thái lên địa chỉ trang rồi gửi cho máy chủ', async () => {
    const { user } = renderPage();
    await user.type(await screen.findByLabelText('Tìm đơn'), ' 0901 ');
    await user.click(screen.getByRole('button', { name: 'Tìm' }));
    await user.selectOptions(await screen.findByLabelText('Trạng thái'), 'PAID');
    await waitFor(() => {
      expect(fetchBookingsMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: '0901', status: 'PAID', page: 1 }),
        expect.anything(),
      );
    });
    // Xóa lọc trả về danh sách đầy đủ.
    await user.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    await waitFor(() => {
      expect(fetchBookingsMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: '', status: '' }),
        expect.anything(),
      );
    });
  });
});
