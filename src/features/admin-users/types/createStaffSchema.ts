import { z } from 'zod';

// Quy tắc nhập khớp với máy chủ
export const createStaffSchema = z.object({
  fullName: z.string().trim().min(1, 'Nhập họ và tên.').max(120, 'Họ và tên tối đa 120 ký tự.'),
  email: z.string().trim().email('Email không hợp lệ.').max(120, 'Email tối đa 120 ký tự.'),
  // Cho phép để trống, có nhập thì phải đúng dạng
  phone: z.string().trim().regex(/^([0-9+\-\s]{8,15})?$/, 'Số điện thoại không đúng định dạng.'),
  // Ô chọn trả về chuỗi, đổi sang số khi gửi
  cinemaId: z.string().min(1, 'Chọn rạp phụ trách.'),
});

export type CreateStaffValues = z.infer<typeof createStaffSchema>;
