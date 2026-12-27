import { z } from 'zod';
import type { IPaginationMeta } from '../../../core/types/api.types';

// Bản ghi sản phẩm bắp nước/combo trả về từ GET /concessions.
export interface AdminConcessionProduct {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  // Tồn của rạp đang lọc, hoặc tổng mọi rạp.
  stockQuantity: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Số lượng còn lại của một sản phẩm ở một rạp.
export interface CinemaStock {
  cinemaId: number;
  cinemaName: string;
  quantity: number;
}

// Tham số lọc và phân trang đồng bộ URL khớp GetConcessionsQueryDto.
export interface ConcessionListQuery {
  search: string;
  inStockOnly: boolean;
  includeInactive: boolean;
  cinemaId: number | null;
  page: number;
  pageSize: number;
}

// Dữ liệu cập nhật một phần cho bộ lọc bắp nước.
export type ConcessionFilterPatch = Partial<
  Pick<ConcessionListQuery, 'search' | 'inStockOnly' | 'includeInactive' | 'cinemaId'>
>;

// Kết quả phân trang từ GET /concessions.
export interface ConcessionListResult {
  products: AdminConcessionProduct[];
  pagination: IPaginationMeta;
}

// Kiểm tra URL ảnh hợp lệ (cho phép bỏ trống, chỉ nhận http:// hoặc https://).
function isOptionalWebUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Schema Zod kiểm tra form thêm/sửa sản phẩm bắp nước khớp DTO của BE_Cinema.
export const concessionFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên sản phẩm.')
    .max(150, 'Tên sản phẩm tối đa 150 ký tự.'),
  description: z.string().trim().max(1000, 'Mô tả sản phẩm tối đa 1000 ký tự.'),
  imageUrl: z
    .string()
    .trim()
    .max(500, 'Đường dẫn ảnh tối đa 500 ký tự.')
    .refine(isOptionalWebUrl, 'Đường dẫn ảnh phải là URL http:// hoặc https:// hợp lệ.'),
  price: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value), 'Giá bán phải là số nguyên không âm (VND).')
    .refine((value) => Number(value) <= 50_000_000, 'Giá bán vượt quá giới hạn cho phép.'),
  stockQuantity: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value), 'Tồn kho phải là số nguyên không âm.')
    .refine((value) => Number(value) <= 1_000_000, 'Số lượng tồn kho vượt quá giới hạn.'),
  isActive: z.boolean(),
});

// Kiểu dữ liệu biểu mẫu thêm/sửa bắp nước.
export type ConcessionFormValues = z.infer<typeof concessionFormSchema>;

// Ngưỡng cảnh báo tồn kho thấp trên giao diện quản trị.
export const LOW_STOCK_THRESHOLD = 10;
