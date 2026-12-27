import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { PromotionConditions } from '../../../shared/utils/promotionConditions';
import {
  AppApiError,
  type IApiResponse,
  type IPaginationMeta,
} from '../../../core/types/api.types';

// Loại giảm giá khớp EDiscountType của Backend.
export type PublicDiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

// Thông tin phim rút gọn gắn với ưu đãi dành riêng cho phim (nếu có).
export interface PublicPromotionMovie {
  id: number;
  title: string;
  posterUrl: string | null;
}

// Bản ghi ưu đãi công khai trả về từ GET /promotions/public.
export interface PublicPromotionItem extends PromotionConditions {
  // Tên rạp áp dụng, rỗng khi dùng được ở mọi rạp.
  cinemaNames?: string[];
  id: number;
  code: string;
  description: string | null;
  discountType: PublicDiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  movieId: number | null;
  movie: PublicPromotionMovie | null;
  remainingUsage: number | null;
}

// Kết quả phân trang danh sách ưu đãi công khai.
export interface PublicPromotionsResult {
  promotions: PublicPromotionItem[];
  pagination: IPaginationMeta;
}

// Hằng số phân trang cho trang Ưu đãi công khai.
const FIRST_PAGE = 1;
const PROMOTIONS_PAGE_SIZE = 9;

// Mã tặng riêng cho một khách, ví dụ quà sinh nhật.
export interface PersonalPromotion {
  id: number;
  code: string;
  description: string | null;
  discountType: PublicDiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  startDate: string;
  endDate: string;
}

// Khóa cache riêng từng tài khoản.
export const personalPromotionsKey = (userId: number | undefined) => ['personal-promotions', userId];

/** Mã riêng còn dùng được của khách đang đăng nhập. */
export async function fetchPersonalPromotions(signal: AbortSignal): Promise<PersonalPromotion[]> {
  const response = await httpClient.get<IApiResponse<PersonalPromotion[]>>('/promotions/mine', { signal });
  return unwrapApiData(response.data);
}

/** Đọc số trang hợp lệ từ URLSearchParams. */
export function parsePromotionsPage(params: URLSearchParams): number {
  const raw = params.get('page');
  if (!raw || !/^\d+$/.test(raw)) return FIRST_PAGE;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE ? parsed : FIRST_PAGE;
}

/** Định dạng ngày ISO YYYY-MM-DD sang dd/MM/yyyy theo chuẩn hiển thị Việt Nam. */
export function formatPromotionDate(value: string): string {
  // Tách trực tiếp phần ngày YYYY-MM-DD để không bị lệch múi giờ khi parse Date.
  const dateOnly = value.slice(0, 10);
  const parts = dateOnly.split('-');
  if (parts.length !== 3) return value;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

/** Tải danh sách chương trình ưu đãi đang hiệu lực từ GET /promotions/public. */
export async function fetchPublicPromotions(
  page: number,
  signal: AbortSignal,
): Promise<PublicPromotionsResult> {
  // Gửi yêu cầu phân trang tới endpoint ưu đãi công khai không cần đăng nhập.
  const response = await httpClient.get<IApiResponse<PublicPromotionItem[]>>('/promotions/public', {
    params: { page, pageSize: PROMOTIONS_PAGE_SIZE },
    signal,
  });
  // Giải nén danh sách ưu đãi và đối chiếu metadata phân trang.
  const promotions = unwrapApiData(response.data);
  if (!response.data.pagination) {
    throw new AppApiError(
      'Không nhận được thông tin phân trang ưu đãi.',
      502,
      'MISSING_PAGINATION',
    );
  }
  return { promotions, pagination: response.data.pagination };
}
