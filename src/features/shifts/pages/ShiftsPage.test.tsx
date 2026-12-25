import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthContext, type IAuthContextValue } from '../../../core/auth/authContextInstance';
import { EUserRole, EUserStatus } from '../../../core/types/auth.types';
import PosPage from '../../pos/PosPage';
import * as shiftsApi from '../services/shiftsApi';
import ShiftsPage from './ShiftsPage';

vi.mock('../services/shiftsApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/shiftsApi')>()),
  fetchCurrentShift: vi.fn(),
  fetchShifts: vi.fn(),
  openShift: vi.fn(),
  closeShift: vi.fn(),
}));

const shift: shiftsApi.ShiftSummary = {
  id: 3, staffId: 7, staffName: 'Nhân viên A', cinemaId: 5, cinemaName: 'Rạp A',
  openingCash: 500_000, openedAt: '2026-12-25T02:00:00Z', closedAt: null, countedCash: null, note: null,
  orderCount: 2, cashTotal: 300_000, transferTotal: 90_000, cardTotal: 0, expectedCash: 800_000, difference: null,
};
const auth: IAuthContextValue = {
  user: { id: 7, email: 's@example.com', fullName: 'Nhân viên A', role: EUserRole.STAFF, phone: null, status: EUserStatus.ACTIVE, loyaltyPoints: 0, cinemaId: 5 },
  isAuthenticated: true, isInitializing: false, setSession: vi.fn(), updateProfileIdentity: vi.fn(), clearSession: vi.fn(), logout: vi.fn(), refreshSession: vi.fn(),
};
const open = (page: React.ReactNode) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <AuthContext value={auth}><MemoryRouter>{page}</MemoryRouter></AuthContext>
  </QueryClientProvider>,
);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(shiftsApi.fetchShifts).mockResolvedValue({ shifts: [], pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 } });
});

it('chưa mở ca thì quầy vé chỉ hiện form mở ca', async () => {
  vi.mocked(shiftsApi.fetchCurrentShift).mockResolvedValue(null);
  vi.mocked(shiftsApi.openShift).mockResolvedValue(shift);
  open(<PosPage />);
  const cash = await screen.findByLabelText('Tiền đầu ca (đ)');
  expect(screen.queryByLabelText('Ngày chiếu')).not.toBeInTheDocument();
  // Bỏ trống thì phải nhập, không tự hiểu là 0.
  fireEvent.click(screen.getByRole('button', { name: 'Mở ca' }));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(shiftsApi.openShift).not.toHaveBeenCalled();
  fireEvent.change(cash, { target: { value: '500000' } });
  expect(cash).toHaveValue('500.000');
  fireEvent.click(screen.getByRole('button', { name: 'Mở ca' }));
  await waitFor(() => expect(vi.mocked(shiftsApi.openShift).mock.calls[0]?.[0]).toEqual({ openingCash: 500_000 }));
});

it('chốt ca lệch tiền phải ghi lý do', async () => {
  vi.mocked(shiftsApi.fetchCurrentShift).mockResolvedValue(shift);
  vi.mocked(shiftsApi.closeShift).mockResolvedValue({ ...shift, closedAt: '2026-12-25T10:00:00Z', countedCash: 790_000, difference: -10_000 });
  open(<ShiftsPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Chốt ca' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.change(screen.getByLabelText('Tiền mặt đếm được (đ)'), { target: { value: '790000' } });
  expect(screen.getByText(/^Thiếu 10\.000/)).toBeInTheDocument();
  const submit = Array.from(dialog.querySelectorAll('button')).find((button) => button.type === 'submit');
  expect(submit).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Lý do lệch tiền/), { target: { value: 'Thối nhầm' } });
  if (submit) fireEvent.click(submit);
  await waitFor(() => expect(vi.mocked(shiftsApi.closeShift).mock.calls[0]?.[0]).toEqual({ shiftId: 3, countedCash: 790_000, note: 'Thối nhầm' }));
  expect(await screen.findByText(/Đã chốt ca của Nhân viên A\. Thiếu/)).toBeInTheDocument();
});
