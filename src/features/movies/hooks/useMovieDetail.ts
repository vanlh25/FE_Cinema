import { useQuery } from '@tanstack/react-query';
import { fetchMovieShowtimes } from '../../showtimes/services/showtimesService';
import { fetchMovieDetail } from '../services/moviesService';

/** Tải phim và lịch cùng lúc nhưng giữ lỗi, cache và thao tác tải lại độc lập. */
export function useMovieDetail(movieId: number) {
  // Không đợi lịch chiếu nếu người xem chỉ cần đọc phim hoặc xem trailer.
  const movie = useQuery({
    queryKey: ['movie-detail', movieId],
    queryFn: ({ signal }) => fetchMovieDetail(movieId, signal),
  });
  // Ảnh hoặc trailer không ảnh hưởng đến truy vấn lịch.
  const schedule = useQuery({
    queryKey: ['movie-showtimes', movieId],
    queryFn: ({ signal }) => fetchMovieShowtimes(movieId, signal),
  });
  // Hai kết quả Query đứng cạnh nhau để UI chọn trạng thái phù hợp.
  return { movie, schedule };
}
