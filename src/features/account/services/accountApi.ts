import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse, type IPaginationMeta } from '../../../core/types/api.types';

// Đồng nhất số phần tử trên các danh sách trong khu vực tài khoản.
const ACCOUNT_PAGE_SIZE = 10;

export interface AccountPageData<T> {
  items: T[];
  pagination: IPaginationMeta;
}

/** Đọc tài nguyên của phiên đang đăng nhập, không gửi ID tài khoản trong request. */
export async function readAccountData<T>(path: string, signal?: AbortSignal) {
  const { data } = await httpClient.get<IApiResponse<T>>(path, { signal });
  return unwrapApiData(data);
}

/** Bóc danh sách và giữ nguyên metadata để phân trang theo backend. */
export async function readAccountPage<T>(path: string, page: number, signal?: AbortSignal): Promise<AccountPageData<T>> {
  const { data } = await httpClient.get<IApiResponse<T[]>>(path, { params: { page, pageSize: ACCOUNT_PAGE_SIZE }, signal });
  const items = unwrapApiData(data);
  if (!data.pagination) throw new AppApiError('Không đọc được thông tin phân trang.', 502, 'INVALID_PAGE_RESPONSE');
  return { items, pagination: data.pagination };
}

/** Không để lộ thông tin tài nguyên khi server từ chối tài khoản hiện tại. */
export function isAccountResourceMissing(error: Error | null) {
  return error instanceof AppApiError && (error.status === 403 || error.status === 404);
}
