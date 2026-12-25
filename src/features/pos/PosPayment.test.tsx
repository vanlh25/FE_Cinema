import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AppApiError } from '../../core/types/api.types';
import { cancelCustomerBooking } from '../booking/services/bookingApi';
import { PosPayment } from './PosPayment';
import { collectPayment, readStaffOrder } from './posApi';

vi.mock('./posApi', () => ({ collectPayment: vi.fn(), readStaffOrder: vi.fn() }));
vi.mock('../booking/services/bookingApi', () => ({
  cancelCustomerBooking: vi.fn(),
  resendTickets: vi.fn(),
}));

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
  vi.mocked(collectPayment).mockResolvedValue({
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
  expect(await screen.findByText('Thu tiền trong')).toBeInTheDocument();
  expect(screen.queryByText('TKT-TEST')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đã thu tiền' }));
  await waitFor(() => expect(collectPayment).toHaveBeenCalledTimes(1));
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
  vi.mocked(collectPayment).mockRejectedValue(new Error('Mất kết nối'));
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

const pendingOrder = {
  id: 10,
  bookingCode: 'BK-10',
  showtimeId: 4,
  source: 'OFFLINE' as const,
  staffId: 1,
  createdAt: new Date().toISOString(),
  status: 'PENDING' as const,
  totalAmount: 130000,
  discountAmount: 0,
  expiredAt: new Date(Date.now() + 60000).toISOString(),
  seatHolds: [{ seatId: 2 }],
};
const openPayment = (onDone = vi.fn()) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PosPayment bookingId={10} onDone={onDone} />
    </QueryClientProvider>,
  );

it('tính tiền thối và không cho xác nhận khi khách đưa thiếu', async () => {
  vi.mocked(readStaffOrder).mockResolvedValue(pendingOrder);
  openPayment();
  const cash = await screen.findByLabelText('Khách đưa (đ)');
  fireEvent.change(cash, { target: { value: '100000' } });
  expect(screen.getByText('Còn thiếu')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Xác nhận đã thu tiền' })).toBeDisabled();
  fireEvent.change(cash, { target: { value: '200000' } });
  expect(screen.getByText('Tiền thối').parentElement).toHaveTextContent('70.000');
  expect(screen.getByRole('button', { name: 'Xác nhận đã thu tiền' })).toBeEnabled();
});

it('quẹt thẻ phải có mã giao dịch; bị từ chối rõ ràng thì sửa và gửi lại được', async () => {
  vi.mocked(readStaffOrder).mockResolvedValue(pendingOrder);
  vi.mocked(collectPayment).mockRejectedValue(new AppApiError('Mã giao dịch này đã được dùng', 409, 'REFERENCE_CODE_USED'));
  openPayment();
  fireEvent.click(await screen.findByLabelText('Quẹt thẻ'));
  const submit = screen.getByRole('button', { name: 'Xác nhận đã thu tiền' });
  expect(submit).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Mã giao dịch'), { target: { value: 'REF123' } });
  fireEvent.click(submit);
  expect(await screen.findByText('Mã giao dịch này đã được dùng')).toBeInTheDocument();
  expect(collectPayment).toHaveBeenCalledWith({ bookingId: 10, method: 'CARD', referenceCode: 'REF123' });
  await waitFor(() => expect(submit).toBeEnabled());
});

it('hủy đơn phải xác nhận rồi mới bán tiếp', async () => {
  const onDone = vi.fn();
  vi.mocked(readStaffOrder).mockResolvedValueOnce(pendingOrder).mockResolvedValue({ ...pendingOrder, status: 'CANCELLED' });
  vi.mocked(cancelCustomerBooking).mockResolvedValue();
  openPayment(onDone);
  fireEvent.click(await screen.findByRole('button', { name: 'Hủy đơn' }));
  expect(cancelCustomerBooking).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Hủy đơn này' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Bán vé tiếp' }));
  expect(cancelCustomerBooking).toHaveBeenCalledWith(10);
  expect(onDone).toHaveBeenCalled();
});

it('vẫn hiện tiền thối sau khi thu xong', async () => {
  vi.mocked(readStaffOrder).mockResolvedValueOnce(pendingOrder).mockResolvedValue({ ...pendingOrder, status: 'PAID', tickets: [] });
  vi.mocked(collectPayment).mockResolvedValue({ bookingId: 10, paymentRequired: false });
  openPayment();
  fireEvent.change(await screen.findByLabelText('Khách đưa (đ)'), { target: { value: '200000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đã thu tiền' }));
  await screen.findByText('Đã thanh toán. Vé đã sẵn sàng.');
  expect(screen.getByText('Tiền thối')).toHaveTextContent('70.000');
});
