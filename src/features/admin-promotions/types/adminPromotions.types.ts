import { z } from 'zod';
import type { IPaginationMeta } from '../../../core/types/api.types';
import type { PromotionConditions } from '../../../shared/utils/promotionConditions';
import { DATE_INPUT_REGEX } from '../../admin-showtimes/types/showtimeSchemas';

// Loại giảm giá khớp enum EDiscountType của BE_Cinema.
export type PromotionDiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

// Bản ghi khuyến mãi / voucher trả về từ GET /promotions.
export interface AdminPromotionRecord extends PromotionConditions {
  id: number;
  code: string;
  description: string | null;
  discountType: PromotionDiscountType;
  discountValue: number;
  movieId: number | null;
  movie?: {
    id: number;
    title: string;
  } | null;
  startDate: string;
  endDate: string;
  maxUsage: number | null;
  usedCount: number;
  isActive: boolean;
}

// Tham số phân trang đồng bộ URL cho GET /promotions.
export interface PromotionListQuery {
  page: number;
  pageSize: number;
}

// Kết quả phân trang từ GET /promotions.
export interface PromotionListResult {
  promotions: AdminPromotionRecord[];
  pagination: IPaginationMeta;
}

// Nhãn tiếng Việt cho loại giảm giá.
export const DISCOUNT_TYPE_OPTIONS: ReadonlyArray<{
  value: PromotionDiscountType;
  label: string;
}> = [
  { value: 'PERCENTAGE', label: 'Giảm theo phần trăm (%)' },
  { value: 'FIXED_AMOUNT', label: 'Giảm số tiền cố định (VND)' },
];

// Ô số tiền được bỏ trống khi không đặt điều kiện.
const optionalMoney = z.string().trim()
  .refine((value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100_000_000), 'Bỏ trống hoặc nhập số tiền từ 1 đến 100.000.000.');

// Schema Zod kiểm tra biểu mẫu thêm/sửa khuyến mãi khớp PromotionService của BE_Cinema.
export const promotionFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập mã khuyến mãi.')
      .max(50, 'Mã khuyến mãi tối đa 50 ký tự.')
      .regex(/^[A-Za-z0-9_-]+$/, 'Mã khuyến mãi chỉ gồm chữ cái, số, dấu gạch ngang hoặc gạch dưới.'),
    description: z.string().trim().max(500, 'Mô tả tối đa 500 ký tự.'),
    discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
    discountValue: z
      .string()
      .trim()
      .refine((value) => /^\d+$/.test(value) && Number(value) >= 1, 'Giá trị giảm phải là số nguyên lớn hơn 0.'),
    movieId: z.string(),
    startDate: z
      .string()
      .regex(DATE_INPUT_REGEX, 'Vui lòng chọn ngày bắt đầu hợp lệ.'),
    endDate: z
      .string()
      .regex(DATE_INPUT_REGEX, 'Vui lòng chọn ngày kết thúc hợp lệ.'),
    maxUsage: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 1),
        'Giới hạn lượt dùng phải bỏ trống (không giới hạn) hoặc là số nguyên tối thiểu 1.',
      ),
    isActive: z.boolean(),
    minOrderAmount: optionalMoney,
    maxDiscountAmount: optionalMoney,
    weekdays: z.array(z.number()),
    cinemaIds: z.array(z.number()),
  })
  .superRefine((data, ctx) => {
    const numericValue = Number(data.discountValue);
    // Kiểm tra phần trăm giảm giá không vượt quá 100%.
    if (data.discountType === 'PERCENTAGE' && numericValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountValue'],
        message: 'Mức giảm theo phần trăm không được vượt quá 100%.',
      });
    }
    // Kiểm tra ngày kết thúc không nhỏ hơn ngày bắt đầu.
    if (
      DATE_INPUT_REGEX.test(data.startDate) &&
      DATE_INPUT_REGEX.test(data.endDate) &&
      data.endDate < data.startDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      });
    }
  });

// Kiểu dữ liệu biểu mẫu khuyến mãi.
export type PromotionFormValues = z.infer<typeof promotionFormSchema>;
