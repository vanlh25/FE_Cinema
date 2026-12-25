import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import type {
  AdminConcessionProduct,
  CinemaStock,
  ConcessionFormValues,
  ConcessionListQuery,
  ConcessionListResult,
} from '../types/adminConcessions.types';

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

/** Đọc số nguyên dương an toàn từ URLSearchParams. */
function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Đọc bộ lọc danh sách bắp nước từ URL (mặc định Admin xem cả món đã ngừng bán). */
export function parseConcessionQuery(params: URLSearchParams): ConcessionListQuery {
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  return {
    search: (params.get('search') ?? '').trim().slice(0, 100),
    inStockOnly: params.get('inStockOnly') === 'true',
    // Mặc định true để Admin thấy cả món ngừng kinh doanh; chỉ false khi URL đặt rõ 'false'.
    includeInactive: params.get('includeInactive') !== 'false',
    cinemaId: parsePublicId(params.get('cinemaId')),
    page,
    pageSize,
  };
}

/** Chuyển bộ lọc bắp nước thành URLSearchParams để đồng bộ URL. */
export function serializeConcessionQuery(
  query: ConcessionListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of ['search', 'inStockOnly', 'includeInactive', 'cinemaId', 'page', 'pageSize']) {
    next.delete(key);
  }
  if (query.search) next.set('search', query.search);
  if (query.inStockOnly) next.set('inStockOnly', 'true');
  if (!query.includeInactive) next.set('includeInactive', 'false');
  if (query.cinemaId) next.set('cinemaId', String(query.cinemaId));
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Đóng gói payload tạo/sửa sản phẩm bắp nước (bỏ chuỗi rỗng ở imageUrl tránh lỗi @IsUrl). */
function buildConcessionPayload(values: ConcessionFormValues) {
  const description = values.description.trim();
  const imageUrl = values.imageUrl.trim();
  return {
    name: values.name.trim(),
    description: description || null,
    imageUrl: imageUrl || null,
    price: Number(values.price),
    isActive: values.isActive,
  };
}

/** Tải danh sách bắp nước/combo có phân trang từ GET /concessions. */
export async function fetchAdminConcessions(
  query: ConcessionListQuery,
  signal: AbortSignal,
): Promise<ConcessionListResult> {
  const response = await httpClient.get<IApiResponse<AdminConcessionProduct[]>>('/concessions', {
    params: {
      page: query.page,
      pageSize: query.pageSize,
      search: query.search || undefined,
      inStockOnly: query.inStockOnly ? 'true' : undefined,
      includeInactive: query.includeInactive ? 'true' : undefined,
      cinemaId: query.cinemaId ?? undefined,
    },
    signal,
  });
  const products = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang bắp nước.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { products, pagination: response.data.pagination };
}

/** Tạo sản phẩm bắp nước/combo mới qua POST /concessions. */
export async function createAdminConcession(
  values: ConcessionFormValues,
): Promise<AdminConcessionProduct> {
  const response = await httpClient.post<IApiResponse<AdminConcessionProduct>>(
    '/concessions',
    // Số lượng ban đầu áp dụng cho mỗi rạp; về sau nhập kho theo từng rạp.
    { ...buildConcessionPayload(values), stockQuantity: Number(values.stockQuantity) },
  );
  return unwrapApiData(response.data);
}

/** Cập nhật thông tin hoặc trạng thái kinh doanh của sản phẩm qua PUT /concessions/:id. */
export async function updateAdminConcession(
  productId: number,
  payload: Partial<{
    name: string;
    description: string | null;
    imageUrl: string | null;
    price: number;
    isActive: boolean;
  }>,
): Promise<AdminConcessionProduct> {
  const response = await httpClient.put<IApiResponse<AdminConcessionProduct>>(
    `/concessions/${productId}`,
    payload,
  );
  return unwrapApiData(response.data);
}

/** Cập nhật từ form đầy đủ sang PUT /concessions/:id. */
export async function updateAdminConcessionFromForm(
  productId: number,
  values: ConcessionFormValues,
): Promise<AdminConcessionProduct> {
  return updateAdminConcession(productId, buildConcessionPayload(values));
}

/**
 * Xóa sản phẩm bắp nước qua DELETE /concessions/:id.
 * Trả về thông điệp từ BE để phân biệt xóa vĩnh viễn hay tự động chuyển sang ngừng kinh doanh.
 */
export async function deleteAdminConcession(productId: number): Promise<string> {
  const response = await httpClient.delete<IApiResponse<null>>(`/concessions/${productId}`);
  return response.data.message || 'Đã xử lý xóa sản phẩm.';
}

/** Tồn kho của một sản phẩm ở mọi rạp. */
export async function fetchConcessionStocks(productId: number, signal: AbortSignal): Promise<CinemaStock[]> {
  const response = await httpClient.get<IApiResponse<CinemaStock[]>>(`/concessions/${productId}/stocks`, { signal });
  return unwrapApiData(response.data);
}

/** Cộng hoặc trừ kho của các rạp; gửi phần thay đổi để không ghi đè số vừa bán. */
export async function adjustConcessionStocks(
  productId: number,
  changes: { cinemaId: number; change: number }[],
): Promise<CinemaStock[]> {
  const response = await httpClient.post<IApiResponse<CinemaStock[]>>(`/concessions/${productId}/stocks`, { changes });
  return unwrapApiData(response.data);
}
