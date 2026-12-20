import { z } from 'zod';
import type { RoomType } from '../../admin-cinemas/types/adminCinemas.types';

// Loại ngày áp dụng giá vé khớp chính xác enum EDayType của BE_Cinema.
export type TicketDayType = 'WEEKDAY' | 'WEEKEND';

// Bản ghi cấu hình giá vé trả về từ GET /tickets/prices.
export interface AdminTicketPrice {
  // Mã định danh cấu hình giá vé.
  id: number;
  // Loại phòng chiếu áp dụng (STANDARD, VIP, IMAX, COUPLE).
  roomType: RoomType;
  // Loại ngày áp dụng (WEEKDAY hoặc WEEKEND).
  dayType: TicketDayType;
  // Đơn giá vé tính bằng VND (số nguyên không âm).
  price: number;
  // Thời điểm cập nhật gần nhất.
  updatedAt?: string;
}

// Payload gửi lên POST /tickets/prices và các phần tử trong POST /tickets/prices/bulk.
export interface TicketPricePayload {
  roomType: RoomType;
  dayType: TicketDayType;
  price: number;
}

// Thứ tự hiển thị cố định 4 loại phòng chiếu trong bảng giá.
export const ROOM_TYPES_ORDER: readonly RoomType[] = [
  'STANDARD',
  'VIP',
  'IMAX',
  'COUPLE',
];

// Thứ tự 2 loại ngày mà BE hỗ trợ trong enum EDayType.
export const DAY_TYPES_ORDER: readonly TicketDayType[] = ['WEEKDAY', 'WEEKEND'];

// Nhãn tiếng Việt và mô tả ngắn cho từng loại ngày.
export const DAY_TYPE_META: Record<
  TicketDayType,
  { label: string; shortNote: string }
> = {
  WEEKDAY: { label: 'Ngày thường', shortNote: 'Thứ 2 – Thứ 6' },
  WEEKEND: { label: 'Cuối tuần', shortNote: 'Thứ 7 & Chủ nhật' },
};

// Schema Zod kiểm tra biểu mẫu thêm/sửa 1 cấu hình giá vé (VND, số nguyên không âm).
export const ticketPriceFormSchema = z.object({
  roomType: z.enum(['STANDARD', 'VIP', 'IMAX', 'COUPLE']),
  dayType: z.enum(['WEEKDAY', 'WEEKEND']),
  price: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value), 'Giá vé phải là số nguyên không âm (VND).')
    .refine((value) => Number(value) <= 10_000_000, 'Giá vé không hợp lệ (tối đa 10.000.000 ₫).'),
});

// Kiểu dữ liệu biểu mẫu thêm/sửa giá vé.
export type TicketPriceFormValues = z.infer<typeof ticketPriceFormSchema>;
