import { zodResolver } from '@hookform/resolvers/zod';
import { skipToken, useQuery } from '@tanstack/react-query';
import { AlertCircle, Clock } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import {
  buildVietnamIsoDateTime,
  calculateShowtimePreview,
  fetchAdminShowtimes,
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
  DATE_INPUT_REGEX,
  TIME_SLOT_REGEX,
  updateShowtimeFormSchema,
} from '../types/showtimeSchemas';
import { RoomScheduleTimeline, type ProposedShowtimeRange } from './RoomScheduleTimeline';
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

  // Không tự điền sẵn phim đã ngừng chiếu khi mở modal thêm mới.
  const effectiveDefaults = useMemo(() => {
    const isStoppedDefault =
      defaultFilters.movieId !== null &&
      movies.some((item) => item.id === defaultFilters.movieId && item.status === 'STOPPED');
    return isStoppedDefault ? { ...defaultFilters, movieId: null } : defaultFilters;
  }, [defaultFilters, movies]);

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
    defaultValues: toShowtimeFormValues(editingShowtime, effectiveDefaults),
  });

  // Đồng bộ dữ liệu mặc định mỗi khi mở hộp thoại hoặc đổi đối tượng sửa.
  useEffect(() => {
    if (!isOpen) return;
    reset(toShowtimeFormValues(editingShowtime, effectiveDefaults));
  }, [isOpen, editingShowtime, effectiveDefaults, reset]);

  // Theo dõi các trường phục vụ tải phòng, timeline chiếm phòng và tính trước khung giờ chiếu.
  const watchedMovieId = useWatch({ control, name: 'movieId' });
  const watchedCinemaId = useWatch({ control, name: 'cinemaId' });
  const watchedRoomId = useWatch({ control, name: 'roomId' });
  const watchedShowDate = useWatch({ control, name: 'showDate' });
  const watchedShowTime = useWatch({ control, name: 'showTime' });
  const watchedPreShow = useWatch({ control, name: 'preShowMinutes' });
  const watchedPostBuffer = useWatch({ control, name: 'postMovieBufferMinutes' });

  // Chuyển mã rạp đang chọn sang số nguyên để tải phòng khi tạo mới.
  const selectedCinemaId =
    !isEditMode && watchedCinemaId && /^\d+$/.test(watchedCinemaId)
      ? Number(watchedCinemaId)
      : null;

  // Rạp, phòng và ngày phục vụ tải timeline lịch chiếm phòng.
  const timelineCinemaId = isEditMode
    ? (editingShowtime.room?.cinemaId ?? null)
    : selectedCinemaId;
  const timelineRoomId = isEditMode
    ? editingShowtime.roomId
    : watchedRoomId && /^\d+$/.test(watchedRoomId)
      ? Number(watchedRoomId)
      : null;
  const isTimelineDateValid = DATE_INPUT_REGEX.test(watchedShowDate);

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

  // Tải các suất chiếu trong ngày của rạp để vẽ timeline chiếm phòng.
  const roomScheduleQuery = useQuery({
    queryKey: ['admin-room-schedule', timelineCinemaId, timelineRoomId, watchedShowDate],
    queryFn:
      isOpen && timelineCinemaId !== null && timelineRoomId !== null && isTimelineDateValid
        ? async ({ signal }) => {
            const rows: AdminShowtimeRecord[] = [];
            let page = 1;
            let totalPages = 1;
            while (page <= totalPages) {
              const result = await fetchAdminShowtimes(
                {
                  cinemaId: timelineCinemaId,
                  movieId: null,
                  status: '',
                  date: watchedShowDate,
                  page,
                  pageSize: 100,
                },
                signal,
              );
              rows.push(...result.showtimes);
              totalPages = result.pagination.totalPages;
              page += 1;
            }
            return rows;
          }
        : skipToken,
  });

  // Chỉ lấy suất đang chiếm phòng (không tính suất đã hủy hoặc chính suất đang sửa).
  const occupiedRoomShowtimes = useMemo(() => {
    if (timelineRoomId === null) return [];
    return (roomScheduleQuery.data ?? [])
      .filter(
        (item) =>
          item.roomId === timelineRoomId &&
          item.status !== 'CANCELLED' &&
          item.id !== editingShowtime?.id,
      )
      .sort((a, b) => Date.parse(a.publicStartTime) - Date.parse(b.publicStartTime));
  }, [roomScheduleQuery.data, timelineRoomId, editingShowtime?.id]);

  // Tên phòng hiện tại để hiện trên tiêu đề timeline.
  const timelineRoomName = useMemo(() => {
    if (isEditMode) return editingShowtime.room?.name;
    return activeRooms.find((room) => room.id === timelineRoomId)?.name;
  }, [isEditMode, editingShowtime, activeRooms, timelineRoomId]);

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

  // Tổng thời gian chiếm phòng (phút) và khoảng timestamp dự kiến để đối chiếu trên timeline.
  const totalOccupiedMinutes = useMemo(() => {
    if (!selectedMovie) return null;
    return (
      Math.max(0, Number(watchedPreShow) || 0) +
      Math.max(0, selectedMovie.durationMinutes) +
      Math.max(0, Number(watchedPostBuffer) || 0)
    );
  }, [selectedMovie, watchedPreShow, watchedPostBuffer]);

  const proposedRange = useMemo<ProposedShowtimeRange | null>(() => {
    if (
      !timePreview ||
      totalOccupiedMinutes === null ||
      !isTimelineDateValid ||
      !TIME_SLOT_REGEX.test(watchedShowTime)
    ) {
      return null;
    }
    const startMs = Date.parse(buildVietnamIsoDateTime(watchedShowDate, watchedShowTime));
    if (Number.isNaN(startMs)) return null;
    return {
      startMs,
      endMs: startMs + totalOccupiedMinutes * 60_000,
      startLabel: timePreview.publicStart,
      endLabel: timePreview.roomRelease,
    };
  }, [timePreview, totalOccupiedMinutes, isTimelineDateValid, watchedShowDate, watchedShowTime]);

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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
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
            selectedMovieId={watchedMovieId}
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

          {/* Timeline khung giờ đang chiếm của phòng đã chọn trong ngày */}
          {timelineCinemaId !== null && timelineRoomId !== null && isTimelineDateValid && (
            <RoomScheduleTimeline
              date={watchedShowDate}
              roomName={timelineRoomName}
              showtimes={occupiedRoomShowtimes}
              isLoading={roomScheduleQuery.isPending}
              isError={roomScheduleQuery.isError}
              proposed={proposedRange}
              totalDurationMinutes={totalOccupiedMinutes}
              onSelectTime={(hhmm) => setValue('showTime', hhmm, { shouldDirty: true, shouldValidate: true })}
            />
          )}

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
