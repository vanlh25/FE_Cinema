import type { UseFormReturn } from 'react-hook-form';
import { Link, useLocation } from 'react-router-dom';
import { Input } from '../../../shared/components/Input';
import { AGE_RATINGS, type AgeRating } from '../../../shared/utils/ageRating';
import type { ReviewValues } from '../services/reviewSchema';

// Form dùng chung của bước xác nhận và phim đang đặt.
interface GuestInfoSectionProps {
  form: UseFormReturn<ReviewValues>;
  ageRating: AgeRating;
  isDisabled: boolean;
  // Máy chủ báo email đã có tài khoản, phải đăng nhập mới đặt được
  mustLogin: boolean;
}

/** Thông tin nhận vé của khách không đăng nhập, chỉ hỏi những gì cần để gửi vé. */
export function GuestInfoSection({ form, ageRating, isDisabled, mustLogin }: GuestInfoSectionProps) {
  const { register, formState: { errors } } = form;
  // Đăng nhập xong quay lại đúng bước này, ghế vẫn được giữ
  const { pathname, search } = useLocation();
  const ageConfirm = AGE_RATINGS[ageRating].confirm;
  return (
    <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-5">
      <div>
        <h2 className="text-xl font-semibold">Thông tin nhận vé</h2>
        <p className={mustLogin ? 'mt-2 rounded-lg bg-surface-warning-bg p-3 text-sm text-surface-warning-text' : 'mt-1 text-sm text-app-secondary'}>
          {mustLogin && 'Email này đã có tài khoản. Ghế của bạn vẫn được giữ. '}
          <Link to="/login" state={{ from: pathname + search }} className="font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">
            {mustLogin ? 'Đăng nhập để tiếp tục' : 'Đăng nhập để dùng mã ưu đãi và tích điểm'}
          </Link>
        </p>
      </div>
      <Input label="Họ và tên" autoComplete="name" maxLength={120} required disabled={isDisabled} error={errors.fullName?.message} {...register('fullName')} />
      <Input label="Số điện thoại" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required disabled={isDisabled} error={errors.phone?.message} {...register('phone')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Email nhận vé" type="email" autoComplete="email" autoCapitalize="none" maxLength={255} required disabled={isDisabled} error={errors.email?.message} {...register('email')} />
        {/* Không gợi ý tự điền để khách thật sự kiểm tra lại email */}
        <Input label="Nhập lại email" type="email" autoComplete="off" autoCapitalize="none" maxLength={255} required disabled={isDisabled} error={errors.emailConfirm?.message} {...register('emailConfirm')} />
      </div>
      <div className="space-y-3 border-t border-app-border pt-4 text-sm">
        {ageConfirm && (
          <div>
            <label className="flex min-h-8 cursor-pointer items-start gap-2">
              <input type="checkbox" disabled={isDisabled} className="mt-0.5 h-4 w-4 shrink-0 accent-brand" {...register('isAgeConfirmed')} />
              <span>{ageConfirm}</span>
            </label>
            {errors.isAgeConfirmed && <p role="alert" className="text-xs font-medium text-surface-danger-text">{errors.isAgeConfirmed.message}</p>}
          </div>
        )}
        <div>
          <label className="flex min-h-8 cursor-pointer items-start gap-2">
            <input type="checkbox" disabled={isDisabled} className="mt-0.5 h-4 w-4 shrink-0 accent-brand" {...register('isTermsAccepted')} />
            <span>
              Tôi đồng ý với{' '}
              {/* Mở tab mới để không mất thông tin đang nhập */}
              <Link to="/terms" target="_blank" className="font-semibold text-brand-text-light hover:underline">Điều khoản sử dụng</Link> và{' '}
              <Link to="/privacy" target="_blank" className="font-semibold text-brand-text-light hover:underline">Chính sách bảo mật</Link>.
            </span>
          </label>
          {errors.isTermsAccepted && <p role="alert" className="text-xs font-medium text-surface-danger-text">{errors.isTermsAccepted.message}</p>}
        </div>
      </div>
    </section>
  );
}
