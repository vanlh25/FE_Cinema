import {
  MOVIE_SORT_LABELS,
  MOVIE_STATUS_LABELS,
  type MovieListQuery,
  type MovieSort,
  type MovieStatus,
} from '../types/movies.types';

// Các giới hạn khớp với GetMoviesQueryDto và PaginationQueryDto.
export const MAX_MOVIE_SEARCH_LENGTH = 120;
export const MAX_MOVIE_GENRES = 20;
const MAX_PAGE_SIZE = 100;
const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_SORT: MovieSort = 'id';

/** Bỏ giá trị rỗng và trùng sau khi đọc bộ lọc thể loại. */
export function normalizeGenres(values: string[]) {
  // Giữ nguyên chữ hoa, dấu và dấu câu vì server so khớp chính xác.
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

/** Kiểm tra trạng thái hợp lệ trước khi dùng giá trị từ URL hoặc select. */
export function isMovieStatus(value: string): value is MovieStatus {
  // Chỉ chấp nhận khóa thực sự thuộc bảng nhãn.
  return Object.hasOwn(MOVIE_STATUS_LABELS, value);
}

/** Kiểm tra cột sort mà giao diện hỗ trợ. */
export function isMovieSort(value: string): value is MovieSort {
  // Không chuyển nguyên chuỗi bất kỳ từ URL vào request.
  return Object.hasOwn(MOVIE_SORT_LABELS, value);
}

/** Đọc số nguyên thập phân dương, không gửi số lớn bị làm tròn sang server. */
function parsePositiveInteger(value: string | null, fallback: number) {
  // Từ chối số âm, số lẻ và ký pháp khoa học trong URL.
  if (!value || !/^\d+$/.test(value)) return fallback;
  // Chỉ ép kiểu sau khi xác minh cú pháp.
  const number = Number(value);
  // Giữ giá trị dự phòng nếu số không biểu diễn chính xác được.
  return Number.isSafeInteger(number) && number >= FIRST_PAGE ? number : fallback;
}

/** Chuẩn hóa deep link về bộ lọc hợp lệ mà endpoint hiện tại hiểu được. */
export function parseMovieQuery(params: URLSearchParams): MovieListQuery {
  // DTO tách dấu phẩy khi nhận một chuỗi, giữ từng giá trị khi nhận nhiều khóa.
  const genres = params.getAll('genres');
  // Đọc trạng thái trước khi đối chiếu enum.
  const status = params.get('status') ?? '';
  // API có hai tên thay thế cho các cột thực tế.
  const rawSort = params.get('sortBy') ?? '';
  // Chuẩn hóa alias để cùng giá trị không tạo nhiều cache khác nhau.
  const sortBy = rawSort === 'name' ? 'title' : rawSort === 'duration' ? 'durationMinutes' : rawSort;
  // Giới hạn số mục theo đúng trần của server.
  const pageSize = Math.min(parsePositiveInteger(params.get('pageSize'), DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
  // Tính trang riêng để kiểm tra cả offset sau khi nhân với kích thước trang.
  const page = parsePositiveInteger(params.get('page'), FIRST_PAGE);
  // Trả về giá trị đã chuẩn hóa để form và query cùng sử dụng.
  return {
    // Không để deep link quá dài tạo request bị lỗi validation.
    search: (params.get('search') ?? '').trim().slice(0, MAX_MOVIE_SEARCH_LENGTH).trimEnd(),
    // Hỗ trợ cả dạng một chuỗi phân cách dấu phẩy và dạng lặp khóa.
    genres: normalizeGenres(genres.length === 1 ? (genres[0] ?? '').split(',') : genres).slice(0, MAX_MOVIE_GENRES),
    // Trạng thái không tồn tại trở về Tất cả.
    status: isMovieStatus(status) ? status : '',
    // Cột không khớp whitelist trở về mặc định server.
    sortBy: isMovieSort(sortBy) ? sortBy : DEFAULT_SORT,
    // Giữ phép tính skip chính xác, kể cả với deep link bất thường.
    page: Number.isSafeInteger((page - FIRST_PAGE) * pageSize) ? page : FIRST_PAGE,
    // Dùng cùng một kích thước trên URL, request và cache.
    pageSize,
  };
}

/** Ghi bộ lọc thành URL chia sẻ được và dùng trực tiếp cho Axios. */
export function serializeMovieQuery(query: MovieListQuery, params = new URLSearchParams()) {
  // Sao chép tham số để không thay đổi URLSearchParams mà Router quản lý.
  const next = new URLSearchParams(params);
  // Xóa những tham số thuộc danh sách phim; giữ lại tham số không liên quan.
  for (const key of ['search', 'genres', 'status', 'sortBy', 'sortOrder', 'page', 'pageSize']) next.delete(key);
  // URL không chứa từ khóa rỗng.
  if (query.search) next.set('search', query.search);
  // Lặp khóa thay cho dấu ngoặc [] để DTO nhận đúng mảng.
  for (const genre of query.genres) next.append('genres', genre);
  // Khi giá trị duy nhất chứa dấu phẩy, khóa rỗng buộc DTO đọc mảng và bỏ phần tử rỗng.
  if (query.genres.length === 1 && query.genres[0]?.includes(',')) next.append('genres', '');
  // Mặc định được lược bỏ để đường dẫn ngắn gọn.
  if (query.status) next.set('status', query.status);
  // Chọn mặc định tương đương với việc không gửi sortBy.
  if (query.sortBy !== DEFAULT_SORT) next.set('sortBy', query.sortBy);
  // Chỉ tên phim xếp tăng dần, các cột còn lại dùng chiều giảm mặc định của server.
  if (query.sortBy === 'title') next.set('sortOrder', 'ASC');
  // Không cần hiện page=1 vì server và client đều mặc định trang đầu.
  if (query.page !== FIRST_PAGE) next.set('page', String(query.page));
  // Vẫn giữ kích thước khác mặc định khi mở lại deep link.
  if (query.pageSize !== DEFAULT_PAGE_SIZE) next.set('pageSize', String(query.pageSize));
  // Trả đúng kiểu Axios nhận và Router có thể ghi lên URL.
  return next;
}
