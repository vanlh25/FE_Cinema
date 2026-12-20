import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { Input } from '../../../shared/components/Input';
import { ROOM_TYPE_LABELS, type AdminRoom } from '../../admin-cinemas/types/adminCinemas.types';
import {
  MOVIE_FORMAT_OPTIONS,
  SHOWTIME_STATUS_OPTIONS,
  type ShowtimeCinemaOption,
  type ShowtimeMovieOption,
} from '../types/adminShowtimes.types';
import type { BulkShowtimeFormValues } from '../types/showtimeSchemas';

// Props cho phần chọn Phim, Rạp, Định dạng, Phòng ưu tiên và Khoảng ngày của modal tạo hàng loạt.
interface BulkScheduleFieldsProps {
  // Danh mục phim.
  movies: ShowtimeMovieOption[];
  // Danh mục rạp.
  cinemas: ShowtimeCinemaOption[];
  // Mã rạp đang chọn.
  selectedCinemaId: number | null;
  // Danh sách phòng tương thích định dạng của rạp đang chọn.
  compatibleRooms: AdminRoom[];
  // Cờ đang tải danh sách phòng.
  isLoadingRooms: boolean;
  // Class dùng chung cho thẻ select.
  selectClassName: string;
  // Hàm đăng ký trường React Hook Form.
  register: UseFormRegister<BulkShowtimeFormValues>;
  // Hàm đặt lại phòng ưu tiên khi đổi rạp hoặc định dạng.
  setValue: UseFormSetValue<BulkShowtimeFormValues>;
  // Lỗi validation của form.
  errors: FieldErrors<BulkShowtimeFormValues>;
}

/**
 * Các trường cấu hình phim, rạp, phòng ưu tiên, định dạng, khoảng ngày và thời gian đệm
 * cho hộp thoại tạo suất chiếu hàng loạt (P6.06).
 */
export function BulkScheduleFields({
  movies,
  cinemas,
  selectedCinemaId,
  compatibleRooms,
  isLoadingRooms,
  selectClassName,
  register,
  setValue,
  errors,
}: BulkScheduleFieldsProps) {
  return (
    <>
      {/* Chọn Phim, Rạp, Định dạng, Phòng ưu tiên và Trạng thái */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="bulk-movie-select"
            className="mb-1.5 block text-sm font-medium text-app-text"
          >
            Phim chiếu
          </label>
          <select id="bulk-movie-select" {...register('movieId')} className={selectClassName}>
            <option value="">-- Chọn phim --</option>
            {movies.map((movie) => (
              <option key={movie.id} value={movie.id}>
                {movie.title} ({movie.durationMinutes} phút)
              </option>
            ))}
          </select>
          {errors.movieId && (
            <p role="alert" className="mt-1 text-xs font-medium text-surface-danger-text">
              {errors.movieId.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="bulk-cinema-select"
            className="mb-1.5 block text-sm font-medium text-app-text"
          >
            Rạp chiếu
          </label>
          <select
            id="bulk-cinema-select"
            {...register('cinemaId', {
              onChange: () => setValue('primaryRoomId', ''),
            })}
            className={selectClassName}
          >
            <option value="">-- Chọn rạp --</option>
            {cinemas.map((cinema) => (
              <option key={cinema.id} value={cinema.id}>
                {cinema.name}
              </option>
            ))}
          </select>
          {errors.cinemaId && (
            <p role="alert" className="mt-1 text-xs font-medium text-surface-danger-text">
              {errors.cinemaId.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="bulk-format-select"
            className="mb-1.5 block text-sm font-medium text-app-text"
          >
            Định dạng chiếu
          </label>
          <select
            id="bulk-format-select"
            {...register('format', {
              onChange: () => setValue('primaryRoomId', ''),
            })}
            className={selectClassName}
          >
            {MOVIE_FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="bulk-room-select"
            className="mb-1.5 block text-sm font-medium text-app-text"
          >
            Phòng ưu tiên (tùy chọn)
          </label>
          <select
            id="bulk-room-select"
            disabled={!selectedCinemaId || isLoadingRooms}
            {...register('primaryRoomId')}
            className={selectClassName}
          >
            <option value="">Tự động chọn phòng trống phù hợp</option>
            {compatibleRooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name} ({ROOM_TYPE_LABELS[room.roomType]})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="bulk-status-select"
            className="mb-1.5 block text-sm font-medium text-app-text"
          >
            Trạng thái mặc định
          </label>
          <select id="bulk-status-select" {...register('status')} className={selectClassName}>
            {SHOWTIME_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Khoảng ngày chiếu và thời gian đệm đầu/cuối */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          type="date"
          label="Từ ngày (giờ VN)"
          max="9999-12-31"
          error={errors.startDate?.message}
          {...register('startDate')}
        />
        <Input
          type="date"
          label="Đến ngày (tối đa 31 ngày)"
          max="9999-12-31"
          error={errors.endDate?.message}
          {...register('endDate')}
        />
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
    </>
  );
}
