import { z } from 'zod';

// Các khoản cộng và giảm, tính bằng đồng.
export interface PriceSettings {
  vipSeatSurcharge: number;
  coupleSeatSurcharge: number;
  format3dSurcharge: number;
  holidaySurcharge: number;
  studentDiscount: number;
  childDiscount: number;
}

// Khung giờ kéo dài tới lúc khung kế tiếp bắt đầu; số âm là giảm giá.
export interface PriceTimeSlot {
  startTime: string;
  amount: number;
}

export interface Holiday {
  id: number;
  date: string;
  name: string;
}

// Dữ liệu từ GET /pricing/rules.
export interface PriceRules {
  settings: PriceSettings;
  timeSlots: PriceTimeSlot[];
  holidays: Holiday[];
}

// Trần chặn gõ nhầm thêm số 0, trùng với máy chủ.
const MAX_CHANGE = 1_000_000;
export const MAX_TIME_SLOTS = 12;

// Ô số tiền: chuỗi chữ số từ 0 tới trần.
const money = z.string().trim()
  .regex(/^\d+$/, 'Nhập số tiền từ 0 trở lên.')
  .refine((value) => Number(value) <= MAX_CHANGE, 'Tối đa 1.000.000đ.');

export const priceRulesSchema = z.object({
  vipSeatSurcharge: money,
  coupleSeatSurcharge: money,
  format3dSurcharge: money,
  holidaySurcharge: money,
  studentDiscount: money,
  childDiscount: money,
  timeSlots: z.array(z.object({
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Chọn giờ bắt đầu.'),
    // Cho phép dấu trừ vì suất sáng thường rẻ hơn.
    amount: z.string().trim()
      .regex(/^-?\d+$/, 'Nhập số tiền, ví dụ -10000.')
      .refine((value) => Math.abs(Number(value)) <= MAX_CHANGE, 'Tối đa 1.000.000đ.'),
  })).min(1).max(MAX_TIME_SLOTS),
}).superRefine(({ timeSlots }, context) => {
  // Hai khung cùng giờ thì không biết lấy mức nào.
  timeSlots.forEach((slot, index) => {
    if (timeSlots.findIndex((item) => item.startTime === slot.startTime) !== index) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['timeSlots', index, 'startTime'], message: 'Giờ này đã có khung khác.' });
    }
  });
  // Thiếu khung 00:00 thì các suất đầu ngày không có mức giá.
  if (!timeSlots.some((slot) => slot.startTime === '00:00')) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['timeSlots', 0, 'startTime'], message: 'Cần một khung bắt đầu từ 00:00.' });
  }
});

export type PriceRulesFormValues = z.infer<typeof priceRulesSchema>;
