import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AppApiError } from '../../core/types/api.types';
import { getConcessions } from '../booking/services/bookingApi';
import { PosOrderForm } from './PosOrderForm';
import { createStaffOrder, searchCustomers } from './posApi';

vi.mock('../booking/services/bookingApi', () => ({ getConcessions: vi.fn() }));
vi.mock('./posApi', () => ({
  createStaffOrder: vi.fn(),
  searchCustomers: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  vi.mocked(getConcessions).mockResolvedValue([]);
});

it('bán cho khách vãng lai và không gửi giá do frontend tính', async () => {
  const onCreated = vi.fn();
  vi.mocked(createStaffOrder).mockResolvedValue({
    id: 8,
    bookingCode: 'BK-8',
    showtimeId: 4,
    status: 'PENDING',
    totalAmount: 10000,
    discountAmount: 0,
    expiredAt: new Date(Date.now() + 60000).toISOString(),
    seatHolds: [{ seatId: 2 }],
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PosOrderForm
        showtimeId={4}
        hold={{
          seatIds: [2],
          expiredAt: new Date(Date.now() + 60000).toISOString(),
        }}
        pendingKey="pos-test"
        onBack={vi.fn()}
        onCreated={onCreated}
        onStartCreate={vi.fn()}
        onFinishCreate={vi.fn()}
      />
    </QueryClientProvider>,
  );
  await screen.findByText('Không có sản phẩm đang bán.');
  fireEvent.click(screen.getByRole('button', { name: 'Tạo đơn' }));
  await waitFor(() => expect(onCreated).toHaveBeenCalledWith(8));
  expect(createStaffOrder).toHaveBeenCalledWith(4, [2], [], undefined);
});

it('không gửi lại khi chưa nhận được kết quả tạo đơn', async () => {
  vi.mocked(createStaffOrder).mockRejectedValue(
    new AppApiError('Mất mạng', 0, 'NETWORK_ERROR'),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PosOrderForm
        showtimeId={4}
        hold={{
          seatIds: [2],
          expiredAt: new Date(Date.now() + 60000).toISOString(),
        }}
        pendingKey="pos-test"
        onBack={vi.fn()}
        onCreated={vi.fn()}
        onStartCreate={vi.fn()}
        onFinishCreate={vi.fn()}
      />
    </QueryClientProvider>,
  );
  await screen.findByText('Không có sản phẩm đang bán.');
  fireEvent.click(screen.getByRole('button', { name: 'Tạo đơn' }));
  expect(
    await screen.findByText(
      'Chưa nhận được kết quả. Hãy kiểm tra đơn tại quầy trước khi tạo lại.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tạo đơn' })).toBeDisabled();
  expect(sessionStorage.getItem('pos-test')).toMatch(/^pending:/);
  expect(searchCustomers).not.toHaveBeenCalled();
});
