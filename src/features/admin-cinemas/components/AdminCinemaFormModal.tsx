import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { ImageFileField } from '../../../shared/components/ImageFileField';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { CinemaPhoto } from '../../cinemas/components/CinemaPhoto';
import {
  CINEMA_STATUS_LABELS,
  type AdminCinema,
  type CinemaFormValues,
} from '../types/adminCinemas.types';
import { cinemaFormSchema } from '../types/cinemaSchemas';

// Props cho hộp thoại thêm/sửa thông tin cụm rạp.
interface AdminCinemaFormModalProps {
  isOpen: boolean;
  editingCinema: AdminCinema | null;
  isSubmitting: boolean;
  submitError: unknown;
  onClose: () => void;
  onSubmit: (values: CinemaFormValues, imageFile: File | null) => void;
}

const SELECT_CLASS =
  'h-[42px] w-full rounded-lg border border-surface-border-strong bg-surface-card px-3 text-sm text-surface-text hover:border-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** Chuyển đối tượng rạp sang giá trị mặc định của form. */
function toCinemaFormValues(cinema: AdminCinema | null): CinemaFormValues {
  if (!cinema) {
    return { name: '', address: '', city: '', phone: '', email: '', status: 'ACTIVE' };
  }
  return {
    name: cinema.name,
    address: cinema.address,
    city: cinema.city ?? '',
    phone: cinema.phone ?? '',
    email: cinema.email ?? '',
    status: cinema.status,
  };
}

/**
 * Hộp thoại thêm mới hoặc cập nhật thông tin cụm rạp chiếu phim.
 */
export function AdminCinemaFormModal({
  isOpen,
  editingCinema,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: AdminCinemaFormModalProps) {
  const isEditMode = editingCinema !== null;
  // Ảnh mới chọn, chỉ tải lên khi bấm lưu.
  const [imageFile, setImageFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CinemaFormValues>({
    resolver: zodResolver(cinemaFormSchema),
    defaultValues: toCinemaFormValues(null),
  });

  // Cập nhật dữ liệu form mỗi khi mở hộp thoại ở chế độ tạo mới hoặc sửa rạp.
  useEffect(() => {
    if (!isOpen) return;
    reset(toCinemaFormValues(editingCinema));
    // Không mang ảnh của lần mở trước sang rạp khác.
    setImageFile(null);
  }, [isOpen, editingCinema, reset]);

  const errorMessage =
    submitError instanceof AppApiError
      ? submitError.message
      : submitError instanceof Error
        ? submitError.message
        : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" shouldCloseOnBackdrop={!isSubmitting}>
      <Modal.Header
        title={isEditMode ? 'Chỉnh sửa rạp chiếu' : 'Thêm rạp chiếu mới'}
        description="Tên rạp phải duy nhất trên toàn hệ thống. Chỉ rạp đang hoạt động mới hiển thị ở lịch chiếu công khai."
      />

      <Modal.Body>
        <form
          id="admin-cinema-form"
          noValidate
          onSubmit={handleSubmit((values) => onSubmit(values, imageFile))}
          className="space-y-4"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-surface-danger-text/30 bg-surface-danger-bg px-3.5 py-2.5 text-xs font-medium text-surface-danger-text"
            >
              {errorMessage}
            </div>
          )}

          <Input
            label="Tên rạp chiếu"
            required
            placeholder="Ví dụ: CinePulse Nguyễn Trãi…"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Địa chỉ"
            required
            placeholder="Số nhà, đường, quận/huyện, thành phố…"
            error={errors.address?.message}
            {...register('address')}
          />

          <Input
            label="Tỉnh, thành phố"
            required
            placeholder="Ví dụ: TP. Hồ Chí Minh…"
            helperText="Khách lọc rạp theo tên này, hãy ghi giống các rạp cùng tỉnh thành."
            error={errors.city?.message}
            {...register('city')}
          />

          <ImageFileField
            label="Ảnh rạp"
            file={imageFile}
            onChange={setImageFile}
            renderPreview={(previewUrl) => <CinemaPhoto name={editingCinema?.name ?? ''} imageUrl={previewUrl ?? editingCinema?.imageUrl} />}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Số điện thoại"
              type="tel"
              inputMode="tel"
              placeholder="Ví dụ: 02838221234…"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Email liên hệ"
              type="email"
              spellCheck={false}
              placeholder="cinema@example.com…"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-surface-text">
            Trạng thái hoạt động
            <select className={SELECT_CLASS} {...register('status')}>
              {Object.entries(CINEMA_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </form>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
          Hủy
        </Button>
        <Button type="submit" form="admin-cinema-form" isLoading={isSubmitting}>
          {isEditMode ? 'Lưu thay đổi' : 'Tạo rạp'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
