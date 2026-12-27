import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AppApiError } from '../../core/types/api.types';
import { getConcessions } from '../booking/services/bookingApi';
import { PosOrderForm } from './PosOrderForm';
import { createStaffOrder, getStaffQuote, searchCustomers } from './posApi';
import type { BookingShowtime } from '../booking/types/booking.types';

vi.mock('../booking/services/bookingApi', () => ({ getConcessions: vi.fn() }));
vi.mock('./posApi', () => ({
  createStaffOrder: vi.fn(),
  getStaffQuote: vi.fn(),
  searchCustomers: vi.fn(),
}));

const showtime: BookingShowtime = {
  id: 4,
  movieId: 1,
  publicStartTime: '2099-01-01T10:00:00Z',
  status: 'SCHEDULED',
  movie: { title: 'Phim', ageRating: 'P' },
  room: { name: 'Phòng 1', cinemaId: 1 },
  roomType: 'standard',
  seats: [
    {
      seatId: 2,
      row: 'A',
      column: 2,
      status: 'available',
      isCouple: false,
      isMaintenance: false,
      seatType: 'STANDARD',
      gridRow: 1,
      gridColumn: 2,
    },
  ],
  pricePerSeat: 90000,
  seatPrices: [
    { seatType: 'STANDARD', adult: 90000, student: 70000, child: 60000 },
  ],
};

/** Nút chỉ mở khi máy chủ đã tính tiền cho đúng lựa chọn đang hiện. */
async function clickCreate() {
  const button = screen.getByRole('button', { name: 'Tạo đơn' });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  vi.mocked(getConcessions).mockResolvedValue([]);
  vi.mocked(getStaffQuote).mockResolvedValue({
    ticketTotal: 90000,
    concessionTotal: 0,
    promotionDiscount: 0,
    pointsUsed: 0,
    pointsDiscount: 0,
    totalAmount: 90000,
  });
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
        showtime={showtime}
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
  await clickCreate();
  await waitFor(() => expect(onCreated).toHaveBeenCalledWith(8));
  // Tổng tiền hiện trước khi tạo đơn là số máy chủ tính, không gửi ngược lên.
  expect(screen.getByText('Tổng phải trả')).toBeInTheDocument();
  expect(createStaffOrder).toHaveBeenCalledWith({
    showtimeId: 4,
    seatIds: [2],
    audiences: undefined,
    concessions: [],
  });
});

it('không gửi lại khi chưa nhận được kết quả tạo đơn', async () => {
  vi.mocked(createStaffOrder).mockRejectedValue(
    new AppApiError('Mất mạng', 0, 'NETWORK_ERROR'),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PosOrderForm
        showtime={showtime}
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
  await clickCreate();
  expect(
    await screen.findByText(
      'Chưa nhận được kết quả. Hãy kiểm tra đơn tại quầy trước khi tạo lại.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tạo đơn' })).toBeDisabled();
  expect(sessionStorage.getItem('pos-test')).toMatch(/^pending:/);
  expect(searchCustomers).not.toHaveBeenCalled();
});

it('bán vé học sinh tại quầy với tiền vé tính lại ngay', async () => {
  vi.mocked(createStaffOrder).mockRejectedValue(
    new AppApiError('Hết ghế', 409, 'SEAT_NOT_HELD'),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PosOrderForm
        showtime={showtime}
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
  fireEvent.change(screen.getByLabelText('Loại vé ghế A2'), {
    target: { value: 'STUDENT' },
  });
  await clickCreate();
  await waitFor(() =>
    expect(createStaffOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        audiences: [{ seatId: 2, audienceType: 'STUDENT' }],
      }),
    ),
  );
});

it('chỉ khách có tài khoản dùng được mã và điểm, bỏ chọn khách thì bỏ luôn ưu đãi', async () => {
  vi.mocked(searchCustomers).mockResolvedValue([
    { id: 30, fullName: 'Khách Quen', email: 'quen@example.com', phone: null, role: 'CUSTOMER', status: 'ACTIVE', loyaltyPoints: 5000 },
  ]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PosOrderForm
        showtime={showtime}
        hold={{ seatIds: [2], expiredAt: new Date(Date.now() + 60000).toISOString() }}
        pendingKey="pos-test"
        onBack={vi.fn()}
        onCreated={vi.fn()}
        onStartCreate={vi.fn()}
        onFinishCreate={vi.fn()}
      />
    </QueryClientProvider>,
  );
  expect(screen.queryByLabelText('Mã ưu đãi')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Email hoặc số điện thoại'), { target: { value: 'quen' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tìm khách' }));
  fireEvent.click(await screen.findByRole('button', { name: /Khách Quen/ }));
  fireEvent.change(screen.getByLabelText('Mã ưu đãi'), { target: { value: 'cine10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  // Gõ quá số dư thì dừng ở số điểm khách có.
  fireEvent.change(screen.getByLabelText('Điểm trừ vào đơn'), { target: { value: '99999' } });
  await waitFor(() =>
    expect(getStaffQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ customerId: 30, promotionCode: 'CINE10', pointsToUse: 5000 }),
      expect.anything(),
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Bỏ chọn' }));
  await waitFor(() =>
    expect(vi.mocked(getStaffQuote).mock.lastCall?.[0]).toEqual({ showtimeId: 4, seatIds: [2], concessions: [] }),
  );
});
