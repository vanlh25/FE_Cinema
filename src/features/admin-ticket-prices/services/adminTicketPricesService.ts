import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type {
  AdminTicketPrice,
  TicketPricePayload,
} from '../types/ticketPrices.types';

/** Lấy toàn bộ bảng giá vé hiện tại từ GET /tickets/prices. */
export async function fetchAdminTicketPrices(
  signal: AbortSignal,
): Promise<AdminTicketPrice[]> {
  const response = await httpClient.get<IApiResponse<AdminTicketPrice[]>>('/tickets/prices', {
    signal,
  });
  return unwrapApiData(response.data);
}

/** Tạo mới 1 cấu hình giá vé cho cặp (roomType, dayType) qua POST /tickets/prices. */
export async function createAdminTicketPrice(
  payload: TicketPricePayload,
): Promise<AdminTicketPrice> {
  const response = await httpClient.post<IApiResponse<AdminTicketPrice>>(
    '/tickets/prices',
    payload,
  );
  return unwrapApiData(response.data);
}

/** Cập nhật 1 cấu hình giá vé qua PUT /tickets/prices/:id. */
export async function updateAdminTicketPrice(
  priceId: number,
  payload: TicketPricePayload,
): Promise<AdminTicketPrice> {
  const response = await httpClient.put<IApiResponse<AdminTicketPrice>>(
    `/tickets/prices/${priceId}`,
    payload,
  );
  return unwrapApiData(response.data);
}

/** Xóa 1 cấu hình giá vé chưa từng được dùng để xuất vé qua DELETE /tickets/prices/:id. */
export async function deleteAdminTicketPrice(priceId: number): Promise<void> {
  await httpClient.delete<IApiResponse<null>>(`/tickets/prices/${priceId}`);
}

/** Lưu đồng loạt nhiều cấu hình giá vé (upsert trong transaction) qua POST /tickets/prices/bulk. */
export async function bulkSaveAdminTicketPrices(
  prices: TicketPricePayload[],
): Promise<AdminTicketPrice[]> {
  const response = await httpClient.post<IApiResponse<AdminTicketPrice[]>>(
    '/tickets/prices/bulk',
    { prices },
  );
  return unwrapApiData(response.data);
}
