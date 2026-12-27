import { useQuery } from '@tanstack/react-query';
import { fetchMovies } from '../services/moviesService';
import type { MovieListQuery } from '../types/movies.types';

/** Danh sách phim cho khách. Tách cache theo từng tổ hợp bộ lọc và số trang. */
export function useMovies(query: MovieListQuery) {
  // Không hiển thị dữ liệu của bộ lọc cũ trong lúc tải bộ lọc mới.
  return useQuery({
    // React Query so sánh giá trị của query thay vì địa chỉ object.
    queryKey: ['movies', query],
    // Đọc tín hiệu hủy của React Query và chuyển tiếp xuống Axios.
    queryFn: ({ signal }) => fetchMovies(query, signal, true),
  });
}
