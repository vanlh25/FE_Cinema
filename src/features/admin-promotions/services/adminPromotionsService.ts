import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import type {
  AdminPromotionRecord,
  PromotionFormValues,
  PromotionListQuery,
  PromotionListResult,
} from '../types/adminPromotions.types';

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : fallback;
}

/** Đọc tham số phân trang danh sách khuyến mãi từ URL. */
export function parsePromotionQuery(params: URLSearchParams): PromotionListQuery {
  const pageSize = Math.min(
    parsePositiveInt(params.get('pageSize'), DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  );
  const page = parsePositiveInt(params.get('page'), FIRST_PAGE);
  return { page, pageSize };
}

/** Đồng bộ số trang danh sách khuyến mãi lên URLSearchParams. */
export function serializePromotionQuery(
  query: PromotionListQuery,
  params = new URLSearchParams(),
): URLSearchParams {
  const next = new URLSearchParams(params);
  next.delete('page');
  next.delete('pageSize');
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  return next;
}

/** Lấy danh sách khuyến mãi có phân trang từ GET /promotions. */
export async function fetchAdminPromotions(
  query: PromotionListQuery,
  signal: AbortSignal,
): Promise<PromotionListResult> {
  const response = await httpClient.get<IApiResponse<AdminPromotionRecord[]>>('/promotions', {
    params: { page: query.page, pageSize: query.pageSize },
    signal,
  });
  const promotions = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang khuyến mãi.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { promotions, pagination: response.data.pagination };
}

/** Điều kiện gửi lên máy chủ; bỏ trống thì gửi null để gỡ điều kiện cũ. */
function toConditions(values: PromotionFormValues) {
  return {
    minOrderAmount: values.minOrderAmount ? Number(values.minOrderAmount) : null,
    // Mã giảm tiền mặt không có mức tối đa, kể cả khi ô ẩn còn giá trị cũ.
    maxDiscountAmount: values.discountType === 'PERCENTAGE' && values.maxDiscountAmount ? Number(values.maxDiscountAmount) : null,
    weekdays: values.weekdays.length > 0 ? values.weekdays : null,
    cinemaIds: values.cinemaIds.length > 0 ? values.cinemaIds : null,
  };
}

/** Tạo khuyến mãi mới qua POST /promotions. */
export async function createAdminPromotion(
  values: PromotionFormValues,
): Promise<AdminPromotionRecord> {
  const payload: Record<string, unknown> = {
    code: values.code.trim().toUpperCase(),
    discountType: values.discountType,
    discountValue: Number(values.discountValue),
    startDate: values.startDate,
    endDate: values.endDate,
    isActive: values.isActive,
    ...toConditions(values),
  };
  const description = values.description.trim();
  if (description) payload.description = description;
  if (values.movieId) payload.movieId = Number(values.movieId);
  if (values.maxUsage.trim()) payload.maxUsage = Number(values.maxUsage.trim());

  const response = await httpClient.post<IApiResponse<AdminPromotionRecord>>(
    '/promotions',
    payload,
  );
  return unwrapApiData(response.data);
}

/** Cập nhật khuyến mãi qua PUT /promotions/:id (hỗ trợ gỡ ràng buộc phim/lượt dùng bằng null). */
export async function updateAdminPromotion(
  promotionId: number,
  payload: Record<string, unknown>,
): Promise<AdminPromotionRecord> {
  const response = await httpClient.put<IApiResponse<AdminPromotionRecord>>(
    `/promotions/${promotionId}`,
    payload,
  );
  return unwrapApiData(response.data);
}

/** Đóng gói form cập nhật gửi lên PUT /promotions/:id. */
export async function updateAdminPromotionFromForm(
  promotionId: number,
  values: PromotionFormValues,
): Promise<AdminPromotionRecord> {
  return updateAdminPromotion(promotionId, {
    code: values.code.trim().toUpperCase(),
    description: values.description.trim(),
    discountType: values.discountType,
    discountValue: Number(values.discountValue),
    movieId: values.movieId ? Number(values.movieId) : null,
    startDate: values.startDate,
    endDate: values.endDate,
    maxUsage: values.maxUsage.trim() ? Number(values.maxUsage.trim()) : null,
    isActive: values.isActive,
    ...toConditions(values),
  });
}

/**
 * Xóa khuyến mãi qua DELETE /promotions/:id.
 * Trả về thông điệp BE để phân biệt xóa vĩnh viễn hay chuyển sang ngừng hoạt động mềm.
 */
export async function deleteAdminPromotion(promotionId: number): Promise<string> {
  const response = await httpClient.delete<IApiResponse<null>>(`/promotions/${promotionId}`);
  return response.data.message || 'Đã xử lý xóa khuyến mãi.';
}
