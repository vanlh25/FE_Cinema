import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PosRecovery } from './PosRecovery';
import { getRecentStaffOrders, readStaffOrder } from './posApi';

vi.mock('./posApi', () => ({
  getRecentStaffOrders: vi.fn(),
  readStaffOrder: vi.fn(),
}));

it('chỉ khôi phục đơn của đúng nhân viên, suất và nhóm ghế', async () => {
  const createdAt = new Date().toISOString();
  const booking = {
    id: 8,
    bookingCode: 'BK-8',
    showtimeId: 4,
    source: 'OFFLINE' as const,
    staffId: 1,
    createdAt,
    status: 'PENDING' as const,
    totalAmount: 10000,
    discountAmount: 0,
    expiredAt: createdAt,
    seatHolds: [{ seatId: 2 }],
  };
  sessionStorage.setItem('pos-recovery', 'pending:' + Date.now() + ':2');
  vi.mocked(getRecentStaffOrders).mockResolvedValue([booking]);
  vi.mocked(readStaffOrder)
    .mockResolvedValueOnce({ ...booking, staffId: 3 })
    .mockResolvedValueOnce(booking);
  const onFound = vi.fn();
  render(
    <PosRecovery
      userId={1}
      showtimeId={4}
      pendingKey="pos-recovery"
      onFound={onFound}
      onRetry={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Tìm đơn gần đây' }));
  fireEvent.click(await screen.findByRole('button', { name: 'BK-8' }));
  fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đơn' }));
  expect(
    await screen.findByText('Đơn không khớp phiên đang chờ.'),
  ).toBeInTheDocument();
  expect(onFound).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đơn' }));
  await waitFor(() => expect(onFound).toHaveBeenCalledWith(8));
});
