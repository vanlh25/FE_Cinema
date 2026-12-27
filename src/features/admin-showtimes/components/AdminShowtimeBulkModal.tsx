import { zodResolver } from '@hookform/resolvers/zod';
import { skipToken, useQuery } from '@tanstack/react-query';
import { AlertCircle, CalendarRange } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../../shared/components/Button';
import { Modal } from '../../../shared/components/Modal';
import {
  fetchRoomsByCinemaForShowtime,
  getTodayVietnamDate,
  isRoomCompatibleWithFormat,
} from '../services/adminShowtimesService';
import {
  DEFAULT_POST_BUFFER_MINUTES,
  DEFAULT_PRE_SHOW_MINUTES,
  MAX_BULK_CREATE_DAYS,
  MAX_BULK_TIME_SLOTS,
  type BulkCreateShowtimePayload,
  type BulkCreateShowtimeResult,
  type ShowtimeCinemaOption,
  type ShowtimeMovieOption,
} from '../types/adminShowtimes.types';
import {
  bulkShowtimeFormSchema,
  countInclusiveDays,
  type BulkShowtimeFormValues,
} from '../types/showtimeSchemas';
import { AdminShowtimeBulkResult } from './AdminShowtimeBulkResult';
import { BulkScheduleFields } from './BulkScheduleFields';
import { BulkTimeSlotsField } from './BulkTimeSlotsField';

// Props cho modal tạo suất chiếu hàng loạt (P6.06).
interface AdminShowtimeBulkModalProps {
  // Trạng thái mở/đóng hộp thoại.
  isOpen: boolean;
  // Bộ lọc hiện tại trên trang để điền sẵn rạp/phim/ngày bắt đầu.
  defaultFilters: { cinemaId: number | null; movieId: number | null; date: string };
  // Danh mục phim.
  movies: ShowtimeMovieOption[];
  // Danh mục rạp chiếu.
  cinemas: ShowtimeCinemaOption[];
  // Cờ đang gửi yêu cầu POST /showtimes/bulk (chống gửi lặp).
  isSubmitting: boolean;
  // Thông báo lỗi khi BE từ chối hoặc rollback giao dịch.
  submitErrorMessage: string | null;
  // Kết quả đợt tạo gần nhất (chỉ có khi BE trả thành công).
  bulkResult: BulkCreateShowtimeResult | null;
  // Hàm đóng modal.
  onClose: () => void;
  // Hàm xóa kết quả cũ khi người dùng đổi thông số đầu vào.
  onClearResult: () => void;
  // Hàm gửi payload hợp lệ lên POST /showtimes/bulk.
  onSubmit: (payload: BulkCreateShowtimePayload) => void;
}

/** Tạo giá trị mặc định cho biểu mẫu tạo lịch hàng loạt. */
function buildDefaultBulkValues(defaults: {
  cinemaId: number | null;
  movieId: number | null;
  date: string;
}): BulkShowtimeFormValues {
  const startDate = defaults.date || getTodayVietnamDate();
  return {
    movieId: defaults.movieId ? String(defaults.movieId) : '',
    cinemaId: defaults.cinemaId ? String(defaults.cinemaId) : '',
    primaryRoomId: '',
    startDate,
    endDate: startDate,
    timeSlots: ['19:30'],
    format: 'FORMAT_2D',
    languageVersion: '',
    preShowMinutes: String(DEFAULT_PRE_SHOW_MINUTES),
    postMovieBufferMinutes: String(DEFAULT_POST_BUFFER_MINUTES),
    status: 'SCHEDULED',
    isEarlyScreening: false,
  };
}

/**
 * Hộp thoại tạo suất chiếu hàng loạt theo khoảng ngày và nhiều khung giờ (P6.06).
 * Xem trước tổng suất dự kiến, kiểm tra giới hạn 31 ngày / 20 khung giờ và chặn gửi lặp.
 */
export function AdminShowtimeBulkModal({
  isOpen,
  defaultFilters,
  movies,
  cinemas,
  isSubmitting,
  submitErrorMessage,
  bulkResult,
  onClose,
  onClearResult,
  onSubmit,
}: AdminShowtimeBulkModalProps) {
  // Không tự điền sẵn phim đã ngừng chiếu khi mở modal tạo hàng loạt.
  const effectiveDefaults = useMemo(() => {
    const isStoppedDefault =
      defaultFilters.movieId !== null &&
      movies.some((item) => item.id === defaultFilters.movieId && item.status === 'STOPPED');
    return isStoppedDefault ? { ...defaultFilters, movieId: null } : defaultFilters;
  }, [defaultFilters, movies]);

  // Khởi tạo React Hook Form với Zod resolver khớp BulkCreateShowtimeDto.
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<BulkShowtimeFormValues>({
    resolver: zodResolver(bulkShowtimeFormSchema),
    defaultValues: buildDefaultBulkValues(effectiveDefaults),
  });

  // Reset form mỗi khi mở hộp thoại.
  useEffect(() => {
    if (!isOpen) return;
    reset(buildDefaultBulkValues(effectiveDefaults));
  }, [isOpen, effectiveDefaults, reset]);

  // Theo dõi các trường chính để lọc phòng tương thích và dựng xem trước đầu vào.
  const watchedMovieId = useWatch({ control, name: 'movieId' });
  const watchedCinemaId = useWatch({ control, name: 'cinemaId' });
  const watchedFormat = useWatch({ control, name: 'format' });
  const watchedStartDate = useWatch({ control, name: 'startDate' });
  const watchedEndDate = useWatch({ control, name: 'endDate' });
  const watchedTimeSlots = useWatch({ control, name: 'timeSlots' });

  // Chuyển mã rạp sang số để tải danh sách phòng ưu tiên.
  const selectedCinemaId =
    watchedCinemaId && /^\d+$/.test(watchedCinemaId) ? Number(watchedCinemaId) : null;

  // Tải danh sách phòng của rạp đang chọn.
  const roomsQuery = useQuery({
    queryKey: ['admin-showtime-rooms', selectedCinemaId],
    queryFn:
      isOpen && selectedCinemaId !== null
        ? ({ signal }) => fetchRoomsByCinemaForShowtime(selectedCinemaId, signal)
        : skipToken,
  });

  // Lọc các phòng đang hoạt động tương thích định dạng phim theo đúng luật BE.
  const compatibleRooms = useMemo(
    () =>
      (roomsQuery.data ?? []).filter((room) =>
        isRoomCompatibleWithFormat(room, watchedFormat),
      ),
    [roomsQuery.data, watchedFormat],
  );

  // Tính số ngày và tổng số suất dự kiến hiển thị ở khối xem trước.
  const totalDays = countInclusiveDays(watchedStartDate, watchedEndDate);
  const plannedTotalShowtimes =
    totalDays > 0 && totalDays <= MAX_BULK_CREATE_DAYS
      ? totalDays * watchedTimeSlots.length
      : 0;

  // Chặn gửi lặp khi mutation đang chạy và đóng gói payload đúng BulkCreateShowtimeDto.
  const handleFormSubmit = (values: BulkShowtimeFormValues) => {
    if (isSubmitting) return;
    const payload: BulkCreateShowtimePayload = {
      movieId: Number(values.movieId),
      cinemaId: Number(values.cinemaId),
      startDate: values.startDate,
      endDate: values.endDate,
      timeSlots: values.timeSlots,
      preShowMinutes: Number(values.preShowMinutes),
      postMovieBufferMinutes: Number(values.postMovieBufferMinutes),
      format: values.format,
      languageVersion: values.languageVersion || undefined,
      status: values.status,
      isEarlyScreening: values.isEarlyScreening,
    };
    if (values.primaryRoomId) {
      payload.primaryRoomId = Number(values.primaryRoomId);
    }
    onSubmit(payload);
  };

  // Class dùng chung cho thẻ select.
  const selectClassName =
    'h-10 w-full rounded-lg border border-app-border-strong bg-app-surface px-3 text-sm text-app-text transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:bg-app-subtle';

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <Modal.Header
        title="Tạo suất chiếu hàng loạt"
        description={`Xếp lịch tự động theo khoảng ngày (tối đa ${MAX_BULK_CREATE_DAYS} ngày) và nhiều khung giờ (tối đa ${MAX_BULK_TIME_SLOTS} khung/ngày) theo giờ Việt Nam.`}
      />

      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <Modal.Body className="space-y-4">
          {/* Lỗi khi BE từ chối đầu vào hoặc rollback giao dịch: không báo thành công từng mục */}
          {submitErrorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-surface-danger-text/20 bg-surface-danger-bg px-3 py-2.5 text-sm text-surface-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <div>
                <p className="font-semibold">Không thể tạo lịch chiếu hàng loạt</p>
                <p className="mt-0.5">{submitErrorMessage}</p>
              </div>
            </div>
          )}

          {/* Kết quả giao dịch chỉ hiển thị khi BE trả phản hồi thành công (không lỗi rollback) */}
          {!submitErrorMessage && bulkResult && (
            <AdminShowtimeBulkResult result={bulkResult} />
          )}

          {/* Cấu hình phim, rạp, phòng ưu tiên và khoảng ngày */}
          <BulkScheduleFields
            movies={movies}
            selectedMovieId={watchedMovieId}
            cinemas={cinemas}
            selectedCinemaId={selectedCinemaId}
            compatibleRooms={compatibleRooms}
            isLoadingRooms={roomsQuery.isPending}
            selectClassName={selectClassName}
            register={register}
            setValue={setValue}
            errors={errors}
          />

          {/* Phải chọn rõ để không xếp nhầm ngày */}
          <label className="flex items-start gap-2 text-sm text-app-text">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" {...register('isEarlyScreening')} />
            <span>Chiếu sớm <span className="block text-xs text-app-secondary">Cho phép xếp suất trước ngày khởi chiếu. Khách sẽ thấy nhãn "Chiếu sớm".</span></span>
          </label>

          {/* Bộ nhập danh sách khung giờ HH:mm */}
          <BulkTimeSlotsField
            timeSlots={watchedTimeSlots}
            schemaError={errors.timeSlots?.message}
            onChange={(nextSlots) => {
              setValue('timeSlots', nextSlots, { shouldValidate: true });
              if (bulkResult) onClearResult();
            }}
          />

          {/* Khối xem trước đầu vào trước khi gửi lên server */}
          <div className="rounded-lg border border-app-border bg-app-subtle/60 p-3 text-xs text-app-secondary">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-app-text">
              <CalendarRange className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
              <span>Xem trước đợt tạo lịch</span>
            </div>
            <p className="font-mono font-tabular">
              Số ngày: <strong>{Math.max(0, totalDays)}</strong> · Khung giờ/ngày:{' '}
              <strong>{watchedTimeSlots.length}</strong> · Tổng suất dự kiến:{' '}
              <strong className="text-app-text">{plannedTotalShowtimes}</strong>
            </p>
            <p className="mt-1 text-app-muted">
              Hệ thống tự động kiểm tra kẹt phòng và ngày ngừng chiếu của phim; các khung giờ
              xung đột sẽ được liệt kê chi tiết sau khi lưu.
            </p>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Đóng
          </Button>
          <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
            Tạo lịch hàng loạt
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
