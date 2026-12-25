import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { normalizeApiError } from '../../../core/api/httpClient';
import { formatCountdown } from '../../../core/utils/formatters';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { PasswordInput } from '../../../shared/components/PasswordInput';
import { createOtpPasswordSchema } from '../authSchemas';
import { AuthFeedback } from './AuthFeedback';

// Kiểu dữ liệu của bước xác minh được suy ra trực tiếp từ quy tắc kiểm tra.
export type OtpPasswordValues = z.infer<ReturnType<typeof createOtpPasswordSchema>>;

// Chỉ các lỗi xác minh mã mới được gắn vào trường OTP.
const OTP_ERROR_CODES = new Set(['OTP_INVALID', 'OTP_EXPIRED', 'OTP_MAX_ATTEMPTS']);

// Giao diện xác minh dùng chung, không phụ thuộc nghiệp vụ đăng ký hay đặt lại mật khẩu.
interface OtpVerificationFormProps {
  // Nhãn hành động chính theo màn hình đang thực hiện.
  submitLabel: string;
  // Chỉ đăng ký mới hỏi họ tên.
  hasFullName: boolean;
  // Nhãn mật khẩu phân biệt giữa tạo tài khoản và đặt lại.
  passwordLabel: string;
  // Giây còn lại trước lúc có thể gửi lại.
  remainingSeconds: number;
  // Khóa xác minh khi yêu cầu gửi mã mới đang chạy.
  isSending: boolean;
  // Phản hồi lỗi của lần gửi gần nhất.
  sendError: string;
  // Xác nhận bằng dữ liệu hợp lệ; email được page gắn từ bước trước.
  onVerify: (values: OtpPasswordValues) => Promise<void>;
  // Trả true nếu mã khác đã được gửi thành công.
  onResend: () => Promise<boolean>;
  // Hủy bước xác minh và quay lại nhập email.
  onEditEmail: () => void;
}

/** Nhận OTP và mật khẩu mới, đồng thời cho phép gửi lại mã hoặc sửa email. */
export function OtpVerificationForm({
  submitLabel, hasFullName, passwordLabel, remainingSeconds, isSending, sendError,
  onVerify, onResend, onEditEmail,
}: OtpVerificationFormProps) {
  // Dùng nguồn trạng thái lỗi và trạng thái gửi sẵn có của React Hook Form.
  const { register, handleSubmit, setError, setFocus, resetField, clearErrors, formState } =
    useForm<OtpPasswordValues>({
      resolver: zodResolver(createOtpPasswordSchema(hasFullName)),
      defaultValues: { fullName: '', otp: '', password: '', confirmPassword: '' },
    });
  // Chỉ một hành động gửi mã, xác minh hoặc đổi email được thực hiện tại một thời điểm.
  const { errors, isSubmitting } = formState;
  const isBusy = isSending || isSubmitting;
  // Báo riêng khi mã cũ được thay thế để người dùng biết cần xem thư mới.
  const [hasResent, setHasResent] = useState(false);

  useEffect(() => {
    // Đưa focus đến bước mới để bàn phím và trình đọc màn hình theo đúng luồng.
    setFocus('otp');
  }, [setFocus]);

  /** Gọi nghiệp vụ xác minh và gắn lỗi sai/hết hạn mã vào đúng trường. */
  const submit = handleSubmit(async (values) => {
    try {
      // Gửi mật khẩu và mã đã được kiểm tra cùng nhau để Backend xác minh một lần.
      await onVerify(values);
    } catch (error) {
      // Lỗi mạng hay lỗi nghiệp vụ còn lại cần phản hồi ở cấp biểu mẫu.
      const apiError = normalizeApiError(error);
      setError(OTP_ERROR_CODES.has(apiError.code) ? 'otp' : 'root', { message: apiError.message });
    }
  });

  /** Xóa mã cũ sau khi Backend xác nhận đã gửi mã thay thế. */
  async function handleResend(): Promise<void> {
    // Một lần gửi thất bại không làm mất mã người dùng đang nhập.
    const hasSentNewCode = await onResend();
    setHasResent(hasSentNewCode);
    if (hasSentNewCode) {
      resetField('otp', { defaultValue: '' });
      clearErrors('root');
    }
  }

  // Tạo nhãn gửi lại có thời gian dạng phút:giây, không đọc lại sau mỗi tick.
  const resendLabel = remainingSeconds
    ? `Gửi lại mã sau ${formatCountdown(remainingSeconds)}`
    : 'Gửi lại mã';

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
      {/* OTP dùng một ô để dán toàn bộ mã hoặc dùng tính năng tự điền của bàn phím. */}
      <Input
        {...register('otp')}
        label="Mã xác nhận"
        inputMode="numeric"
        autoComplete="one-time-code"
        className="h-12 font-mono tracking-widest"
        disabled={isBusy}
        error={errors.otp?.message}
        required
      />
      {/* Hai hành động phục hồi luôn nằm gần trường nhập mã. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <Button variant="ghost" className="-ml-4 text-brand-text-light" onClick={onEditEmail} disabled={isBusy}>
          Đổi email
        </Button>
        <Button
          variant="ghost"
          isLoading={isSending}
          disabled={isSubmitting || remainingSeconds > 0}
          onClick={() => void handleResend()}
          className="-mr-4 text-brand-text-light disabled:!text-app-muted disabled:!opacity-100"
        >
          {isSending ? 'Đang gửi mã…' : resendLabel}
        </Button>
      </div>
      {/* Phản hồi của lần gửi mã và lỗi xác minh khác được tách riêng để dễ xử lý. */}
      {sendError ? <AuthFeedback message={sendError} /> : null}
      {hasResent && !sendError ? <AuthFeedback tone="success" message="Đã gửi mã mới. Vui lòng kiểm tra email." /> : null}
      {hasFullName && (
        <Input
          {...register('fullName')}
          label="Họ và tên"
          autoComplete="name"
          className="h-12"
          disabled={isBusy}
          error={errors.fullName?.message}
          required
        />
      )}
      <PasswordInput
        {...register('password')}
        label={passwordLabel}
        autoComplete="new-password"
        helperText="Ít nhất 8 ký tự, có cả chữ và số."
        className="h-12"
        disabled={isBusy}
        error={errors.password?.message}
        required
      />
      {/* Giữ riêng trường xác nhận để hiển thị sai khác ngay cạnh ô nhập. */}
      <PasswordInput
        {...register('confirmPassword')}
        label="Xác nhận mật khẩu"
        autoComplete="new-password"
        className="h-12"
        disabled={isBusy}
        error={errors.confirmPassword?.message}
        required
      />
      {errors.root?.message ? <AuthFeedback message={errors.root.message} /> : null}
      {/* Chỉ cho gửi xác minh khi không có yêu cầu cấp mã đang chạy. */}
      <Button type="submit" size="lg" isFullWidth isLoading={isSubmitting} disabled={isSending}>
        {isSubmitting ? 'Đang xác nhận…' : submitLabel}
      </Button>
    </form>
  );
}
