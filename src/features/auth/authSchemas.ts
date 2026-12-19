import { z } from 'zod';

// Giới hạn đồng bộ với quy tắc tạo mật khẩu và mã OTP của Backend.
const MIN_PASSWORD_LENGTH = 6;
// Chỉ chấp nhận đúng sáu chữ số, giữ nguyên số 0 đầu nếu có.
const OTP_PATTERN = /^[0-9]{6}$/;

// Dọn khoảng trắng của email trước khi kiểm tra định dạng và chuẩn hóa chữ thường.
const email = z.string().trim().email('Vui lòng nhập email hợp lệ.').toLowerCase();
// Mật khẩu hiện có chỉ cần không rỗng, tránh từ chối dữ liệu của tài khoản cũ.
const existingPassword = z.string().min(1, 'Vui lòng nhập mật khẩu.');
// Mật khẩu mới không được trim vì khoảng trắng có thể là một phần mật khẩu.
const newPassword = z.string().min(MIN_PASSWORD_LENGTH, 'Mật khẩu cần ít nhất 6 ký tự.');
// Yêu cầu nhập lại mật khẩu trước khi so sánh hai trường.
const confirmPassword = z.string().min(1, 'Vui lòng xác nhận mật khẩu.');

// Biểu mẫu đăng nhập kiểm tra email và sự hiện diện của mật khẩu.
export const loginSchema = z.object({ email, password: existingPassword });
// Bước yêu cầu mã chỉ cần cung cấp email.
export const otpEmailSchema = z.object({ email });

// Hai luồng OTP dùng chung các trường xác nhận; email được cố định từ bước gửi mã.
export const otpPasswordSchema = z.object({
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
