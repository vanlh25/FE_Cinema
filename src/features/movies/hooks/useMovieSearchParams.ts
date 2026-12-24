import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { parseMovieQuery, serializeMovieQuery } from '../services/movieListParams';
import { useMovies } from './useMovies';
import type { MovieFiltersUpdate } from '../types/movies.types';

/** Điều phối URL, phân trang và request của màn hình danh sách. */
export function useMovieSearchParams() {
  // URL là trạng thái đã áp dụng, không có bản sao trong useState.
  const [params, setParams] = useSearchParams();
  // Chuẩn hóa trước khi gọi API để URL sai không làm trang báo lỗi.
  const parsed = parseMovieQuery(params);
  // Khách không xem phim đã ngừng, đường dẫn cũ có trạng thái này thì bỏ qua.
  const query = parsed.status === 'STOPPED' ? { ...parsed, status: '' as const } : parsed;
  // Query key bao gồm cả trang và toàn bộ bộ lọc.
  const result = useMovies(query);
  // Nếu tập kết quả đã giảm, quay về trang cuối; tập rỗng chỉ có trang 1 trên URL.
  const lastPage = result.isSuccess && !result.isFetching
    ? Math.max(1, result.data.pagination.totalPages)
    : query.page;
  // Điều chỉnh vị trí chỉ từ phản hồi của bộ lọc và trang hiện hành.
  const effectivePage = Math.min(lastPage, query.page);
  // Chuẩn hóa dạng hiển thị và sửa trang vượt phạm vi trong một lần replace.
  const canonicalSearch = serializeMovieQuery({ ...query, page: effectivePage }, params).toString();
  // Giá trị chuỗi ổn định tránh effect chạy lại chỉ vì object đổi tham chiếu.
  const currentSearch = params.toString();

  // Điều chỉnh URL tự động nhưng không thêm mục lịch sử gây mắc kẹt khi bấm Back.
  useEffect(() => {
    // URL hợp lệ giữ nguyên và không điều hướng lại.
    if (canonicalSearch !== currentSearch) setParams(canonicalSearch, { replace: true });
  }, [canonicalSearch, currentSearch, setParams]);

  /** Đổi bộ lọc và về trang đầu trong một thao tác duy nhất. */
  function setFilters(update: MovieFiltersUpdate) {
    // Luôn ghép với bộ lọc đang có, không ghi đè các điều kiện khác.
    const next = serializeMovieQuery({ ...query, ...update, page: 1 }, params);
    // Không thêm mục lịch sử trùng khi đang ở trang đầu với cùng bộ lọc.
    if (next.toString() !== currentSearch) setParams(next);
  }

  /** Chuyển trang mà không làm mất search, thể loại, trạng thái hoặc sort. */
  function setPage(page: number) {
    // Pagination gọi sau khi đã nhận metadata của trang hiện hành.
    setParams(serializeMovieQuery({ ...query, page }, params));
  }

  /** Đưa bộ lọc về mặc định nhưng giữ kích thước trang của người dùng. */
  function clearFilters() {
    // Dùng cùng luồng với một lần thay đổi bộ lọc thường.
    setFilters({ search: '', genres: [], status: '', sortBy: 'id' });
  }

  // Giữ trạng thái loading trong lần sửa URL, tránh báo nhầm không có phim.
  return { query, result, isCorrectingPage: effectivePage !== query.page, setFilters, setPage, clearFilters };
}
