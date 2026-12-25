import { zodResolver } from '@hookform/resolvers/zod';
import { skipToken, useQuery } from '@tanstack/react-query';
import { AlertCircle, Clock } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import {
  calculateShowtimePreview,
  fetchRoomsByCinemaForShowtime,
  toShowtimeFormValues,
} from '../services/adminShowtimesService';
import {
  MOVIE_FORMAT_OPTIONS,
  SHOWTIME_STATUS_OPTIONS,
  type AdminShowtimeRecord,
  type ShowtimeCinemaOption,
  type ShowtimeFormValues,
  type ShowtimeMovieOption,
} from '../types/adminShowtimes.types';
import {
  createShowtimeFormSchema,
  updateShowtimeFormSchema,
} from '../types/showtimeSchemas';
import { ShowtimeTargetFields } from './ShowtimeTargetFields';
import { LanguageVersionField } from './LanguageVersionField';
import { formatDateOnly } from '../../../shared/utils/publicSchedule';

// Props cho modal tạo mới hoặc chỉnh sửa một suất chiếu đơn lẻ (P6.05).
interface AdminShowtimeFormModalProps {
  // Trạng thái mở/đóng hộp thoại.
  isOpen: boolean;
  // Suất chiếu đang chỉnh sửa (null khi tạo mới).
  editingShowtime: AdminShowtimeRecord | null;
  // Bộ lọc hiện tại trên trang để điền sẵn rạp/phim/ngày khi tạo mới.
  defaultFilters: { cinemaId: number | null; movieId: number | null; date: string };
  // Danh mục phim.
  movies: ShowtimeMovieOption[];
  // Danh mục rạp.
  cinemas: ShowtimeCinemaOption[];
  // Cờ đang gửi yêu cầu lưu lên server.
  isSubmitting: boolean;
  // Thông báo lỗi trả về từ BE (ví dụ 409 SHOWTIME_CONFLICT, 400 MOVIE_SCREENING_EXPIRED).
  submitErrorMessage: string | null;
  // Hàm đóng hộp thoại.
  onClose: () => void;
  // Hàm gửi dữ liệu hợp lệ lên hook mutation.
  onSubmit: (values: ShowtimeFormValues) => void;
}

/**
 * Hộp thoại thêm mới hoặc chỉnh sửa một suất chiếu đơn lẻ (P6.05).
 */
export function AdminShowtimeFormModal({
  isOpen,
  editingShowtime,
  defaultFilters,
  movies,
  cinemas,
  isSubmitting,
  submitErrorMessage,
  onClose,
  onSubmit,
}: AdminShowtimeFormModalProps) {
  // Xác định chế độ chỉnh sửa hay thêm mới.
  const isEditMode = editingShowtime !== null;
  const activeSchema = isEditMode ? updateShowtimeFormSchema : createShowtimeFormSchema;

  // Khởi tạo React Hook Form với Zod resolver.
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<ShowtimeFormValues>({
    resolver: zodResolver(activeSchema),
    defaultValues: toShowtimeFormValues(editingShowtime, defaultFilters),
  });

  // Đồng bộ dữ liệu mặc định mỗi khi mở hộp thoại hoặc đổi đối tượng sửa.
  useEffect(() => {
    if (!isOpen) return;
    reset(toShowtimeFormValues(editingShowtime, defaultFilters));
  }, [isOpen, editingShowtime, defaultFilters, reset]);

  // Theo dõi các trường phục vụ tải phòng và tính trước khung giờ chiếu.
  const watchedMovieId = useWatch({ control, name: 'movieId' });
  const watchedCinemaId = useWatch({ control, name: 'cinemaId' });
  const watchedShowDate = useWatch({ control, name: 'showDate' });
  const watchedShowTime = useWatch({ control, name: 'showTime' });
  const watchedPreShow = useWatch({ control, name: 'preShowMinutes' });
  const watchedPostBuffer = useWatch({ control, name: 'postMovieBufferMinutes' });

  // Chuyển mã rạp đang chọn sang số nguyên để tải phòng khi tạo mới.
  const selectedCinemaId =
    !isEditMode && watchedCinemaId && /^\d+$/.test(watchedCinemaId)
      ? Number(watchedCinemaId)
      : null;

  // Tải danh sách phòng của rạp đã chọn.
  const roomsQuery = useQuery({
    queryKey: ['admin-showtime-rooms', selectedCinemaId],
    queryFn:
      isOpen && selectedCinemaId !== null
        ? ({ signal }) => fetchRoomsByCinemaForShowtime(selectedCinemaId, signal)
        : skipToken,
  });

  // Lọc các phòng đang hoạt động khớp điều kiện ROOM_NOT_ACTIVE của BE.
  const activeRooms = useMemo(
    () => (roomsQuery.data ?? []).filter((room) => room.status === 'ACTIVE'),
    [roomsQuery.data],
  );

  // Tìm thông tin phim đang chọn để lấy thời lượng và ngày ngừng chiếu.
  const selectedMovie = useMemo(() => {
    if (isEditMode && editingShowtime?.movie) return editingShowtime.movie;
    const parsedId = Number(watchedMovieId);
    return movies.find((item) => item.id === parsedId) ?? null;
  }, [isEditMode, editingShowtime, watchedMovieId, movies]);

  // Tính trước các mốc giờ vận hành phòng theo giờ Việt Nam.
  const timePreview = useMemo(() => {
    if (!selectedMovie) return null;
    return calculateShowtimePreview({
      showDate: watchedShowDate,
      showTime: watchedShowTime,
      durationMinutes: selectedMovie.durationMinutes,
      preShowMinutes: Number(watchedPreShow) || 0,
      postMovieBufferMinutes: Number(watchedPostBuffer) || 0,
    });
  }, [selectedMovie, watchedShowDate, watchedShowTime, watchedPreShow, watchedPostBuffer]);

  // Trạng thái tự chuyển theo giờ chiếu, quản lý chỉ có thể giữ nguyên hoặc hủy suất.
  const statusOptions = SHOWTIME_STATUS_OPTIONS.filter((option) =>
    isEditMode
      ? option.value === editingShowtime.status || option.value === 'CANCELLED'
      : option.value === 'SCHEDULED',
  );

  // Class dùng chung cho thẻ select.
  const selectClassName =
    'h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:bg-app-subtle';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <Modal.Header
        title={isEditMode ? `Chỉnh sửa suất chiếu #${editingShowtime.id}` : 'Thêm suất chiếu mới'}
        description={
          isEditMode
            ? 'Cập nhật thời gian, định dạng hoặc trạng thái suất chiếu (múi giờ Việt Nam UTC+7).'
            : 'Chọn phim, phòng chiếu đang hoạt động và khung giờ theo giờ Việt Nam (UTC+7).'
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Modal.Body className="space-y-4">
          {/* Thông báo lỗi nghiệp vụ từ BE (trùng lịch 409, quá hạn chiếu 400...) */}
          {submitErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{submitErrorMessage}</span>
            </div>
          )}

          {/* Khối chọn Phim / Rạp / Phòng chiếu (hoặc tóm tắt chỉ đọc khi sửa) */}
          <ShowtimeTargetFields
            isEditMode={isEditMode}
            editingShowtime={editingShowtime}
            movies={movies}
            cinemas={cinemas}
            selectedCinemaId={selectedCinemaId}
            activeRooms={activeRooms}
            isLoadingRooms={roomsQuery.isPending}
            selectClassName={selectClassName}
            register={register}
            setValue={setValue}
            errors={errors}
          />

          {/* Ngày chiếu & Giờ mở cửa theo múi giờ Việt Nam */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="date"
              label="Ngày chiếu (giờ VN)"
              max="9999-12-31"
              error={errors.showDate?.message}
              {...register('showDate')}
            />
            <Input
              type="time"
              label="Giờ mở cửa (HH:mm)"
              error={errors.showTime?.message}
              {...register('showTime')}
            />
          </div>

          {/* Định dạng chiếu, trạng thái và thời gian đệm */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="showtime-format-select"
                className="mb-1.5 block text-sm font-medium text-app-text"
              >
                Định dạng chiếu
              </label>
              <select
                id="showtime-format-select"
                {...register('format')}
                className={selectClassName}
              >
                {MOVIE_FORMAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <LanguageVersionField id="showtime-language-select" registration={register('languageVersion')} className={selectClassName} />

            <div>
              <label
                htmlFor="showtime-status-select"
                className="mb-1.5 block text-sm font-medium text-app-text"
              >
                Trạng thái
              </label>
              <select
                id="showtime-status-select"
                {...register('status')}
                className={selectClassName}
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              type="number"
              min={0}
              max={180}
              label="Quảng cáo đầu giờ (phút)"
              error={errors.preShowMinutes?.message}
              {...register('preShowMinutes')}
            />
            <Input
              type="number"
              min={0}
              max={180}
              label="Dọn phòng sau chiếu (phút)"
              error={errors.postMovieBufferMinutes?.message}
              {...register('postMovieBufferMinutes')}
            />
          </div>

          {/* Phải chọn rõ để không xếp nhầm ngày */}
          <label className="flex items-start gap-2 text-sm text-app-text">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" {...register('isEarlyScreening')} />
            <span>Chiếu sớm <span className="block text-xs text-app-secondary">Cho phép xếp suất trước ngày khởi chiếu. Khách sẽ thấy nhãn "Chiếu sớm".</span></span>
          </label>

          {/* Hộp xem trước tiến trình thời gian trong phòng chiếu */}
          {timePreview && (
            <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3 text-xs text-app-secondary">
              <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-app-text">
                <Clock className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
                <span>Dự kiến khung giờ phòng chiếu (giờ Việt Nam)</span>
              </div>
              <p className="font-mono font-tabular">
                Mở cửa <strong>{timePreview.publicStart}</strong> → Chiếu phim{' '}
                <strong>{timePreview.movieStart}</strong> → Kết thúc{' '}
                <strong>{timePreview.movieEnd}</strong> → Trả phòng{' '}
                <strong>{timePreview.roomRelease}</strong>
              </p>
              {selectedMovie?.screeningEndDate && (
                <p className="mt-1 text-app-muted">
                  Hạn chiếu cuối của phim: {formatDateOnly(selectedMovie.screeningEndDate)}.
                </p>
              )}
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditMode ? 'Lưu thay đổi' : 'Tạo suất chiếu'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
