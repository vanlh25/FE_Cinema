import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import {
  AppApiError,
  type IApiResponse,
  type IPaginationMeta,
} from '../../../core/types/api.types';

// Trạng thái hoạt động của cụm rạp theo enum ECinemaStatus của Backend.
export type PublicCinemaStatus = 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';

// Bản ghi rạp chiếu công khai trả về từ GET /cinemas.
export interface PublicCinemaDirectoryItem {
  id: number;
  name: string;
  address: string;
  phone?: string | null;
  email?: string | null;
  status: PublicCinemaStatus;
}

// Tham số lọc và phân trang đồng bộ URL cho trang Hệ thống rạp.
export interface PublicCinemaDirectoryQuery {
  name: string;
  address: string;
  page: number;
  pageSize: number;
}

// Kết quả phân trang cụm rạp từ máy chủ.
export interface PublicCinemaDirectoryResult {
  cinemas: PublicCinemaDirectoryItem[];
  pagination: IPaginationMeta;
}

// Hằng số phân trang mặc định cho danh mục rạp công khai.
const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 9;
const MAX_PAGE_SIZE = 50;

/** Đọc số nguyên dương an toàn từ tham số truy vấn URL. */
function parsePositiveInt(value: string | null, fallback: number): number {
  // Chỉ chấp nhận chuỗi chữ số nguyên dương tránh NaN hoặc số âm.
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Đọc bộ lọc rạp công khai từ URLSearchParams. */
export function parsePublicCinemaQuery(params: URLSearchParams): PublicCinemaDirectoryQuery {
  // Đọc trang hiện tại và kích thước trang trong ngưỡng cho phép.
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  // Chuẩn hóa từ khóa tên rạp và địa chỉ.
  return {
    name: (params.get('name') ?? '').trim().slice(0, 120),
    address: (params.get('address') ?? '').trim().slice(0, 200),
    page,
    pageSize,
  };
}

/** Ghi bộ lọc rạp công khai lên URLSearchParams gọn gàng. */
export function serializePublicCinemaQuery(
  query: PublicCinemaDirectoryQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  // Tạo bản sao để không thay đổi trực tiếp tham số hiện tại.
  const next = new URLSearchParams(params);
  for (const key of ['name', 'address', 'page', 'pageSize']) {
    next.delete(key);
  }
  // Chỉ ghi các tham số khác mặc định lên URL.
  if (query.name) next.set('name', query.name);
  if (query.address) next.set('address', query.address);
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Tải danh sách hệ thống rạp có phân trang từ GET /cinemas. */
export async function fetchPublicCinemasDirectory(
  query: PublicCinemaDirectoryQuery,
  signal: AbortSignal,
): Promise<PublicCinemaDirectoryResult> {
  // Gửi đúng các tham số mà GetCinemasQueryDto hỗ trợ.
  const response = await httpClient.get<IApiResponse<PublicCinemaDirectoryItem[]>>('/cinemas', {
    params: {
      name: query.name || undefined,
      address: query.address || undefined,
      page: query.page,
      pageSize: query.pageSize,
    },
    signal,
  });
  // Giải nén danh sách rạp và kiểm tra metadata phân trang từ Backend.
  const cinemas = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang hệ thống rạp.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { cinemas, pagination: response.data.pagination };
}
