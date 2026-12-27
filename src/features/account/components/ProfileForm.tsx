import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../../../core/auth/useAuth';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { isScheduleDate, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { profileGenders, profileKey, saveProfile, type Profile } from '../services/profileApi';

// Khớp các trường tùy chỉnh mà DTO server cho phép; null là xóa giá trị.
const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Nhập họ và tên.').max(120, 'Họ tên tối đa 120 ký tự.'),
  phone: z.string().trim().refine((value) => !value || /^[0-9+\-\s]{8,15}$/.test(value), 'Số điện thoại không đúng định dạng.'),
  gender: z.enum(['', ...profileGenders]),
  dateOfBirth: z.string().refine(
    (value) => !value || (isScheduleDate(value) && value <= todayInVietnam()),
    'Ngày sinh phải hợp lệ và không lớn hơn hôm nay.',
  ),
});

// Date trên hồ sơ là ngày sinh theo lịch, không đổi múi giờ rồi mới đưa vào input.
function profileValues(profile: Profile): z.infer<typeof profileSchema> {
  const date = profile.dateOfBirth?.slice(0, 10) ?? '';
  return {
    fullName: profile.fullName,
    phone: profile.phone ?? '',
    gender: profileGenders.find((value) => value === profile.gender) ?? '',
    dateOfBirth: isScheduleDate(date) ? date : '',
  };
}

/** Cập nhật hồ sơ riêng; email và thông tin bảo mật không gửi trong PUT. */
export function ProfileForm({ profile }: { profile: Profile }) {
  const client = useQueryClient();
  const { updateProfileIdentity } = useAuth();
  // Giữ bản nháp riêng để refetch nền không xóa thông tin đang nhập.
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: profileValues(profile),
  });
  const save = useMutation({
    mutationFn: saveProfile,
    onSuccess: (updated) => {
      // Dùng hồ sơ thật server trả, đồng bộ tên ở thanh điều hướng.
      client.setQueryData(profileKey(profile.id), updated);
      updateProfileIdentity(updated);
      reset(profileValues(updated));
    },
    onError: (error) => {
      // Lỗi nghiệp vụ có trường rõ ràng được gắn đúng ô nhập.
      if (error instanceof AppApiError && ['INVALID_DATE_OF_BIRTH', 'DATE_OF_BIRTH_LOCKED'].includes(error.code)) {
        setError('dateOfBirth', { message: error.message });
      }
    },
  });
  return (
    <form
      aria-label="Chỉnh sửa hồ sơ"
      className="space-y-5 rounded-xl border border-app-border bg-app-surface p-4 sm:p-6"
      onSubmit={handleSubmit((values) => {
        if (!save.isPending) save.mutate({
          fullName: values.fullName, phone: values.phone || null,
          gender: values.gender || null, dateOfBirth: values.dateOfBirth || null,
        });
      })}
    >
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Input label="Họ và tên" autoComplete="name" required maxLength={120} disabled={save.isPending} error={errors.fullName?.message} {...register('fullName')} />
        <Input label="Email" type="email" value={profile.email} readOnly />
        <Input label="Số điện thoại" type="tel" autoComplete="tel" maxLength={15} disabled={save.isPending} error={errors.phone?.message} {...register('phone')} />
        {/* Quà sinh nhật tính theo ngày này nên chỉ khai được một lần. */}
        <Input
          label="Ngày sinh"
          type="date"
          max={todayInVietnam()}
          disabled={save.isPending}
          readOnly={Boolean(profile.dateOfBirth)}
          helperText={profile.dateOfBirth ? 'Liên hệ rạp nếu cần sửa ngày sinh.' : 'Bạn nhận mã giảm giá trong tháng sinh. Lưu rồi sẽ không tự đổi được.'}
          error={errors.dateOfBirth?.message}
          {...register('dateOfBirth')}
        />
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
          Giới tính
          <select disabled={save.isPending} {...register('gender')} className="h-11 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm focus-visible:outline-brand">
            <option value="">Chưa cung cấp</option>
            <option value="MALE">Nam</option>
            <option value="FEMALE">Nữ</option>
            <option value="OTHER">Khác</option>
          </select>
        </label>
      </div>
      {save.isSuccess && !isDirty && <p role="status" className="text-sm text-surface-success-text">Đã lưu hồ sơ.</p>}
      {save.isError && !errors.dateOfBirth && (
        <p role="alert" className="rounded-lg bg-surface-danger-bg p-3 text-sm text-surface-danger-text">{save.error.message}</p>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-app-border pt-4">
        <Button type="submit" disabled={!isDirty} isLoading={save.isPending}>Lưu thay đổi</Button>
        <Link to="/account/change-password" className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Đổi mật khẩu</Link>
      </div>
    </form>
  );
}
