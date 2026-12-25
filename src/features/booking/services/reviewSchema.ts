import { z } from 'zod';

// Số di động Việt Nam, chấp nhận khoảng trắng, dấu chấm, gạch và đầu +84.
const VIETNAM_MOBILE_REGEX = /^(?:\+?84|0)(?:3|5|7|8|9)\d{8}$/;

// Loại người mua quyết định nhóm ô nào là bắt buộc.
interface ReviewRules {
  isGuest: boolean;
  needsAgeConfirm: boolean;
}

/** Quy tắc kiểm tra bước xác nhận; ô không hiện trên màn hình thì không bắt buộc. */
export const createReviewSchema = ({ isGuest, needsAgeConfirm }: ReviewRules) => z.object({
  voucher: z.string().trim().max(50, 'Mã ưu đãi tối đa 50 ký tự.'),
  points: z.string().trim().regex(/^\d{0,10}$/, 'Nhập số điểm nguyên không âm.'),
  redeem: z.string(),
  fullName: z.string().trim().max(120, 'Họ và tên tối đa 120 ký tự.')
    .refine((value) => !isGuest || value.length > 0, 'Vui lòng nhập họ và tên.'),
  phone: z.string().trim()
    .refine((value) => !isGuest || VIETNAM_MOBILE_REGEX.test(value.replace(/[\s.-]/g, '')), 'Nhập số di động Việt Nam gồm 10 chữ số.'),
  email: z.string().trim().toLowerCase()
    .refine((value) => !isGuest || z.string().email().safeParse(value).success, 'Vui lòng nhập email hợp lệ.'),
  emailConfirm: z.string().trim().toLowerCase(),
  isAgeConfirmed: z.boolean()
    .refine((value) => !isGuest || !needsAgeConfirm || value, 'Vui lòng xác nhận độ tuổi của người xem.'),
  isTermsAccepted: z.boolean()
    .refine((value) => !isGuest || value, 'Bạn cần đồng ý với điều khoản để đặt vé.'),
}).refine((values) => !isGuest || values.email === values.emailConfirm, {
  // Gõ sai email là mất vé nên phải nhập hai lần giống nhau
  path: ['emailConfirm'],
  message: 'Hai email chưa giống nhau.',
});

// Giá trị của toàn bộ form xác nhận.
export type ReviewValues = z.infer<ReturnType<typeof createReviewSchema>>;

// Giá trị ban đầu, dùng cho cả hai loại người mua.
export const EMPTY_REVIEW: ReviewValues = {
  voucher: '', points: '', redeem: '',
  fullName: '', phone: '', email: '', emailConfirm: '',
  isAgeConfirmed: false, isTermsAccepted: false,
};
