import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import type { z } from 'zod';
import { getRequestedAuthRoute } from '../../../core/auth/authNavigation';
import { EOtpPurpose } from '../types/auth.types';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { otpEmailSchema } from '../authSchemas';
import { useOtpChallenge } from '../hooks/useOtpChallenge';
import { AuthFeedback } from './AuthFeedback';
import { AuthLink } from './AuthLink';
import { AuthPanel } from './AuthPanel';
import { OtpVerificationForm, type OtpPasswordValues } from './OtpVerificationForm';

// Các trang truyền nội dung và nghiệp vụ, không sao chép cách hiển thị hai bước.
interface OtpAuthFlowProps {
  // Mục đích khi yêu cầu cấp mã.
  purpose: EOtpPurpose;
  // Tiêu đề bước nhập email.
  title: string;
  // Tiêu đề bước xác minh.
  verificationTitle: string;
  // Nhãn mật khẩu theo từng trường hợp.
  passwordLabel: string;
  // Hành động chính sau khi đã có mã.
  submitLabel: string;
  // Gọi nghiệp vụ cần thực hiện và điều hướng nếu thành công.
  onVerify: (email: string, values: OtpPasswordValues) => Promise<void>;
}

/** Thể hiện hai bước dùng chung cho đăng ký và khôi phục mật khẩu qua email. */
export function OtpAuthFlow({
  purpose, title, verificationTitle, passwordLabel, submitLabel, onVerify,
}: OtpAuthFlowProps) {
  // Đích quay lại được giữ khi người dùng chọn trở về đăng nhập.
  const { state } = useLocation();
  const from = getRequestedAuthRoute(state);
  // Quản lý vòng đời gửi mã, sửa địa chỉ và thời gian chờ.
  const { email, remainingSeconds, sendError, isSending, sendCode, editEmail } = useOtpChallenge(purpose);
  // Biểu mẫu email không bị xóa khi chuyển sang bước nhập mã.
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof otpEmailSchema>>({
    resolver: zodResolver(otpEmailSchema),
  });

  // Chỉ gửi mã khi email đã qua kiểm tra và chuẩn hóa.
  const submit = handleSubmit(async ({ email: requestedEmail }) => {
    await sendCode(requestedEmail);
  });

  // Địa chỉ nhận mã nằm ngay dưới tiêu đề để dễ phát hiện gõ nhầm.
  const description = email ? (
    <>
      {/* Quên mật khẩu không khẳng định email có tài khoản, để người lạ không dò được. */}
      {purpose === EOtpPurpose.REGISTER ? 'Nhập mã 6 chữ số gửi đến ' : 'Nếu email này đã có tài khoản, mã 6 chữ số sẽ được gửi đến '}
      {/* Làm nổi địa chỉ để dễ phát hiện gõ nhầm. */}
      <strong className="font-semibold text-app-text">{email}</strong>.
    </>
  ) : 'Nhập email để nhận mã xác nhận.';

  return (
    <AuthPanel
      title={email ? verificationTitle : title}
      description={description}
      footer={<AuthLink to="/login" state={{ from }}>Về trang đăng nhập</AuthLink>}
    >
      {email ? (
        /* Rời bước này sẽ hủy cả trường OTP và mật khẩu, tránh giữ dữ liệu khi đổi email. */
        <OtpVerificationForm
          submitLabel={submitLabel}
          hasFullName={purpose === EOtpPurpose.REGISTER}
          passwordLabel={passwordLabel}
          remainingSeconds={remainingSeconds}
          isSending={isSending}
          sendError={sendError}
          onVerify={(values) => onVerify(email, values)}
          onResend={() => sendCode(email)}
          onEditEmail={editEmail}
        />
      ) : (
        /* Bước đầu không yêu cầu cung cấp mật khẩu trước khi biết email nhận được mã. */
        <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
          <Input
            {...register('email')}
            label="Email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            className="h-12"
            disabled={isSending}
            error={errors.email?.message}
            required
          />
          {sendError ? <AuthFeedback message={sendError} /> : null}
          <Button type="submit" size="lg" isFullWidth isLoading={isSending}>
            {isSending ? 'Đang gửi mã…' : 'Gửi mã xác nhận'}
          </Button>
          {/* Khách đọc được quy định trước khi tạo tài khoản. */}
          {purpose === EOtpPurpose.REGISTER && (
            <p className="text-xs leading-relaxed text-app-secondary">
              Khi tạo tài khoản, bạn đồng ý với{' '}
              <Link to="/terms" target="_blank" className="font-semibold text-brand-text-light hover:underline">Điều khoản sử dụng</Link> và{' '}
              <Link to="/privacy" target="_blank" className="font-semibold text-brand-text-light hover:underline">Chính sách bảo mật</Link>.
            </p>
          )}
        </form>
      )}
    </AuthPanel>
  );
}
