import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { getTodayVietnamDate } from '../../admin-showtimes/services/adminShowtimesService';
import type { ShowtimeCinemaOption, ShowtimeMovieOption } from '../../admin-showtimes/types/adminShowtimes.types';
import {
  DISCOUNT_TYPE_OPTIONS,
  promotionFormSchema,
  type AdminPromotionRecord,
  type PromotionFormValues,
} from '../types/adminPromotions.types';
import { PromotionConditionFields } from './PromotionConditionFields';

// Props cho hộp thoại thêm/sửa khuyến mãi & voucher.
interface AdminPromotionFormModalProps {
  isOpen: boolean;
  editingPromotion: AdminPromotionRecord | null;
  movies: ShowtimeMovieOption[];
  cinemas: ShowtimeCinemaOption[];
  isSubmitting: boolean;
  submitErrorMessage: string | null;
  onClose: () => void;
  onSubmit: (values: PromotionFormValues) => void;
}

/** Chuyển bản ghi khuyến mãi hiện có thành giá trị mặc định cho form. */
function toPromotionFormValues(promotion?: AdminPromotionRecord | null): PromotionFormValues {
  const today = getTodayVietnamDate();
  if (!promotion) {
    return {
      code: '',
      description: '',
      discountType: 'PERCENTAGE',
      discountValue: '10',
      movieId: '',
      startDate: today,
      endDate: today,
      maxUsage: '',
      isActive: true,
      minOrderAmount: '',
      maxDiscountAmount: '',
      weekdays: [],
      cinemaIds: [],
    };
  }
  return {
    code: promotion.code,
    description: promotion.description ?? '',
    discountType: promotion.discountType,
    discountValue: String(promotion.discountValue),
    movieId: promotion.movieId ? String(promotion.movieId) : '',
    startDate: promotion.startDate.slice(0, 10),
    endDate: promotion.endDate.slice(0, 10),
    maxUsage: promotion.maxUsage !== null ? String(promotion.maxUsage) : '',
    isActive: promotion.isActive,
    minOrderAmount: promotion.minOrderAmount ? String(promotion.minOrderAmount) : '',
    maxDiscountAmount: promotion.maxDiscountAmount ? String(promotion.maxDiscountAmount) : '',
    weekdays: promotion.weekdays ?? [],
    cinemaIds: promotion.cinemaIds ?? [],
  };
}

/** Hộp thoại tạo mới hoặc chỉnh sửa mã khuyến mãi / voucher (P6.09). */
export function AdminPromotionFormModal({
  isOpen,
  editingPromotion,
  movies,
  cinemas,
  isSubmitting,
  submitErrorMessage,
  onClose,
  onSubmit,
}: AdminPromotionFormModalProps) {
  const isEditMode = editingPromotion !== null;

  const form = useForm<PromotionFormValues>({
    resolver: zodResolver(promotionFormSchema),
    defaultValues: toPromotionFormValues(editingPromotion),
  });
  const { register, handleSubmit, reset, control, formState: { errors } } = form;

  useEffect(() => {
    if (!isOpen) return;
    reset(toPromotionFormValues(editingPromotion));
  }, [isOpen, editingPromotion, reset]);

  const discountType = useWatch({ control, name: 'discountType' });
  const selectClassName =
    'h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <Modal.Header
        title={isEditMode ? `Chỉnh sửa mã ${editingPromotion.code}` : 'Tạo mã khuyến mãi mới'}
        description="Hiệu lực mã được tính theo ngày Việt Nam từ 00:00 ngày bắt đầu đến hết 23:59 ngày kết thúc."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Modal.Body className="space-y-4">
          {submitErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{submitErrorMessage}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Mã khuyến mãi"
              placeholder="Ví dụ: CINE2026"
              helperText="Hệ thống tự động chuẩn hóa thành chữ in hoa."
              error={errors.code?.message}
              {...register('code')}
            />

            <div>
              <label
                htmlFor="promo-movie-select"
                className="mb-1.5 block text-sm font-medium text-app-text"
              >
                Phạm vi phim áp dụng
              </label>
              <select
                id="promo-movie-select"
                {...register('movieId')}
                className={selectClassName}
              >
                <option value="">Áp dụng cho tất cả phim</option>
                {movies.map((movie) => (
                  <option key={movie.id} value={movie.id}>
                    Chỉ phim: {movie.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="promo-discount-type"
                className="mb-1.5 block text-sm font-medium text-app-text"
              >
                Loại giảm giá
              </label>
              <select
                id="promo-discount-type"
                {...register('discountType')}
                className={selectClassName}
              >
                {DISCOUNT_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              type="number"
              min={1}
              max={discountType === 'PERCENTAGE' ? 100 : undefined}
              label={discountType === 'PERCENTAGE' ? 'Mức giảm (%)' : 'Số tiền giảm (VND)'}
              placeholder={discountType === 'PERCENTAGE' ? '1 – 100' : 'Ví dụ: 30000'}
              error={errors.discountValue?.message}
              {...register('discountValue')}
            />

            <Input
              type="date"
              label="Ngày bắt đầu (giờ VN)"
              max="9999-12-31"
              error={errors.startDate?.message}
              {...register('startDate')}
            />
            <Input
              type="date"
              label="Ngày kết thúc (giờ VN)"
              max="9999-12-31"
              error={errors.endDate?.message}
              {...register('endDate')}
            />

            <Input
              type="number"
              min={1}
              label="Giới hạn lượt sử dụng (tùy chọn)"
              placeholder="Bỏ trống nếu không giới hạn"
              error={errors.maxUsage?.message}
              {...register('maxUsage')}
            />

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-app-text">
                <input
                  type="checkbox"
                  {...register('isActive')}
                  className="h-4 w-4 rounded border-app-border-strong accent-brand"
                />
                <span>Kích hoạt áp dụng ngay</span>
              </label>
            </div>
          </div>

          <PromotionConditionFields form={form} cinemas={cinemas} isPercentage={discountType === 'PERCENTAGE'} />

          <div>
            <label
              htmlFor="promo-description"
              className="mb-1.5 block text-sm font-medium text-app-text"
            >
              Mô tả chương trình (tùy chọn)
            </label>
            <textarea
              id="promo-description"
              rows={2}
              placeholder="Ví dụ: Giảm 20% vé cuối tuần cho thành viên…"
              {...register('description')}
              className="w-full rounded-lg border border-app-border-strong bg-app-surface px-3 py-2 text-sm text-app-text placeholder:text-app-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs font-medium text-surface-danger-text">
                {errors.description.message}
              </p>
            )}
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditMode ? 'Lưu thay đổi' : 'Tạo mã khuyến mãi'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
