import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import { httpClient } from '../../../core/api/httpClient';
import { AuthContext } from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';

const refund = {
  id: 4, bookingId: 1, method: 'MOMO', amount: 180_000, reason: 'SHOWTIME_CANCELLED', status: 'PENDING',
  paymentCode: 'M-777', refundCode: null, note: null, refundedAt: null, createdAt: '2026-12-24T03:00:00Z', processedBy: null,
  booking: { bookingCode: 'BK-HOAN-1', user: { fullName: 'Khách A', email: 'a@example.test', phone: null }, showtime: { publicStartTime: '2026-12-25T03:00:00Z', movie: { title: 'Phim thử' } } },
};

/** Đọc bộ lọc đang nằm trên địa chỉ trang. */
function LocationProbe() {
  const location = useLocation();
  return <output aria-label="URL hiện tại">{location.pathname + location.search}</output>;
}

/** Mở trang bằng vai trò cần thử. */
function openPage(path = '/admin/refunds', role: EUserRole = EUserRole.ADMIN) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthContext value={{
        user: { id: 1, email: 'admin@example.test', fullName: 'Quản lý', role, status: EUserStatus.ACTIVE, phone: null, loyaltyPoints: 0 },
        isAuthenticated: true, isInitializing: false, setSession: vi.fn(), updateProfileIdentity: vi.fn(), clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
      }}>
        <MemoryRouter initialEntries={[path]}><AppRouter /><LocationProbe /></MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const spyGet = () => vi.spyOn(httpClient, 'get');
const spyPost = () => vi.spyOn(httpClient, 'post');

describe('Trang hoàn tiền', () => {
  let get: ReturnType<typeof spyGet>;
  let post: ReturnType<typeof spyPost>;
  let rows: object[];

  beforeEach(() => {
    rows = [refund];
    get = spyGet().mockImplementation(async () => ({
      data: { success: true, data: rows, pagination: { page: 1, pageSize: 10, totalItems: rows.length, totalPages: 1 } },
    }));
    post = spyPost().mockResolvedValue({ data: { success: true, data: null } });
  });
  afterEach(() => vi.restoreAllMocks());

  it('mặc định hiện khoản chờ hoàn và chỉ ghi nhận khi có mã giao dịch', async () => {
    const user = openPage();
    await user.click(await screen.findByRole('button', { name: 'Ghi nhận đã hoàn đơn BK-HOAN-1' }, { timeout: 5_000 }));
    expect(get).toHaveBeenCalledWith('/refunds', expect.objectContaining({ params: expect.objectContaining({ status: 'PENDING' }) }));
    await user.click(screen.getByRole('button', { name: 'Xác nhận đã hoàn' }));
    expect(await screen.findByText('Nhập mã giao dịch hoàn tiền.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    rows = [];
    await user.type(screen.getByLabelText('Mã giao dịch hoàn tiền'), ' FT123 ');
    await user.click(screen.getByRole('button', { name: 'Xác nhận đã hoàn' }));
    expect(await screen.findByText('Đã ghi nhận hoàn tiền cho đơn BK-HOAN-1.')).toBeInTheDocument();
    expect(post).toHaveBeenCalledExactlyOnceWith('/refunds/4/complete', { refundCode: 'FT123', note: undefined });
    expect(await screen.findByText('Không có khoản hoàn tiền nào')).toBeInTheDocument();
  }, 10_000);

  it('giữ hộp thoại và báo lý do khi người khác đã ghi nhận trước', async () => {
    post.mockRejectedValueOnce(new AppApiError('Khoản này đã được ghi nhận hoàn tiền trước đó', 409, 'REFUND_ALREADY_COMPLETED'));
    const user = openPage();
    await user.click(await screen.findByRole('button', { name: /Ghi nhận đã hoàn/ }));
    await user.type(screen.getByLabelText('Mã giao dịch hoàn tiền'), 'FT1');
    await user.click(screen.getByRole('button', { name: 'Xác nhận đã hoàn' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('đã được ghi nhận');
  });

  it('đưa bộ lọc lên địa chỉ trang và bỏ qua giá trị sửa tay sai', async () => {
    const user = openPage('/admin/refunds?status=SAI&reason=SAI&page=-2');
    await screen.findByText('BK-HOAN-1');
    expect(get).toHaveBeenLastCalledWith('/refunds', expect.objectContaining({ params: { page: 1, pageSize: 10, status: 'PENDING', reason: undefined, search: undefined } }));
    await user.selectOptions(screen.getByLabelText('Trạng thái'), 'REFUNDED');
    await waitFor(() => expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('/admin/refunds?status=REFUNDED'));
  });

  it('chặn nhân viên vào trang hoàn tiền', async () => {
    openPage('/admin/refunds', EUserRole.STAFF);
    expect(await screen.findByText('Bạn không có quyền truy cập trang này')).toBeInTheDocument();
    expect(get.mock.calls.some(([path]) => path === '/refunds')).toBe(false);
  });
});
