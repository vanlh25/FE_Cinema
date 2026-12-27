import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import type { MovieDetail, MovieListItem, MovieListQuery, MovieListResult } from '../types/movies.types';
import { serializeMovieQuery } from './movieListParams';

/**
 * Tải đúng một trang kết quả từ API công khai.
 * @param query Bộ lọc đã chuẩn hóa.
 * @param signal Tín hiệu hủy khi người dùng đổi truy vấn.
 * @param isPublic Trang khách chỉ nhận phim đang và sắp chiếu.
 * @returns Phim và thông tin phân trang do server trả.
 */
export async function fetchMovies(query: MovieListQuery, signal: AbortSignal, isPublic = false): Promise<MovieListResult> {
  // Trang quản trị không gửi cờ này nên vẫn thấy phim đã ngừng.
  const params = serializeMovieQuery(query);
  if (isPublic) params.set('isPublic', 'true');
  // Chuyển bộ lọc URL sang request cùng định dạng, kể cả nhiều khóa genres.
  const { data } = await httpClient.get<IApiResponse<MovieListItem[]>>('/movies/get-all-movies', {
    // Không gửi các tham số ngoài hợp đồng API.
    params,
    // Hủy request cũ thay vì đợi nó trả về sau request mới.
    signal,
  });
  // Dùng xử lý lỗi chung trước khi đọc metadata bên cạnh trường data.
  const movies = unwrapApiData(data);
  // Không đánh đồng response thiếu metadata với danh sách rỗng.
  if (!data.pagination) {
    // Thông báo ngắn để người dùng có thể thử lại.
    throw new AppApiError('Không nhận được thông tin phân trang.', 502, 'MISSING_PAGINATION');
  }
  // Không làm mất metadata khi bóc lớp ApiResponse.
  return { movies, pagination: data.pagination };
}

/** Các thể loại đang có phim, dùng cho bộ lọc của khách. */
export async function fetchMovieGenres(signal: AbortSignal) {
  const response = await httpClient.get<IApiResponse<string[]>>('/movies/genres', { signal });
  return unwrapApiData(response.data);
}

/** Lấy thông tin chi tiết từ endpoint công khai, không dựa vào cache danh sách. */
export async function fetchMovieDetail(movieId: number, signal: AbortSignal) {
  // movieId đã được kiểm tra ở route; tín hiệu hủy đi thẳng đến Axios.
  const response = await httpClient.get<IApiResponse<MovieDetail>>('/movies/get-movie/' + movieId, { signal });
  // Dùng cùng cách bóc response và chuẩn hóa lỗi với danh sách.
  return unwrapApiData(response.data);
}
