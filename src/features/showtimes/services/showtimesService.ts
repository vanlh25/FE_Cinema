import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { PublicCinema, ShowtimeDays } from '../types/showtimes.types';

// Trần pageSize của PaginationQueryDto, không cắt danh mục ở trang đầu.
const CINEMA_PAGE_SIZE = 100;

/** Đọc lịch sắp tới của phim, theo cửa sổ mặc định của server. */
export async function fetchMovieShowtimes(movieId: number, signal: AbortSignal) {
  // Giữ nguyên ngày nhóm từ server; hủy request khi đổi phim.
  const response = await httpClient.get<IApiResponse<ShowtimeDays>>('/showtimes/by-movie/' + movieId, { signal });
  // Cả một object rỗng vẫn là kết quả hợp lệ.
  return unwrapApiData(response.data);
}

/** Đọc danh mục rạp công khai qua các trang do API xác nhận. */
export async function fetchScheduleCinemas(signal: AbortSignal) {
  // Dùng Map để không lặp lựa chọn nếu danh mục thay đổi giữa hai trang.
  const cinemas = new Map<number, PublicCinema>();
  // Đọc trang đầu để biết có cần gửi thêm request hay không.
  let totalPages = 1;
  // Lấy tất cả trang theo metadata, vẫn giữ trần số phần tử mỗi request.
  for (let page = 1; page <= totalPages; page += 1) {
    const response = await httpClient.get<IApiResponse<PublicCinema[]>>('/cinemas', {
      params: { page, pageSize: CINEMA_PAGE_SIZE },
      signal,
    });
    // Chỉ rạp hoạt động mới có mặt trong danh sách công khai.
    for (const cinema of unwrapApiData(response.data)) {
      if (cinema.status === 'ACTIVE') cinemas.set(cinema.id, cinema);
    }
    // Lấy thông tin phân trang thật, không suy ra số trang từ số rạp còn hoạt động.
    totalPages = response.data.pagination?.totalPages ?? page;
  }
  // Trả thứ tự tên dễ tra cứu, độc lập thứ tự quản trị.
  return [...cinemas.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi') || a.id - b.id);
}

/** Tra đúng một ngày lịch Việt Nam theo rạp. */
export async function fetchCinemaShowtimes(cinemaId: number, date: string, signal: AbortSignal) {
  // Cả hai mốc cùng ngày: server tự chặn ở 00:00–23:59 giờ VN, không vượt giới hạn 31 ngày.
  const response = await httpClient.get<IApiResponse<ShowtimeDays>>('/showtimes/by-cinema/' + cinemaId, {
    params: { fromDate: date, toDate: date },
    signal,
  });
  // Giữ nhóm ngày cùng các quan hệ phim/phòng mà endpoint cung cấp.
  return unwrapApiData(response.data);
}
