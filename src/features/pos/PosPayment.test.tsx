import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { PosPayment } from './PosPayment';
import { payCash, readStaffOrder } from './posApi';

vi.mock('./posApi', () => ({ payCash: vi.fn(), readStaffOrder: vi.fn() }));

beforeEach(() => {
  sessionStorage.clear();
  vi.resetAllMocks();
});

it('chỉ hiển thị vé sau khi server xác nhận đã thanh toán', async () => {
  const base = {
    id: 8,
    bookingCode: 'BK-8',
    showtimeId: 4,
    source: 'OFFLINE' as const,
    staffId: 1,
    createdAt: new Date().toISOString(),
    totalAmount: 10000,
    discountAmount: 0,
    expiredAt: new Date(Date.now() + 60000).toISOString(),
    seatHolds: [{ seatId: 2 }],
  };
  vi.mocked(readStaffOrder)
    .mockResolvedValueOnce({ ...base, status: 'PENDING', tickets: [] })
    .mockResolvedValue({
      ...base,
      status: 'PAID',
      tickets: [
        {
          id: 1,
          bookingId: 8,
          status: 'ACTIVE',
          isCheckedIn: false,
          price: 10000,
          qrCode: 'TKT-TEST',
        },
      ],
    });
  vi.mocked(payCash).mockResolvedValue({
    bookingId: 8,
    paymentRequired: false,
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <PosPayment bookingId={8} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Chờ thu tiền mặt.')).toBeInTheDocument();
  expect(screen.queryByText('TKT-TEST')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đã thu tiền' }));
  await waitFor(() => expect(payCash).toHaveBeenCalledTimes(1));
  expect(await screen.findByText('TKT-TEST')).toBeInTheDocument();
});

it('không gửi lại khi chưa xác minh kết quả thu tiền', async () => {
  const order = {
    id: 9,
    bookingCode: 'BK-9',
    showtimeId: 4,
    source: 'OFFLINE' as const,
    staffId: 1,
    createdAt: new Date().toISOString(),
    status: 'PENDING' as const,
    totalAmount: 10000,
    discountAmount: 0,
    expiredAt: new Date(Date.now() + 60000).toISOString(),
    seatHolds: [{ seatId: 2 }],
  };
  vi.mocked(readStaffOrder).mockResolvedValue(order);
  vi.mocked(payCash).mockRejectedValue(new Error('Mất kết nối'));
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <PosPayment bookingId={9} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Xác nhận đã thu tiền' }),
  );
  expect(await screen.findByText('Mất kết nối')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Xác nhận đã thu tiền' }),
  ).toBeDisabled();
  expect(sessionStorage.getItem('staff-pos-payment:9')).toBe('pending');
});
