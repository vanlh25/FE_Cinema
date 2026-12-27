import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { Holiday, PriceRules, PriceSettings, PriceTimeSlot } from '../types/priceRules.types';

/** Đọc phụ thu, khung giờ và ngày lễ. */
export async function fetchPriceRules(signal: AbortSignal): Promise<PriceRules> {
  const { data } = await httpClient.get<IApiResponse<PriceRules>>('/pricing/rules', { signal });
  return unwrapApiData(data);
}

/** Lưu phụ thu và thay toàn bộ khung giờ. */
export async function savePriceRules(rules: PriceSettings & { timeSlots: PriceTimeSlot[] }): Promise<PriceRules> {
  const { data } = await httpClient.put<IApiResponse<PriceRules>>('/pricing/rules', rules);
  return unwrapApiData(data);
}

/** Thêm một ngày lễ theo lịch Việt Nam. */
export async function addHoliday(holiday: Omit<Holiday, 'id'>): Promise<Holiday> {
  const { data } = await httpClient.post<IApiResponse<Holiday>>('/pricing/holidays', holiday);
  return unwrapApiData(data);
}

/** Xóa một ngày lễ. */
export async function removeHoliday(id: number): Promise<void> {
  await httpClient.delete<IApiResponse<null>>(`/pricing/holidays/${id}`);
}
