import { zodResolver } from '@hookform/resolvers/zod';
import { startTransition } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { normalizeApiError } from '../../../core/api/httpClient';
import { useAuth } from '../../../core/auth/useAuth';
import { Button } from '../../../shared/components/Button';
import { PasswordInput } from '../../../shared/components/PasswordInput';
import { changePasswordSchema } from '../authSchemas';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthLink } from '../components/AuthLink';
import { AuthPanel } from '../components/AuthPanel';
import { authService } from '../services/authService';
import { EPasswordNotice, type ChangePasswordRequest } from '../types/auth.types';

/** Cho người dùng đang đăng nhập đổi mật khẩu sau khi xác minh mật khẩu hiện tại. */
export default function ChangePasswordPage() {
  // Backend xóa cookie, còn Frontend phải dọn Access Token và dữ liệu phiên trong RAM.
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  // Dùng trạng thái của React Hook Form để tránh thêm biến đếm yêu cầu.
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<ChangePasswordRequest>({ resolver: zodResolver(changePasswordSchema) });

  const submit = handleSubmit(async (values) => {
    try {
      // Client chung đính kèm token khi gọi điểm cuối được bảo vệ.
      await authService.changePassword(values);
      // Cập nhật phiên và điều hướng trong cùng transition để guard không ghi đè thông báo.
      startTransition(() => {
        clearSession();
        void navigate('/login', { replace: true, state: { notice: EPasswordNotice.CHANGED } });
      });
    } catch (error) {
      // Sai mật khẩu hiện tại là lỗi có thể sửa trực tiếp tại trường tương ứng.
      const apiError = normalizeApiError(error);
      setError(apiError.code === 'PASSWORD_INVALID' ? 'oldPassword' : 'root', {
        message: apiError.message,
      });
    }
  });

  return (
    <AuthPanel
      title="Đổi mật khẩu"
      description="Sau khi lưu, bạn sẽ cần đăng nhập lại."
      footer={<AuthLink to="/account/profile">Quay về hồ sơ</AuthLink>}
    >
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
        {/* Mật khẩu hiện tại cho phép dùng dữ liệu đã lưu trong trình quản lý mật khẩu. */}
        <PasswordInput
          {...register('oldPassword')}
          label="Mật khẩu hiện tại"
          autoComplete="current-password"
          className="h-12"
          disabled={isSubmitting}
          error={errors.oldPassword?.message}
          required
        />
        {/* Hai trường mới sử dụng autocomplete khác trường hiện tại. */}
        <PasswordInput
          {...register('newPassword')}
          label="Mật khẩu mới"
          autoComplete="new-password"
          helperText="Ít nhất 8 ký tự, có cả chữ và số."
          className="h-12"
          disabled={isSubmitting}
          error={errors.newPassword?.message}
          required
        />
        <PasswordInput
          {...register('confirmPassword')}
          label="Xác nhận mật khẩu"
          autoComplete="new-password"
          className="h-12"
          disabled={isSubmitting}
          error={errors.confirmPassword?.message}
          required
        />
        {errors.root?.message ? <AuthFeedback message={errors.root.message} /> : null}
        <Button type="submit" size="lg" isFullWidth isLoading={isSubmitting}>
          {isSubmitting ? 'Đang lưu…' : 'Lưu mật khẩu mới'}
        </Button>
      </form>
    </AuthPanel>
  );
}
