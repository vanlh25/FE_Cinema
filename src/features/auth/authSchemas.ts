import { z } from 'zod';

// Giới hạn đồng bộ với quy tắc tạo mật khẩu và mã OTP của Backend.
const MIN_PASSWORD_LENGTH = 8;
// Máy chủ chỉ băm 72 ký tự đầu nên không nhận mật khẩu dài hơn.
const MAX_PASSWORD_LENGTH = 72;
// Phải có ít nhất một chữ cái và một chữ số.
const LETTER_AND_DIGIT_PATTERN = /^(?=.*\p{L})(?=.*\d).*$/su;
// Chỉ chấp nhận đúng sáu chữ số, giữ nguyên số 0 đầu nếu có.
const OTP_PATTERN = /^[0-9]{6}$/;

// Dọn khoảng trắng của email trước khi kiểm tra định dạng và chuẩn hóa chữ thường.
const email = z.string().trim().email('Vui lòng nhập email hợp lệ.').toLowerCase();
// Mật khẩu hiện có chỉ cần không rỗng, tránh từ chối dữ liệu của tài khoản cũ.
const existingPassword = z.string().min(1, 'Vui lòng nhập mật khẩu.');
// Mật khẩu mới không được trim vì khoảng trắng có thể là một phần mật khẩu.
const newPassword = z.string().min(MIN_PASSWORD_LENGTH, 'Mật khẩu cần ít nhất 8 ký tự.')
  // Chặn mật khẩu quá dài trước khi gửi.
  .max(MAX_PASSWORD_LENGTH, 'Mật khẩu tối đa 72 ký tự.')
  // Tránh mật khẩu chỉ toàn chữ hoặc toàn số.
  .regex(LETTER_AND_DIGIT_PATTERN, 'Mật khẩu cần có cả chữ và số.');
// Yêu cầu nhập lại mật khẩu trước khi so sánh hai trường.
const confirmPassword = z.string().min(1, 'Vui lòng xác nhận mật khẩu.');

// Biểu mẫu đăng nhập kiểm tra email và sự hiện diện của mật khẩu.
export const loginSchema = z.object({ email, password: existingPassword });
// Bước yêu cầu mã chỉ cần cung cấp email.
export const otpEmailSchema = z.object({ email });

// Số ký tự tối đa của họ tên, khớp với máy chủ.
const MAX_FULL_NAME_LENGTH = 120;

// Hai luồng OTP dùng chung các trường; chỉ đăng ký mới bắt buộc họ tên.
export const createOtpPasswordSchema = (isNameRequired: boolean) => z.object({
  // Quên mật khẩu không có ô này nên giá trị luôn rỗng.
  fullName: z.string().trim().max(MAX_FULL_NAME_LENGTH, 'Họ và tên tối đa 120 ký tự.')
    .refine((value) => !isNameRequired || value.length > 0, 'Vui lòng nhập họ và tên.'),
  // Chấp nhận khoảng trắng ngoài cùng khi dán mã từ email.
  otp: z.string().trim().regex(OTP_PATTERN, 'Vui lòng nhập mã gồm 6 chữ số.'),
  // Kiểm tra độ dài của mật khẩu mới.
  password: newPassword,
  // Hiện lỗi ngay cạnh trường xác nhận nếu hai giá trị không khớp.
  confirmPassword,
}).refine(({ password, confirmPassword }) => password === confirmPassword, {
  // Gắn lỗi so sánh vào trường người dùng cần sửa.
  path: ['confirmPassword'],
  // Thông báo tự nhiên thay vì hiển thị lỗi kỹ thuật của schema.
  message: 'Mật khẩu xác nhận không khớp.',
});

// Đổi mật khẩu kiểm tra thêm mật khẩu cũ và không cho đặt lại cùng một mật khẩu.
export const changePasswordSchema = z.object({
  // Dữ liệu đối chiếu với mật khẩu tài khoản hiện hành.
  oldPassword: existingPassword,
  // Mật khẩu sẽ được lưu nếu yêu cầu hợp lệ.
  newPassword,
  // Trường người dùng nhập lại mật khẩu mới.
  confirmPassword,
}).superRefine(({ oldPassword, newPassword, confirmPassword }, context) => {
  // Báo lỗi tại ô mật khẩu mới nếu vẫn dùng mật khẩu đang có.
  if (newPassword === oldPassword) {
    context.addIssue({
      code: 'custom',
      path: ['newPassword'],
      message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
    });
  }

  // Báo lỗi tại ô xác nhận để giữ nguyên mật khẩu mới người dùng đã nhập.
  if (confirmPassword !== newPassword) {
    context.addIssue({
      code: 'custom',
      path: ['confirmPassword'],
      message: 'Mật khẩu xác nhận không khớp.',
    });
  }
});
