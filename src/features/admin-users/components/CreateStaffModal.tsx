import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import type { ShowtimeCinemaOption } from '../../admin-showtimes/types/adminShowtimes.types';
import { createStaffSchema, type CreateStaffValues } from '../types/createStaffSchema';

interface CreateStaffModalProps {
  cinemas: ShowtimeCinemaOption[];
  isSubmitting: boolean;
  error: Error | null;
  onClose: () => void;
  onSubmit: (values: CreateStaffValues) => void;
}

/** Tạo tài khoản nhân viên và gán rạp; nhân viên tự đặt mật khẩu qua email. */
export function CreateStaffModal({ cinemas, isSubmitting, error, onClose, onSubmit }: CreateStaffModalProps) {
  // Kiểm tra dữ liệu ngay trên form trước khi gửi
  const { register, handleSubmit, formState: { errors } } = useForm<CreateStaffValues>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: { fullName: '', email: '', phone: '', cinemaId: '' },
  });
  return (
    <Modal isOpen onClose={onClose} size="sm" shouldCloseOnBackdrop={!isSubmitting}>
      <Modal.Header title="Thêm nhân viên" description="Nhân viên sẽ nhận email để tự đặt mật khẩu." />
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Modal.Body className="space-y-4">
          <Input label="Họ và tên" maxLength={120} autoComplete="off" error={errors.fullName?.message} {...register('fullName')} />
          <Input type="email" label="Email" maxLength={120} autoComplete="off" error={errors.email?.message} {...register('email')} />
          <Input type="tel" label="Số điện thoại (không bắt buộc)" maxLength={15} autoComplete="off" error={errors.phone?.message} {...register('phone')} />
          <div className="space-y-1.5">
            <label htmlFor="staff-cinema" className="text-sm font-medium text-app-text">Rạp phụ trách</label>
            <select id="staff-cinema" aria-invalid={Boolean(errors.cinemaId)} aria-describedby="staff-cinema-error" className="h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" {...register('cinemaId')}>
              <option value="">Chọn rạp</option>
              {cinemas.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name}</option>)}
            </select>
            {/* Lỗi nằm ngay dưới ô chọn để dễ thấy */}
            {errors.cinemaId && <p id="staff-cinema-error" role="alert" className="text-xs text-surface-danger-text">{errors.cinemaId.message}</p>}
          </div>
          {/* Ví dụ email đã có tài khoản */}
          {error && <p role="alert" className="rounded-lg bg-surface-danger-bg p-3 text-surface-danger-text">{error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" disabled={isSubmitting} onClick={onClose}>Quay lại</Button>
          <Button type="submit" isLoading={isSubmitting}>Tạo tài khoản</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
