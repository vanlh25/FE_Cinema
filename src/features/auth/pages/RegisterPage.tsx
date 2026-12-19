import { useAuth } from '../../../core/auth/useAuth';
import { OtpAuthFlow } from '../components/OtpAuthFlow';
import type { OtpPasswordValues } from '../components/OtpVerificationForm';
import { authService } from '../services/authService';
import { EOtpPurpose } from '../types/auth.types';

/** Tạo tài khoản bằng mã email và sử dụng ngay phiên Backend trả về. */
export default function RegisterPage() {
  // Đồng bộ phiên đăng ký với các cổng điều hướng và thanh điều hướng chung.
  const { setSession } = useAuth();

  /** Hoàn tất đăng ký bằng địa chỉ đã nhận mã và các trường ở bước xác minh. */
  async function registerAccount(email: string, values: OtpPasswordValues): Promise<void> {
    // DTO đăng ký dùng password, không dùng trường newPassword của luồng đặt lại.
    const session = await authService.register({ email, ...values });
    // Không yêu cầu đăng nhập thêm lần nữa khi phiên đã được cấp.
    setSession(session);
  }

  return (
    <OtpAuthFlow
      purpose={EOtpPurpose.REGISTER}
      title="Tạo tài khoản"
      verificationTitle="Xác nhận email"
      passwordLabel="Mật khẩu"
      submitLabel="Tạo tài khoản"
      onVerify={registerAccount}
    />
  );
}
