import { z } from 'zod';
import {
  MAX_BULK_CREATE_DAYS,
  MAX_BULK_TIME_SLOTS,
} from './adminShowtimes.types';

// Biểu thức kiểm tra định dạng ngày YYYY-MM-DD.
export const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Biểu thức kiểm tra khung giờ 24h HH:mm khớp TIME_SLOT_REGEX của BE_Cinema.
export const TIME_SLOT_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Đếm số ngày bao gồm cả hai đầu mút giữa startDate và endDate (YYYY-MM-DD).
 * Trả về số âm hoặc 0 nếu đầu vào sai hoặc ngày kết thúc nhỏ hơn ngày bắt đầu.
 */
export function countInclusiveDays(startDate: string, endDate: string): number {
  // Kiểm tra đúng khuôn dạng ngày trước khi chuyển đổi Date.
  if (!DATE_INPUT_REGEX.test(startDate) || !DATE_INPUT_REGEX.test(endDate)) {
    return 0;
  }
  // Phân tích mốc 00:00:00Z giống ShowtimeService.bulkCreate để tránh lệch giờ mùa hè.
  const startUtc = new Date(`${startDate}T00:00:00.000Z`);
  const endUtc = new Date(`${endDate}T00:00:00.000Z`);
  // Loại trường hợp ngày không tồn tại trên lịch.
  if (Number.isNaN(startUtc.getTime()) || Number.isNaN(endUtc.getTime())) {
    return 0;
  }
  // Tính chênh lệch ngày bao gồm cả ngày bắt đầu và ngày kết thúc.
  return Math.floor((endUtc.getTime() - startUtc.getTime()) / (24 * 3600 * 1000)) + 1;
}

// Quy tắc kiểm tra số phút không âm dạng chuỗi từ ô nhập số.
const nonNegativeMinutesField = z
  .string()
  .trim()
  .refine((value) => /^\d+$/.test(value), 'Vui lòng nhập số phút nguyên không âm.')
  .refine((value) => Number(value) <= 180, 'Số phút đệm không nên vượt quá 180 phút.');

// Schema kiểm tra dữ liệu tạo mới suất chiếu đơn lẻ (P6.05).
export const createShowtimeFormSchema = z.object({
  // Phim bắt buộc phải chọn.
  movieId: z.string().min(1, 'Vui lòng chọn phim chiếu.'),
  // Rạp bắt buộc phải chọn để tải đúng danh sách phòng.
  cinemaId: z.string().min(1, 'Vui lòng chọn rạp chiếu.'),
  // Phòng chiếu bắt buộc phải chọn.
  roomId: z.string().min(1, 'Vui lòng chọn phòng chiếu.'),
  // Ngày chiếu bắt buộc đúng định dạng YYYY-MM-DD.
  showDate: z
    .string()
    .regex(DATE_INPUT_REGEX, 'Vui lòng chọn ngày chiếu hợp lệ.'),
  // Giờ mở cửa bắt buộc đúng định dạng HH:mm.
  showTime: z
    .string()
    .regex(TIME_SLOT_REGEX, 'Vui lòng nhập giờ chiếu theo định dạng HH:mm.'),
  // Định dạng chiếu hợp lệ theo enum BE.
  format: z.enum(['FORMAT_2D', 'FORMAT_3D', 'IMAX']),
  // Rỗng là chọn theo ngôn ngữ của phim.
  languageVersion: z.enum(['', 'SUBTITLED', 'DUBBED', 'ORIGINAL']),
  // Số phút quảng cáo đầu giờ.
  preShowMinutes: nonNegativeMinutesField,
  // Số phút dọn phòng sau khi chiếu.
  postMovieBufferMinutes: nonNegativeMinutesField,
  // Trạng thái ban đầu của suất chiếu.
  status: z.enum(['SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED']),
  // Cho phép xếp suất trước ngày khởi chiếu.
  isEarlyScreening: z.boolean(),
});

// Schema kiểm tra dữ liệu chỉnh sửa suất chiếu đơn lẻ (P6.05 - không đổi phim/phòng).
export const updateShowtimeFormSchema = z.object({
  // Giữ movieId/cinemaId/roomId tùy chọn vì màn sửa hiển thị chỉ đọc.
  movieId: z.string(),
  cinemaId: z.string(),
  roomId: z.string(),
  // Ngày chiếu mới bắt buộc hợp lệ.
  showDate: z
    .string()
    .regex(DATE_INPUT_REGEX, 'Vui lòng chọn ngày chiếu hợp lệ.'),
  // Giờ mở cửa mới bắt buộc hợp lệ.
  showTime: z
    .string()
    .regex(TIME_SLOT_REGEX, 'Vui lòng nhập giờ chiếu theo định dạng HH:mm.'),
  // Định dạng chiếu.
  format: z.enum(['FORMAT_2D', 'FORMAT_3D', 'IMAX']),
  // Rỗng là chọn theo ngôn ngữ của phim.
  languageVersion: z.enum(['', 'SUBTITLED', 'DUBBED', 'ORIGINAL']),
  // Số phút quảng cáo đầu giờ.
  preShowMinutes: nonNegativeMinutesField,
  // Số phút dọn phòng sau khi kết thúc.
  postMovieBufferMinutes: nonNegativeMinutesField,
  // Trạng thái suất chiếu.
  status: z.enum(['SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED']),
  // Cho phép xếp suất trước ngày khởi chiếu.
  isEarlyScreening: z.boolean(),
});

// Schema kiểm tra dữ liệu tạo suất chiếu hàng loạt khớp BulkCreateShowtimeDto (P6.06).
export const bulkShowtimeFormSchema = z
  .object({
    // Mã phim bắt buộc chọn.
    movieId: z.string().min(1, 'Vui lòng chọn phim cần xếp lịch.'),
    // Mã rạp chiếu bắt buộc chọn.
    cinemaId: z.string().min(1, 'Vui lòng chọn rạp chiếu.'),
    // Phòng ưu tiên có thể bỏ trống để hệ thống tự chọn phòng trống phù hợp.
    primaryRoomId: z.string(),
    // Ngày bắt đầu khoảng lịch.
    startDate: z
      .string()
      .regex(DATE_INPUT_REGEX, 'Vui lòng chọn ngày bắt đầu hợp lệ.'),
    // Ngày kết thúc khoảng lịch.
    endDate: z
      .string()
      .regex(DATE_INPUT_REGEX, 'Vui lòng chọn ngày kết thúc hợp lệ.'),
    // Danh sách khung giờ HH:mm (1..20 khung, không trùng lặp).
    timeSlots: z
      .array(z.string().regex(TIME_SLOT_REGEX, 'Khung giờ phải đúng định dạng HH:mm.'))
      .min(1, 'Vui lòng thêm ít nhất 1 khung giờ chiếu.')
      .max(
        MAX_BULK_TIME_SLOTS,
        `Chỉ được cấu hình tối đa ${MAX_BULK_TIME_SLOTS} khung giờ mỗi ngày.`,
      )
      .refine(
        (slots) => new Set(slots).size === slots.length,
        'Danh sách khung giờ không được trùng lặp.',
      ),
    // Định dạng chiếu áp dụng cho đợt tạo.
    format: z.enum(['FORMAT_2D', 'FORMAT_3D', 'IMAX']),
    // Rỗng là chọn theo ngôn ngữ của phim.
    languageVersion: z.enum(['', 'SUBTITLED', 'DUBBED', 'ORIGINAL']),
    // Số phút đầu giờ.
    preShowMinutes: nonNegativeMinutesField,
    // Số phút dọn phòng.
    postMovieBufferMinutes: nonNegativeMinutesField,
    // Trạng thái mặc định của các suất được tạo.
    status: z.enum(['SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED']),
    // Cho phép xếp suất trước ngày khởi chiếu.
    isEarlyScreening: z.boolean(),
  })
  .superRefine((data, ctx) => {
    // Tính tổng số ngày bao gồm hai đầu mút để kiểm tra giới hạn 31 ngày của BE.
    const totalDays = countInclusiveDays(data.startDate, data.endDate);
    if (totalDays <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      });
      return;
    }
    if (totalDays > MAX_BULK_CREATE_DAYS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: `Chỉ được tạo lịch chiếu hàng loạt tối đa ${MAX_BULK_CREATE_DAYS} ngày mỗi lần.`,
      });
    }
  });

// Kiểu dữ liệu rút ra từ schema tạo hàng loạt để dùng trong React Hook Form.
export type BulkShowtimeFormValues = z.infer<typeof bulkShowtimeFormSchema>;
