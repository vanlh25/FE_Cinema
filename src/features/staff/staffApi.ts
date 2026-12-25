import { httpClient, unwrapApiData } from "../../core/api/httpClient";
import type { IApiResponse } from "../../core/types/api.types";
import type { PublicShowtime, ShowtimeDays } from "../showtimes/types/showtimes.types";
import type { AccountTicket } from "../account/services/ticketHistoryApi";

// Dữ liệu tra cứu có thể chứa một vé hoặc tất cả vé trong một đơn.
export interface TicketLookup {
  lookupType: "BOOKING" | "TICKET" | "PHONE";
  bookingCode: string;
  bookingStatus: string | null;
  tickets: AccountTicket[];
  bookingId?: number | null;
  // Số vé còn soát được của cả đơn, kể cả khi chỉ quét một vé.
  pendingTicketCount?: number;
  concessions?: { name: string; quantity: number }[];
  concessionsDeliveredAt?: string | null;
  // Đơn có email thì gửi lại vé được.
  hasEmail?: boolean;
  // Các đơn của một số điện thoại để nhân viên chọn.
  orders?: PhoneOrder[];
}

// Thông tin đủ để nhân viên nhận ra đúng đơn của khách.
export interface PhoneOrder {
  bookingCode: string;
  customerName: string;
  movieTitle: string;
  publicStartTime: string;
  seatLabels: string | null;
}

// Đọc thông tin vé mà không thay đổi trạng thái soát.
export async function lookupTicket(code: string): Promise<TicketLookup> {
  const response = await httpClient.get<IApiResponse<TicketLookup>>(
    `/tickets/lookup/${encodeURIComponent(code)}`,
  );
  return unwrapApiData(response.data);
}

// Chỉ gọi khi nhân viên xác nhận từng vé.
export async function checkInTicket({
  code,
  cinemaId,
  isIdChecked,
}: {
  code: string;
  cinemaId?: number;
  // Nhân viên đã xem thẻ của khách dùng vé học sinh, trẻ em.
  isIdChecked?: boolean;
}): Promise<AccountTicket> {
  const response = await httpClient.post<IApiResponse<AccountTicket>>(
    `/tickets/${encodeURIComponent(code)}/checkin`,
    { cinemaId, isIdChecked },
  );
  return unwrapApiData(response.data);
}

// Soát các vé được chọn của một đơn, máy chủ chỉ nhận khi tất cả đều hợp lệ.
export async function checkInOrder({ bookingCode, ticketIds, isIdChecked }: {
  bookingCode: string;
  ticketIds: number[];
  isIdChecked: boolean;
}): Promise<AccountTicket[]> {
  const response = await httpClient.post<IApiResponse<AccountTicket[]>>(
    `/tickets/orders/${encodeURIComponent(bookingCode)}/checkin`,
    { ticketIds, isIdChecked },
  );
  return unwrapApiData(response.data);
}

// Ghi nhận đã giao toàn bộ bắp nước của đơn, chỉ thành công một lần.
export async function deliverConcessions(bookingId: number): Promise<void> {
  await httpClient.post<IApiResponse<unknown>>(`/bookings/${bookingId}/deliver-concessions`);
}

// Mọi suất trong ngày của rạp, kể cả suất đã chiếu, để tra lại lịch sử.
export async function loadStaffShowtimes(cinemaId: number, date: string, signal: AbortSignal): Promise<PublicShowtime[]> {
  const response = await httpClient.get<IApiResponse<ShowtimeDays>>(`/showtimes/by-cinema/${cinemaId}`, {
    params: { fromDate: date, toDate: date, includePast: true },
    signal,
  });
  // Máy chủ nhóm theo ngày, ở đây chỉ có một ngày nên gộp thành danh sách.
  return Object.values(unwrapApiData(response.data)).flat();
}

// Các tham số được gửi nguyên tới backend để lọc trước phân trang.
export async function loadCheckins(
  params: URLSearchParams,
  signal: AbortSignal,
) {
  const response = await httpClient.get<
    IApiResponse<{
      items: AccountTicket[];
      summary: {
        totalTickets: number;
        checkedInCount: number;
        pendingCount: number;
      };
    }>
  >("/tickets/checkins", { params, signal });
  return {
    ...unwrapApiData(response.data),
    pagination: response.data.pagination,
  };
}
