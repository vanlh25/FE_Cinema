import { httpClient, unwrapApiData } from "../../core/api/httpClient";
import type { IApiResponse } from "../../core/types/api.types";
import type { AccountTicket } from "../account/services/ticketHistoryApi";

// Dữ liệu tra cứu có thể chứa một vé hoặc tất cả vé trong một đơn.
export interface TicketLookup {
  lookupType: "BOOKING" | "TICKET";
  bookingCode: string;
  bookingStatus: string;
  tickets: AccountTicket[];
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
}: {
  code: string;
  cinemaId?: number;
}): Promise<AccountTicket> {
  const response = await httpClient.post<IApiResponse<AccountTicket>>(
    `/tickets/${encodeURIComponent(code)}/checkin`,
    { cinemaId },
  );
  return unwrapApiData(response.data);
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
