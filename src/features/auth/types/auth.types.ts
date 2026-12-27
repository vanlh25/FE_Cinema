// Hai mục đích gửi mã được Backend lưu và xác minh riêng biệt.
export enum EOtpPurpose {
  // Xác thực email trước khi tạo tài khoản.
  REGISTER = 'REGISTER',
  // Xác thực chủ tài khoản trước khi đặt lại mật khẩu.
  FORGOT_PASSWORD = 'FORGOT_PASSWORD',
}

// State điều hướng chỉ mang loại thông báo, không mang thông tin tài khoản.
export enum EPasswordNotice {
  // Mật khẩu được đặt lại qua email.
  RESET = 'password-reset',
  // Mật khẩu được đổi từ một phiên đang đăng nhập.
  CHANGED = 'password-changed',
}

// Dữ liệu gửi đến điểm cuối đăng nhập.
export interface LoginRequest {
  // Địa chỉ email đã được chuẩn hóa.
  email: string;
  // Mật khẩu giữ nguyên như người dùng nhập.
  password: string;
}

// Dữ liệu yêu cầu gửi mã về email.
export interface SendOtpRequest {
  // Địa chỉ nhận mã.
  email: string;
  // Mục đích gắn với mã để không dùng chéo giữa hai nghiệp vụ.
  purpose: EOtpPurpose;
}

// Dữ liệu hoàn tất đăng ký sau khi nhận OTP.
export interface RegisterRequest extends LoginRequest {
  // Tên hiển thị trên tài khoản và email vé.
  fullName: string;
  // Giữ mã ở dạng chuỗi để bảo toàn mọi chữ số.
  otp: string;
  // Xác nhận người dùng đã nhập đúng mật khẩu muốn tạo.
  confirmPassword: string;
}

// Dữ liệu xác nhận mật khẩu mới dùng cho cả đặt lại và đổi mật khẩu.
interface NewPasswordRequest {
  // Tên trường khớp với DTO của Backend.
  newPassword: string;
  // Backend đối chiếu lại với mật khẩu mới.
  confirmPassword: string;
}

// Dữ liệu đặt lại mật khẩu dành cho khách chưa đăng nhập.
export interface ResetPasswordRequest extends NewPasswordRequest {
  // Email đã yêu cầu mã đặt lại.
  email: string;
  // Mã nhận qua email.
  otp: string;
}

// Dữ liệu đổi mật khẩu dành cho người dùng đang có phiên.
export interface ChangePasswordRequest extends NewPasswordRequest {
  // Mật khẩu hiện tại dùng để xác minh lại chủ tài khoản.
  oldPassword: string;
}
