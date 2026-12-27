import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthContext } from '../../core/auth/authContextInstance';
import { EUserRole, EUserStatus } from '../../core/types/auth.types';
import CheckinHistoryPage from './CheckinHistoryPage';
import { loadCheckins, loadStaffShowtimes } from './staffApi';

vi.mock('./staffApi', () => ({ loadCheckins: vi.fn(), loadStaffShowtimes: vi.fn() }));

function CurrentUrl() {
  const location = useLocation();
  return <output>{location.search}</output>;
}

/** Mở trang bằng nhân viên đã được phân công rạp số 3. */
function openHistory(search: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthContext value={{
        user: { id: 2, email: 'nv@example.test', fullName: 'Nhân viên', role: EUserRole.STAFF, status: EUserStatus.ACTIVE, phone: null, loyaltyPoints: 0, cinemaId: 3 },
        isAuthenticated: true, isInitializing: false, setSession: vi.fn(), updateProfileIdentity: vi.fn(), clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
      }}>
        <MemoryRouter initialEntries={['/staff/history' + search]}><CheckinHistoryPage /><CurrentUrl /></MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(loadCheckins).mockReset().mockResolvedValue({
    summary: { totalTickets: 0, checkedInCount: 0, pendingCount: 0 },
    items: [],
    pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
  });
  vi.mocked(loadStaffShowtimes).mockReset().mockResolvedValue([
    { id: 42, publicStartTime: '2026-12-24T12:30:00Z', movieEndTime: '2026-12-24T14:30:00Z', price: 90_000, seatsLeft: 10, languageVersion: 'SUBTITLED', format: 'FORMAT_2D', movie: { id: 1, title: 'Phim thử' }, room: { id: 5, name: 'Phòng 1' } },
  ]);
});

it('đọc bộ lọc từ URL và gửi thay đổi tới máy chủ từ trang đầu', async () => {
  openHistory('?showtimeId=42&page=2');
  await screen.findByText('Không tìm thấy vé phù hợp.');
  fireEvent.change(screen.getByLabelText('Trạng thái'), { target: { value: 'true' } });
  await waitFor(() => expect(screen.getByText('?showtimeId=42&isCheckedIn=true')).toBeInTheDocument());
  await waitFor(() => expect(vi.mocked(loadCheckins).mock.calls.some(([params]) => params.get('isCheckedIn') === 'true' && !params.has('page'))).toBe(true));
});

it('nhân viên chọn suất theo tên trong rạp của mình, không có ô chọn rạp', async () => {
  openHistory('');
  const option = await screen.findByRole('option', { name: '19:30 · Phim thử · Phòng 1' });
  expect(vi.mocked(loadStaffShowtimes).mock.calls[0]?.[0]).toBe(3);
  expect(screen.queryByLabelText('Rạp')).not.toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Suất chiếu'), option);
  await waitFor(() => expect(vi.mocked(loadCheckins).mock.calls.at(-1)?.[0].get('showtimeId')).toBe('42'));
});
