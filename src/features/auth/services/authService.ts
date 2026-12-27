import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { IAuthSessionPayload } from '../../../core/types/auth.types';
import type {
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  SendOtpRequest,
} from '../types/auth.types';

/**
 * Gửi yêu cầu xác thực qua client chung để giữ cookie và cách xử lý lỗi nhất quán.
 *
 * @param path Đường dẫn API tương đối.
 * @param payload Dữ liệu đúng với DTO của thao tác.
 * @returns Phần dữ liệu nghiệp vụ của phản hồi.
 */
async function postAuth<T>(path: string, payload: object): Promise<T> {
  // Client chung tự gửi cookie và gắn Access Token nếu phiên hiện tại có token.
  const response = await httpClient.post<IApiResponse<T>>(path, payload);
  // Giải nén phản hồi, kể cả khi API thành công và trả data bằng null.
  return unwrapApiData(response.data);
}

// Mỗi thao tác khai báo kiểu payload và kết quả ngay tại biên gọi API.
export const authService = {
  // Đăng nhập cấp phiên khách hàng hoặc phiên vận hành theo dữ liệu trả về.
  login: (payload: LoginRequest) =>
    postAuth<IAuthSessionPayload>('/auth/login', payload),
  // Gửi mã do nút Google trả về, máy chủ tự kiểm chữ ký.
  loginWithGoogle: (payload: { credential: string }) =>
    postAuth<IAuthSessionPayload>('/auth/google', payload),
  // Gửi mã nhưng chưa tạo hoặc cập nhật tài khoản.
  sendOtp: (payload: SendOtpRequest) =>
    postAuth<null>('/auth/send-otp', payload),
  // Đăng ký thành công cũng cấp phiên mới như khi đăng nhập.
  register: (payload: RegisterRequest) =>
    postAuth<IAuthSessionPayload>('/auth/register', payload),
  // Đặt lại mật khẩu bằng mã đã gửi cho email.
  resetPassword: (payload: ResetPasswordRequest) =>
    postAuth<null>('/auth/forgot-password', payload),
  // Đổi mật khẩu với phiên hiện tại; Backend thu hồi phiên khi thành công.
  changePassword: (payload: ChangePasswordRequest) =>
    postAuth<null>('/auth/change-password', payload),
};
