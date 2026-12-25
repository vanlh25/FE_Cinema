import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../app/App';
import { AppApiError } from '../../../core/types/api.types';
import { fetchMovieGenres, fetchMovies } from '../services/moviesService';
import type { MovieListItem, MovieListQuery, MovieListResult } from '../types/movies.types';

// Mô phỏng phản hồi mạng, không thay route, cache hoặc logic đồng bộ URL.
vi.mock('../services/moviesService', () => ({ fetchMovies: vi.fn(), fetchMovieGenres: vi.fn() }));

// Dùng mock có kiểu như service thật để kiểm tra truy vấn và tín hiệu hủy.
const fetchMoviesMock = vi.mocked(fetchMovies);

/** Tạo một trang dữ liệu giả khớp hợp đồng API. */
function response(query: MovieListQuery, movies: MovieListItem[], totalPages = 1): MovieListResult {
  // Phản hồi giữ nguyên page/pageSize kể cả khi page vượt phạm vi.
  return {
    // Danh sách trên đúng trang được yêu cầu.
    movies,
    // Metadata đến từ server, không suy luận từ mảng trên giao diện.
    pagination: { page: query.page, pageSize: query.pageSize, totalItems: totalPages * movies.length, totalPages },
  };
}

/** Tạo phim không có ảnh để kiểm thử fallback bằng dữ liệu API. */
function movie(name: string): MovieListItem {
  // Chỉ đưa những trường đang được sử dụng trong catalog.
  return { id: 1, name, genre: 'Tâm lý', posterUrl: null, imageUrl: null, durationMinutes: 98, ageRating: 'T13', status: 'COMING_SOON' };
}

/** Quan sát URL và điều khiển history trong MemoryRouter. */
function HistoryProbe() {
  // Đọc đường dẫn bên trong cùng router đang phục vụ App.
  const { pathname, search } = useLocation();
  // Dùng điều hướng history thật để mô phỏng Back/Forward.
  const navigate = useNavigate();
  // Các nút dưới đây chỉ tồn tại ở test.
  return (
    <>
      <output aria-label="URL hiện tại">{pathname + search}</output>
      <button onClick={() => navigate(-1)}>Trình duyệt: Quay lại</button>
      <button onClick={() => navigate(1)}>Trình duyệt: Tiến tới</button>
    </>
  );
}

/** Mở URL với cache mới như khi tải lại trang hoặc mở deep link. */
function openMovies(url = '/movies') {
  // Không tự retry để kiểm tra trực tiếp hành vi của nút Thử lại.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // Tích hợp với đúng route lazy-load và PublicLayout dùng ở môi trường thật.
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <App />
        <HistoryProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // Trả userEvent để các ca mô phỏng thao tác thực tế.
  return userEvent.setup();
}

/** Đọc tham số URL đang hiển thị trong router thử nghiệm. */
function readParams() {
  // Chỉ router quyết định đường dẫn; không đọc state của component.
  const url = screen.getByLabelText('URL hiện tại').textContent ?? '';
  // Dùng base cố định vì MemoryRouter chỉ trả đường dẫn tương đối.
  return new URL(url, 'http://localhost').searchParams;
}

describe('Danh sách phim', () => {
  beforeEach(() => {
    // Các ca kiểm thử không dùng chung lời gọi hoặc phản hồi.
    fetchMoviesMock.mockReset();
    vi.mocked(fetchMovieGenres).mockResolvedValue(['Hành động', 'Hài']);
  });

  it('khôi phục deep link và về trang đầu khi đổi lọc; Back/Forward khôi phục cả URL và form', async () => {
    // Mỗi truy vấn trả đủ ba trang để nút điều hướng có thể thao tác.
    fetchMoviesMock.mockImplementation(async (query) => response(query, [movie('Bầu trời tháng mười')], 3));
    // Mở deep link với đầy đủ tham số, bao gồm thể loại tiếng Việt.
    const user = openMovies('/movies?search=troi&genres=T%C3%A2m+l%C3%BD&status=NOW_SHOWING&sortBy=durationMinutes&page=2&pageSize=12');
    // Tên, ảnh thay thế và số trang cho thấy dữ liệu đúng đã được tải.
    expect(await screen.findByRole('heading', { name: 'Bầu trời tháng mười' })).toBeInTheDocument();
    expect(screen.getByText('Chưa có poster')).toBeInTheDocument();
    expect(screen.getByText('Trang 2/3')).toBeInTheDocument();
    // Kiểm tra cả giá trị trên form lẫn truy vấn truyền cho API.
    expect(screen.getByRole('searchbox', { name: 'Tìm kiếm' })).toHaveValue('troi');
    // Thể loại trên đường dẫn vẫn bỏ chọn được dù không nằm trong danh sách hiện có.
    expect(screen.getByRole('button', { name: 'Tâm lý' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('combobox', { name: 'Sắp xếp' })).toHaveValue('durationMinutes');
    expect(fetchMoviesMock).toHaveBeenLastCalledWith({
      search: 'troi', genres: ['Tâm lý'], status: 'NOW_SHOWING', sortBy: 'durationMinutes', page: 2, pageSize: 12,
    }, expect.any(AbortSignal), true);

    // Chuyển trạng thái nhanh mà không làm mất các điều kiện đã áp dụng.
    await user.selectOptions(screen.getByRole('combobox', { name: 'Trạng thái' }), 'COMING_SOON');
    expect(await screen.findByText('Trang 1/3')).toBeInTheDocument();
    expect(readParams().has('page')).toBe(false);
    expect(readParams().get('pageSize')).toBe('12');

    // Back khôi phục cả lựa chọn và trang vì thay đổi bộ lọc chỉ push một mục lịch sử.
    await user.click(screen.getByRole('button', { name: 'Trình duyệt: Quay lại' }));
    expect(await screen.findByText('Trang 2/3')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Trạng thái' })).toHaveValue('NOW_SHOWING');
    await user.click(screen.getByRole('button', { name: 'Trình duyệt: Tiến tới' }));
    expect(await screen.findByText('Trang 1/3')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Trạng thái' })).toHaveValue('COMING_SOON');

    // Nút tiếp theo giữ nguyên bộ lọc trên địa chỉ mới.
    await user.click(screen.getByRole('button', { name: 'Sau' }));
    expect(await screen.findByText('Trang 2/3')).toBeInTheDocument();
    expect(readParams().get('status')).toBe('COMING_SOON');

    // Enter áp dụng từ khóa mới, đưa trang đang xem về trang đầu.
    const search = screen.getByRole('searchbox', { name: 'Tìm kiếm' });
    await user.clear(search);
    await user.type(search, 'Mặt trời{Enter}');
    await waitFor(() => expect(readParams().get('search')).toBe('Mặt trời'));
    expect(await screen.findByText('Trang 1/3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Trình duyệt: Quay lại' }));
    expect(search).toHaveValue('troi');
    expect(await screen.findByText('Trang 2/3')).toBeInTheDocument();
  });

  it('chuẩn hóa query sai và chuyển về trang cuối mà server xác nhận', async () => {
    // Trang vượt phạm vi không có phim, nhưng metadata vẫn chỉ ra hai trang hợp lệ.
    fetchMoviesMock.mockImplementation(async (query) =>
      response(query, query.page === 2 ? [movie('Phim ở trang cuối')] : [], 2),
    );
    // Status, sort và pageSize bị sai, còn page=25 là một số hợp lệ nhưng vượt tổng trang.
    openMovies('/movies?status=INVALID&sortBy=unknown&page=25&pageSize=200');
    expect(await screen.findByRole('heading', { name: 'Phim ở trang cuối' })).toBeInTheDocument();
    // URL và metadata cùng chỉ về trang cuối với pageSize đã giới hạn.
    expect(readParams().get('page')).toBe('2');
    expect(readParams().get('pageSize')).toBe('100');
    expect(readParams().has('status')).toBe(false);
    expect(readParams().has('sortBy')).toBe(false);
    expect(fetchMoviesMock).toHaveBeenCalledTimes(2);
  });

  it('giải thích kết quả rỗng và cho phép bỏ lọc', async () => {
    // Chỉ từ khóa đang áp dụng không có kết quả; catalog vẫn có phim.
    fetchMoviesMock.mockImplementation(async (query) =>
      query.search ? response(query, [], 0) : response(query, [movie('Trở lại rạp')]),
    );
    const user = openMovies('/movies?search=khong-co');
    expect(await screen.findByText('Không tìm thấy phim phù hợp')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bỏ lọc và xem tất cả' }));
    expect(await screen.findByRole('heading', { name: 'Trở lại rạp' })).toBeInTheDocument();
    expect(readParams().has('search')).toBe(false);
  });

  it('giữ bộ lọc khi gọi lại sau lỗi', async () => {
    // Lỗi tạm thời ở lần đầu, trả đúng dữ liệu ở lần Retry.
    fetchMoviesMock
      .mockRejectedValueOnce(new AppApiError('Máy chủ chưa phản hồi.', 503, 'UNAVAILABLE'))
      .mockImplementationOnce(async (query) => response(query, [movie('Phim sắp chiếu')]));
    const user = openMovies('/movies?status=COMING_SOON');
    expect(await screen.findByRole('alert')).toHaveTextContent('Máy chủ chưa phản hồi.');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('heading', { name: 'Phim sắp chiếu' })).toBeInTheDocument();
    expect(readParams().get('status')).toBe('COMING_SOON');
  });

  it('hủy request cũ khi đổi lọc nhanh và không để nó ghi đè kết quả mới', async () => {
    // Phản hồi đầu tiên cố tình đến sau, kể cả khi tín hiệu đã yêu cầu hủy.
    let finishOldRequest: (() => void) | undefined;
    fetchMoviesMock.mockImplementation((query) => {
      // Chỉ treo request của trạng thái mặc định.
      if (query.status) return Promise.resolve(response(query, [movie('Kết quả mới')]));
      // Giữ lại hàm hoàn tất để chủ động điều khiển thứ tự phản hồi.
      return new Promise((resolve) => {
        finishOldRequest = () => resolve(response(query, [movie('Kết quả cũ')]));
      });
    });
    // Mở danh sách rồi đổi bộ lọc trong lúc request đầu đang chờ.
    const user = openMovies();
    expect(await screen.findByText('Đang tải phim…')).toBeInTheDocument();
    await waitFor(() => expect(fetchMoviesMock).toHaveBeenCalledTimes(1));
    const oldSignal = fetchMoviesMock.mock.calls[0]?.[1];
    await user.selectOptions(screen.getByRole('combobox', { name: 'Trạng thái' }), 'COMING_SOON');
    expect(await screen.findByRole('heading', { name: 'Kết quả mới' })).toBeInTheDocument();
    expect(oldSignal?.aborted).toBe(true);

    // Nếu request cũ vẫn trả về thì chỉ kết quả của query đang chọn được render.
    await act(async () => finishOldRequest?.());
    expect(screen.queryByRole('heading', { name: 'Kết quả cũ' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Kết quả mới' })).toBeInTheDocument();
  });

  it('chọn nhiều thể loại, xếp A–Z và chỉ phim đang chiếu có nút đặt vé', async () => {
    fetchMoviesMock.mockImplementation(async (query) => response(query, [
      movie('Phim sắp ra'),
      { ...movie('Phim đang chiếu'), id: 2, status: 'NOW_SHOWING' },
    ]));
    const user = openMovies();
    await user.click(await screen.findByRole('button', { name: 'Hành động' }));
    await user.click(screen.getByRole('button', { name: 'Hài' }));
    expect(readParams().getAll('genres')).toEqual(['Hành động', 'Hài']);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sắp xếp' }), 'Tên phim (A–Z)');
    expect(readParams().get('sortOrder')).toBe('ASC');
    // Bấm lần nữa để bỏ một thể loại, giữ thể loại còn lại.
    await user.click(screen.getByRole('button', { name: 'Hành động' }));
    expect(readParams().getAll('genres')).toEqual(['Hài']);
    expect(await screen.findByRole('link', { name: 'Đặt vé phim Phim đang chiếu' })).toHaveAttribute('href', '/movies/2#lich-chieu');
    expect(screen.queryByRole('link', { name: 'Đặt vé phim Phim sắp ra' })).not.toBeInTheDocument();
  });

  it('không cho khách lọc phim đã ngừng chiếu', async () => {
    fetchMoviesMock.mockImplementation(async (query) => response(query, [movie('Phim sắp ra')]));
    openMovies('/movies?status=STOPPED');
    expect(await screen.findByRole('heading', { name: 'Phim sắp ra' })).toBeInTheDocument();
    expect(fetchMoviesMock.mock.calls.every(([query]) => query.status === '')).toBe(true);
    expect(screen.queryByRole('option', { name: 'Đã ngừng chiếu' })).not.toBeInTheDocument();
  });
});
