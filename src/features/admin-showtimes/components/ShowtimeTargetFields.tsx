import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { ROOM_TYPE_LABELS, type AdminRoom } from '../../admin-cinemas/types/adminCinemas.types';
import type {
  AdminShowtimeRecord,
  ShowtimeCinemaOption,
  ShowtimeFormValues,
  ShowtimeMovieOption,
} from '../types/adminShowtimes.types';

// Props cho phần chọn Phim, Rạp và Phòng chiếu trong form suất đơn lẻ (P6.05).
interface ShowtimeTargetFieldsProps {
  // Chế độ chỉnh sửa (true = hiển thị chỉ đọc phim & phòng theo đúng UpdateShowtimeDto).
  isEditMode: boolean;
  // Suất chiếu đang chỉnh sửa (nếu có).
  editingShowtime: AdminShowtimeRecord | null;
  // Danh mục phim.
  movies: ShowtimeMovieOption[];
  // Danh mục rạp.
  cinemas: ShowtimeCinemaOption[];
  // Mã rạp đang chọn (null nếu chưa chọn).
  selectedCinemaId: number | null;
  // Danh sách phòng đang hoạt động của rạp đã chọn.
  activeRooms: AdminRoom[];
  // Cờ đang tải danh sách phòng theo rạp.
  isLoadingRooms: boolean;
  // Class dùng chung cho thẻ select.
  selectClassName: string;
  // Hàm đăng ký trường của React Hook Form.
  register: UseFormRegister<ShowtimeFormValues>;
  // Hàm cập nhật trường khi đổi rạp để xóa phòng cũ.
  setValue: UseFormSetValue<ShowtimeFormValues>;
  // Lỗi validation của form.
  errors: FieldErrors<ShowtimeFormValues>;
}

/**
 * Phần chọn đối tượng Phim / Rạp / Phòng chiếu của modal suất đơn lẻ.
 * Ở chế độ sửa chỉ hiển thị thông tin chỉ đọc vì UpdateShowtimeDto không cho đổi phim/phòng.
 */
export function ShowtimeTargetFields({
  isEditMode,
  editingShowtime,
  movies,
  cinemas,
  selectedCinemaId,
  activeRooms,
  isLoadingRooms,
  selectClassName,
  register,
  setValue,
  errors,
}: ShowtimeTargetFieldsProps) {
  // Ở chế độ sửa: hiển thị tóm tắt Phim và Rạp/Phòng dạng chỉ đọc.
  if (isEditMode && editingShowtime) {
    return (
      <div className="grid gap-3 rounded-lg border border-app-border bg-app-subtle/60 p-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-app-muted">Phim chiếu</p>
          <p className="font-semibold text-app-text">
            {editingShowtime.movie?.title ?? `Phim #${editingShowtime.movieId}`}
          </p>
        </div>
        <div>
          <p className="text-xs text-app-muted">Rạp &amp; Phòng chiếu</p>
          <p className="font-semibold text-app-text">
            {editingShowtime.room?.cinema?.name ?? 'Chưa rõ rạp'} —{' '}
            {editingShowtime.room?.name ?? `Phòng #${editingShowtime.roomId}`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {/* Chọn phim chiếu */}
      <div className="sm:col-span-2">
        <label
          htmlFor="showtime-movie-select"
          className="mb-1.5 block text-sm font-medium text-app-text"
        >
          Phim chiếu
        </label>
        <select
          id="showtime-movie-select"
          {...register('movieId')}
          className={selectClassName}
        >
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

      {/* Chọn rạp chiếu để tải danh sách phòng */}
      <div>
        <label
          htmlFor="showtime-cinema-select"
          className="mb-1.5 block text-sm font-medium text-app-text"
        >
          Rạp chiếu
        </label>
        <select
          id="showtime-cinema-select"
          {...register('cinemaId', {
            onChange: () => {
              setValue('roomId', '', { shouldValidate: false });
            },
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

      {/* Chọn phòng chiếu đang hoạt động */}
      <div>
        <label
          htmlFor="showtime-room-select"
          className="mb-1.5 block text-sm font-medium text-app-text"
        >
          Phòng chiếu
        </label>
        <select
          id="showtime-room-select"
          disabled={!selectedCinemaId || isLoadingRooms}
          {...register('roomId')}
          className={selectClassName}
        >
          <option value="">
            {!selectedCinemaId
              ? '-- Chọn rạp trước --'
              : isLoadingRooms
                ? 'Đang tải danh sách phòng…'
                : activeRooms.length === 0
                  ? 'Không có phòng đang hoạt động'
                  : '-- Chọn phòng chiếu --'}
          </option>
          {activeRooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name} ({ROOM_TYPE_LABELS[room.roomType]} · {room.totalSeats} ghế)
            </option>
          ))}
        </select>
        {errors.roomId && (
          <p role="alert" className="mt-1 text-xs font-medium text-surface-danger-text">
            {errors.roomId.message}
          </p>
        )}
      </div>
    </div>
  );
}
