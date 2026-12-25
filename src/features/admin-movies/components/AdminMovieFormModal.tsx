import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppApiError } from '../../../core/types/api.types';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { MOVIE_STATUS_LABELS } from '../../movies/types/movies.types';
import { toMovieFormValues } from '../services/adminMoviesService';
import type {
  AdminMovieFormValues,
  AdminMovieRecord,
} from '../types/adminMovies.types';
import { movieFormSchema } from '../types/movieFormSchema';
import { AGE_RATINGS } from '../../../shared/utils/ageRating';
import { GenreCheckboxes } from './GenreCheckboxes';
import { PosterUploadField } from './PosterUploadField';

// Props điều khiển hộp thoại thêm hoặc sửa phim của Admin.
interface AdminMovieFormModalProps {
  isOpen: boolean;
  editingMovieId: number | null;
  detailData: AdminMovieRecord | undefined;
  isLoadingDetail: boolean;
  detailError: unknown;
  onRetryDetail: () => void;
  isSubmitting: boolean;
  submitError: unknown;
  onClose: () => void;
  onSubmit: (values: AdminMovieFormValues, posterFile: File | null) => void;
}

// Style dùng chung cho select và textarea khớp với component Input của Design System.
const FIELD_CLASS =
  'w-full rounded-lg border border-surface-border-strong bg-surface-card px-3 text-sm text-surface-text hover:border-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/**
 * Hộp thoại biểu mẫu Thêm mới / Cập nhật phim và tải lên Poster.
 */
export function AdminMovieFormModal({
  isOpen,
  editingMovieId,
  detailData,
  isLoadingDetail,
  detailError,
  onRetryDetail,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: AdminMovieFormModalProps) {
  const isEditMode = editingMovieId !== null;
  // Tệp ảnh mới được chọn để gửi qua multipart/form-data.
  const [posterFile, setPosterFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<AdminMovieFormValues>({
    resolver: zodResolver(movieFormSchema),
    defaultValues: toMovieFormValues(null),
  });

  // Đồng bộ giá trị form khi mở hộp thoại tạo mới hoặc tải xong chi tiết phim cần sửa.
  useEffect(() => {
    if (!isOpen) {
      setPosterFile(null);
      return;
    }
    if (!isEditMode) {
      setPosterFile(null);
      reset(toMovieFormValues(null));
      return;
    }
    if (detailData) {
      setPosterFile(null);
      reset(toMovieFormValues(detailData));
    }
  }, [isOpen, isEditMode, detailData, reset]);

  const watchedName = watch('name');
  const watchedPosterUrl = watch('posterUrl');

  const submitErrorMessage =
    submitError instanceof AppApiError
      ? submitError.message
      : submitError instanceof Error
        ? submitError.message
        : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" shouldCloseOnBackdrop={!isSubmitting}>
      <Modal.Header
        title={isEditMode ? 'Chỉnh sửa thông tin phim' : 'Thêm phim mới'}
        description="Điền thông tin phim và xem trước poster trước khi lưu lên hệ thống."
      />

      <Modal.Body>
        {isEditMode && isLoadingDetail ? (
          <div aria-label="Đang tải thông tin phim" className="space-y-4">
            <SkeletonBlock className="h-36 w-full rounded-xl" />
            <SkeletonBlock className="h-10 w-full" />
            <SkeletonBlock className="h-10 w-full" />
          </div>
        ) : isEditMode && detailError ? (
          <ErrorState
            title="Không thể tải thông tin phim"
            message={
              detailError instanceof AppApiError
                ? detailError.message
                : 'Vui lòng thử tải lại thông tin phim.'
            }
            onRetry={onRetryDetail}
          />
        ) : (
          <form
            id="admin-movie-form"
            noValidate
            onSubmit={handleSubmit((values) => onSubmit(values, posterFile))}
            className="space-y-4"
          >
            {submitErrorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-surface-danger-text/30 bg-surface-danger-bg px-4 py-3 text-xs font-medium text-surface-danger-text"
              >
                {submitErrorMessage}
              </div>
            )}

            <PosterUploadField
              posterUrlValue={watchedPosterUrl}
              movieTitle={watchedName}
              selectedFile={posterFile}
              onFileChange={setPosterFile}
              posterUrlError={errors.posterUrl?.message}
              posterUrlRegistration={register('posterUrl')}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Tên phim"
                required
                placeholder="Ví dụ: Địa Đạo: Mặt Trời Trong Bóng Tối…"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Thời lượng (phút)"
                type="number"
                inputMode="numeric"
                min={1}
                required
                error={errors.duration?.message}
                {...register('duration')}
              />
              <label className="flex flex-col gap-1.5 text-sm font-medium text-surface-text">
                Trạng thái chiếu
                <select className={`${FIELD_CLASS} h-[42px]`} {...register('status')}>
                  {Object.entries(MOVIE_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Ngày khởi chiếu"
                type="date"
                error={errors.releaseDate?.message}
                {...register('releaseDate')}
              />
              <Input
                label="Ngày kết thúc chiếu"
                type="date"
                error={errors.screeningEndDate?.message}
                {...register('screeningEndDate')}
              />
              <label className="flex flex-col gap-1.5 text-sm font-medium text-surface-text">
                Phân loại độ tuổi
                <select className={`${FIELD_CLASS} h-[42px]`} {...register('ageRating')}>
                  {Object.entries(AGE_RATINGS).map(([rating, { description }]) => (
                    <option key={rating} value={rating}>{rating}: {description}</option>
                  ))}
                </select>
              </label>
              <Input
                label="Ngôn ngữ"
                placeholder="Ví dụ: Tiếng Việt - Phụ đề Tiếng Anh…"
                error={errors.language?.message}
                {...register('language')}
              />
              <Input
                label="Đạo diễn"
                placeholder="Ví dụ: Bùi Thạc Chuyên…"
                error={errors.director?.message}
                {...register('director')}
              />
              <Input
                label="Trailer URL"
                type="url"
                spellCheck={false}
                placeholder="https://www.youtube.com/watch?v=…"
                error={errors.trailerUrl?.message}
                {...register('trailerUrl')}
              />
            </div>

            <GenreCheckboxes registration={register('genres')} error={errors.genres?.message} />

            <Input
              label="Diễn viên"
              placeholder="Ngăn cách bằng dấu phẩy, ví dụ: Thái Hòa, Quang Tuấn…"
              error={errors.actorsText?.message}
              {...register('actorsText')}
            />

            <label className="flex flex-col gap-1.5 text-sm font-medium text-surface-text">
              Mô tả nội dung
              <textarea
                rows={3}
                placeholder="Tóm tắt ngắn gọn nội dung phim…"
                className={`${FIELD_CLASS} py-2.5`}
                {...register('description')}
              />
            </label>
          </form>
        )}
      </Modal.Body>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
          Hủy
        </Button>
        {(!isEditMode || Boolean(detailData)) && (
          <Button
            type="submit"
            form="admin-movie-form"
            isLoading={isSubmitting}
          >
            {isEditMode ? 'Lưu thay đổi' : 'Tạo phim'}
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
