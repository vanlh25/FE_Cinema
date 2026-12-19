import { useLocation, useNavigate } from 'react-router-dom';
import { getRequestedAuthRoute } from '../../../core/auth/authNavigation';
import { OtpAuthFlow } from '../components/OtpAuthFlow';
import type { OtpPasswordValues } from '../components/OtpVerificationForm';
import { authService } from '../services/authService';
import { EPasswordNotice, EOtpPurpose } from '../types/auth.types';

/** Khôi phục quyền truy cập bằng cách xác minh mã gửi tới email của tài khoản. */
export default function ForgotPasswordPage() {
  // Giữ đích người dùng ban đầu muốn mở sau khi đăng nhập lại.
  const { state } = useLocation();
  const from = getRequestedAuthRoute(state);
  // Chuyển về đăng nhập sau khi Backend xác nhận thay đổi.
  const navigate = useNavigate();

  /** Gửi mã và mật khẩu mới để Backend xác thực rồi lưu. */
  async function resetPassword(email: string, values: OtpPasswordValues): Promise<void> {
    // Chuyển tên trường chung của form sang tên trường trong ResetPasswordDto.
    const { otp, password, confirmPassword } = values;
    await authService.resetPassword({ email, otp, newPassword: password, confirmPassword });
    // Thay lịch sử bước cuối để nút quay lại không mở form chứa OTP đã dùng.
    void navigate('/login', { replace: true, state: { from, notice: EPasswordNotice.RESET } });
  }

  return (
    <OtpAuthFlow
      purpose={EOtpPurpose.FORGOT_PASSWORD}
      title="Quên mật khẩu"
      verificationTitle="Đặt lại mật khẩu"
      passwordLabel="Mật khẩu mới"
      submitLabel="Lưu mật khẩu mới"
      onVerify={resetPassword}
    />
  );
}
