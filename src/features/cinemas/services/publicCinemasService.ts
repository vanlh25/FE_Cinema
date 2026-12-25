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
  // Tỉnh thành và ảnh trống khi quản lý chưa nhập.
  city?: string | null;
  imageUrl?: string | null;
  status: PublicCinemaStatus;
}

// Tham số lọc và phân trang đồng bộ URL cho trang Hệ thống rạp.
export interface PublicCinemaDirectoryQuery {
  name: string;
  city: string;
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
  // Chuẩn hóa tên rạp và tỉnh thành.
  return {
    name: (params.get('name') ?? '').trim().slice(0, 120),
    city: (params.get('city') ?? '').trim().slice(0, 60),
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
  for (const key of ['name', 'city', 'page', 'pageSize']) {
    next.delete(key);
  }
  // Chỉ ghi các tham số khác mặc định lên URL.
  if (query.name) next.set('name', query.name);
  if (query.city) next.set('city', query.city);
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
      city: query.city || undefined,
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

/** Các tỉnh thành đang có rạp để khách lọc. */
export async function fetchCinemaCities(signal: AbortSignal): Promise<string[]> {
  const response = await httpClient.get<IApiResponse<string[]>>('/cinemas/cities', { signal });
  return unwrapApiData(response.data);
}

/** Khung bản đồ theo địa chỉ, không cần khóa của Google. */
export function mapEmbedUrl(address: string): string {
  return 'https://www.google.com/maps?' + new URLSearchParams({ q: address, hl: 'vi', output: 'embed' }).toString();
}

/** Mở Google Maps chỉ đường từ vị trí của khách tới rạp. */
export function directionsUrl(address: string): string {
  return 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', destination: address }).toString();
}
