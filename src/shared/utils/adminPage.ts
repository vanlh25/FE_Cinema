import { httpClient, unwrapApiData } from '../../core/api/httpClient';
import { AppApiError, type IApiResponse, type IPaginationMeta } from '../../core/types/api.types';

// Kết quả một trang của bảng quản trị.
export interface AdminPageData<T> {
  items: T[];
  pagination: IPaginationMeta;
}

/** Tải một trang; tham số trống hoặc undefined không được gửi lên máy chủ. */
export async function fetchAdminPage<T>(path: string, params: Record<string, string | number | undefined>, signal: AbortSignal): Promise<AdminPageData<T>> {
  const { data } = await httpClient.get<IApiResponse<T[]>>(path, {
    params: Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined)),
    signal,
  });
  const items = unwrapApiData(data);
  if (!data.pagination) throw new AppApiError('Không nhận được thông tin phân trang.', 502, 'MISSING_PAGINATION');
  return { items, pagination: data.pagination };
}

/** Ghi thay đổi bộ lọc lên địa chỉ trang; đổi bộ lọc thì về trang 1. */
export function patchSearchParams(params: URLSearchParams, patch: Record<string, string>): URLSearchParams {
  const next = new URLSearchParams(params);
  if (!('page' in patch)) next.delete('page');
  for (const [key, value] of Object.entries(patch)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}
