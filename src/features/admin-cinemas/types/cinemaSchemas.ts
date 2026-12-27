import { z } from 'zod';

// Biểu thức chính quy số điện thoại khớp tuyệt đối với CreateCinemaDto/UpdateCinemaDto.
const CINEMA_PHONE_REGEX = /^\+?[0-9]{8,15}$/;

// Schema xác thực biểu mẫu thêm/sửa rạp chiếu phim.
export const cinemaFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên rạp chiếu.')
    .max(120, 'Tên rạp tối đa 120 ký tự.'),
  address: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập địa chỉ rạp.')
    .max(255, 'Địa chỉ tối đa 255 ký tự.'),
  city: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tỉnh hoặc thành phố.')
    .max(60, 'Tỉnh thành tối đa 60 ký tự.'),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || CINEMA_PHONE_REGEX.test(val),
      'Số điện thoại chỉ gồm 8–15 chữ số (có thể có dấu + ở đầu).',
    ),
  email: z
    .string()
    .trim()
    .max(120, 'Email tối đa 120 ký tự.')
    .refine(
      (val) => val === '' || z.string().email().safeParse(val).success,
      'Địa chỉ email không hợp lệ.',
    ),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'INACTIVE']),
});

// Schema xác thực biểu mẫu thêm/sửa phòng chiếu.
export const roomFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên phòng chiếu.')
    .max(100, 'Tên phòng tối đa 100 ký tự.'),
  roomType: z.enum(['STANDARD', 'VIP', 'IMAX', 'COUPLE']),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'INACTIVE']),
});
