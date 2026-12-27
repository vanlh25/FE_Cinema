import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { normalizeApiError } from '../../../core/api/httpClient';
import { getRequestedAuthRoute } from '../../../core/auth/authNavigation';
import { useAuth } from '../../../core/auth/useAuth';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { PasswordInput } from '../../../shared/components/PasswordInput';
import { loginSchema } from '../authSchemas';
import { AuthFeedback } from '../components/AuthFeedback';
import { AuthLink } from '../components/AuthLink';
import { AuthPanel } from '../components/AuthPanel';
import { GoogleSignIn } from '../components/GoogleSignIn';
import { authService } from '../services/authService';
import { EPasswordNotice, type LoginRequest } from '../types/auth.types';

/** Chuyển loại thông báo trong state thành câu xác nhận cố định của sản phẩm. */
function getPasswordNotice(state: unknown): string | undefined {
  // Không hiển thị nội dung tùy ý đến từ state.
  if (!state || typeof state !== 'object' || !('notice' in state)) {
    return undefined;
  }

  // Phân biệt đặt lại bằng email và đổi từ trang tài khoản.
  switch (state.notice) {
    case EPasswordNotice.RESET:
      return 'Đã đặt lại mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới.';
    case EPasswordNotice.CHANGED:
      return 'Đã đổi mật khẩu. Vui lòng đăng nhập lại bằng mật khẩu mới.';
    default:
      return undefined;
  }
}

/** Đăng nhập bằng email, sau đó nhường quyền điều hướng cho GuestOnlyRoute. */
export default function LoginPage() {
  // Phiên chỉ được lưu bằng cơ chế chung của ứng dụng.
  const { setSession } = useAuth();
  // Giữ đích từ route được bảo vệ và thông báo sau thao tác đổi mật khẩu.
  const { state } = useLocation();
  const from = getRequestedAuthRoute(state);
  const notice = getPasswordNotice(state);
  // Form kiểm tra dữ liệu trước khi chuyển tới Backend.
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<LoginRequest>({ resolver: zodResolver(loginSchema) });

  // Không suy đoán lỗi thuộc email hay mật khẩu nếu Backend không chỉ rõ trường.
  const submit = handleSubmit(async (values) => {
    try {
      // Backend trả thông tin phiên và gắn cookie HTTP-only vào phản hồi.
      setSession(await authService.login(values));
    } catch (error) {
      // Giữ nguyên form để người dùng có thể sửa lại thông tin.
      setError('root', { message: normalizeApiError(error).message });
    }
  });

  return (
    <AuthPanel
      title="Đăng nhập"
      footer={<>Chưa có tài khoản?{' '}<AuthLink to="/register" state={{ from }}>Đăng ký</AuthLink></>}
    >
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
        {/* Chỉ xuất hiện khi người dùng vừa đặt lại hoặc đổi mật khẩu thành công. */}
        {notice ? <AuthFeedback tone="success" message={notice} /> : null}
        <Input
          {...register('email')}
          label="Email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          className="h-12"
          disabled={isSubmitting}
          error={errors.email?.message}
          required
        />
        <PasswordInput
          {...register('password')}
          label="Mật khẩu"
          autoComplete="current-password"
          className="h-12"
          disabled={isSubmitting}
          error={errors.password?.message}
          required
        />
        {/* Đặt đường dẫn khôi phục ngay sau ô mật khẩu cho người dùng không đăng nhập được. */}
        <div className="-mt-2 flex justify-end">
          <AuthLink to="/forgot-password" state={{ from }}>Quên mật khẩu?</AuthLink>
        </div>
        {errors.root?.message ? <AuthFeedback message={errors.root.message} /> : null}
        <Button type="submit" size="lg" isFullWidth isLoading={isSubmitting}>
          {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </Button>
      </form>
      <GoogleSignIn />
    </AuthPanel>
  );
}
