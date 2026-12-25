import { httpClient, unwrapApiData } from '../../core/api/httpClient';
import type { IApiResponse } from '../../core/types/api.types';
import type { AccountTicket } from '../account/services/ticketHistoryApi';
import type {
  ConcessionLine,
  SeatAudience,
  CreatedBooking,
  SeatReservation,
} from '../booking/types/booking.types';

export interface PosCustomer {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  loyaltyPoints: number;
}

export interface PosOrder extends CreatedBooking {
  source: 'ONLINE' | 'OFFLINE';
  staffId: number | null;
  createdAt: string;
  tickets?: AccountTicket[];
  showtime?: {
    publicStartTime: string;
    movie?: { title: string };
    room?: { name: string; cinema?: { name: string } };
  };
  seatHolds: {
    seatId: number;
    seat?: { row: string; number: number; label?: string | null };
  }[];
  bookingConcessions?: {
    quantity: number;
    subtotal: number | string;
    product?: { name: string };
  }[];
}

// Giữ ghế theo nhân viên xác thực thay vì tài khoản khách được chọn.
export async function holdStaffSeats(showtimeId: number, seatIds: number[]) {
  const { data } = await httpClient.post<IApiResponse<SeatReservation>>(
    '/bookings/staff/hold-seats',
    { showtimeId, seatIds },
  );
  return unwrapApiData(data);
}

export async function searchCustomers(keyword: string) {
  const { data } = await httpClient.get<IApiResponse<PosCustomer[]>>(
    '/users/search',
    { params: { keyword } },
  );
  return unwrapApiData(data).filter(
    (user) => user.role === 'CUSTOMER' && user.status === 'ACTIVE',
  );
}

export async function createStaffOrder(
  showtimeId: number,
  seatIds: number[],
  concessions: ConcessionLine[],
  customerId?: number,
  audiences?: SeatAudience[],
) {
  const { data } = await httpClient.post<IApiResponse<CreatedBooking>>(
    '/bookings/staff',
    { showtimeId, seatIds, audiences, concessions, ...(customerId ? { customerId } : {}) },
  );
  return unwrapApiData(data);
}

export async function readStaffOrder(id: number, signal?: AbortSignal) {
  const { data } = await httpClient.get<IApiResponse<PosOrder>>(
    '/bookings/' + id,
    { signal },
  );
  return unwrapApiData(data);
}

// Danh sách gần đây chỉ là gợi ý; mỗi đơn vẫn được đối chiếu trước khi mở.
export async function getRecentStaffOrders() {
  const { data } = await httpClient.get<IApiResponse<PosOrder[]>>('/bookings', {
    params: { page: 1, pageSize: 100 },
  });
  return unwrapApiData(data);
}

export async function payCash(bookingId: number) {
  const { data } = await httpClient.post<
    IApiResponse<{ bookingId: number; paymentRequired: boolean }>
  >('/payments/checkout', { bookingId, method: 'CASH' });
  return unwrapApiData(data);
}
