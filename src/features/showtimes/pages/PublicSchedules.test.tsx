import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../app/App';
import { httpClient } from '../../../core/api/httpClient';
import { AppApiError } from '../../../core/types/api.types';
import { labelScheduleDate, todayInVietnam, upcomingDates } from '../../../shared/utils/publicSchedule';

// Phim sắp chiếu có trailer và metadata thiếu theo dữ liệu API thực.
const film = {
  id: 7, title: 'Qua đêm ở Sài Gòn', genre: 'Tâm lý', durationMinutes: 108,
  status: 'COMING_SOON', posterUrl: null, trailerUrl: 'https://youtu.be/AbCdEf12345',
  description: 'Một chuyến đi qua thành phố.', director: 'An', cast: null,
  releaseDate: '2026-12-20', language: 'Tiếng Việt', ageRating: 'T16',
};
// Hai rạp hoạt động và một rạp không còn mở cửa.
const cinema = { id: 5, name: 'Rạp Trung tâm', address: '1 Đường Phim', city: 'Hà Nội', status: 'ACTIVE' };
const otherCinema = { ...cinema, id: 9, name: 'Rạp Ven Sông' };
const inactiveCinema = { ...cinema, id: 8, name: 'Rạp đã đóng', status: 'INACTIVE' };
// 17:30 UTC là 00:30 ngày tiếp theo tại Việt Nam.
const showtime = { id: 43, publicStartTime: '2099-12-19T17:30:00.000Z', movieEndTime: '2099-12-19T19:20:00.000Z', price: 120_000, seatsLeft: 6, languageVersion: 'DUBBED', format: 'IMAX', room: { id: 1, name: 'Phòng 1', cinema } };

/** Phản hồi dạng Axios với lớp ApiResponse trên server. */
function success(payload: unknown, pagination?: { totalPages: number }) {
  // Giữ metadata bên cạnh data để test service có đọc đúng tầng.
  return { data: { success: true, data: payload, pagination } };
}

/** Quan sát history bên ngoài component đang kiểm tra. */
function HistoryProbe() {
  // MemoryRouter mô phỏng đúng hành vi undo lựa chọn.
  const navigate = useNavigate();
  const location = useLocation();
  return <><output aria-label="URL lịch">{location.pathname + location.search}</output><button onClick={() => navigate(-1)}>Lùi lịch sử</button></>;
}

/** Mở route thật với cache sạch và không retry ngoài bài test. */
function openRoute(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><App /><HistoryProbe /></MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

/** Ô ngày đang được chọn trên thanh ngày. */
function pickedDate() {
  return within(screen.getByRole('group', { name: 'Chọn ngày chiếu' })).getByRole('button', { pressed: true });
}

// Suy ra kiểu của overload spyOn dành cho phương thức, không ép kiểu Axios.
const spyOnGet = () => vi.spyOn(httpClient, 'get');

describe('Chi tiết phim và lịch chiếu công khai', () => {
  // Các ca dùng contract JSON, không phụ thuộc DB local đã có phim/rạp hay chưa.
  let get: ReturnType<typeof spyOnGet>;

  beforeEach(() => {
    get = spyOnGet();
  });

  afterEach(() => vi.restoreAllMocks());

  it('hiện phim sắp chiếu, trailer theo thao tác và lịch ngày/giờ Việt Nam', async () => {
    get.mockImplementation(async (path) =>
      path === '/movies/get-movie/7' ? success(film) : success({ '2099-12-20': [showtime] }),
    );
    const user = openRoute('/movies/7');
    expect(await screen.findByRole('heading', { name: film.title })).toBeInTheDocument();
    expect(screen.getByText('Sắp chiếu')).toBeInTheDocument();
    expect(screen.getByText('Chưa có poster')).toBeInTheDocument();
    expect(await screen.findByText('00:30')).toBeInTheDocument();
    expect(screen.getByText('00:30').closest('li')).toHaveAttribute('data-showtime-id', '43');
    // Khách thấy đủ giờ kết thúc, giá, ghế còn và phụ đề hay lồng tiếng.
    expect(screen.getByText('IMAX · Lồng tiếng Việt')).toBeInTheDocument();
    expect(screen.getByText('đến 02:20')).toBeInTheDocument();
    expect(screen.getByText(/120\.000/)).toBeInTheDocument();
    expect(screen.getByText('Còn 6 ghế')).toBeInTheDocument();
    expect(screen.getByText(/từ đủ 16 tuổi trở lên/)).toBeInTheDocument();
    expect(screen.getByText(cinema.name)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /chọn ghế lúc 00:30/i })).toHaveAttribute('href', '/booking/seats?showtimeId=43');
    expect(screen.queryByTitle('Trailer phim ' + film.title)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem trailer' }));
    expect(screen.getByTitle('Trailer phim ' + film.title)).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/AbCdEf12345');
  });

  it('không tạo nút trailer và không báo lỗi khi phim chưa có lịch', async () => {
    get.mockImplementation(async (path) =>
      path === '/movies/get-movie/7' ? success({ ...film, trailerUrl: null }) : success({}),
    );
    openRoute('/movies/7');
    expect(await screen.findByText('Chưa có suất chiếu')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Xem trailer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /trailer/i })).not.toBeInTheDocument();
  });

  it('chặn ID không hợp lệ mà không gọi API', async () => {
    openRoute('/movies/2147483648');
    expect(await screen.findByText('Không tìm thấy phim')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });

  it('hiện không tìm thấy khi ID hợp lệ nhưng API trả 404', async () => {
    get.mockImplementation(async (path) => {
      if (path === '/movies/get-movie/7') throw new AppApiError('Không tìm thấy phim', 404, 'MOVIE_NOT_FOUND');
      return success({});
    });
    openRoute('/movies/7');
    expect(await screen.findByText('Không tìm thấy phim')).toBeInTheDocument();
  });

  it('mở deep link rạp/ngày, đổi rạp giữ ngày, đổi ngày gửi đúng hai mốc, hỗ trợ Back', async () => {
    get.mockImplementation(async (path) => {
      if (path === '/cinemas') return success([cinema, otherCinema, inactiveCinema], { totalPages: 1 });
      if (path === '/showtimes/by-cinema/5') {
        return success({
          '2099-12-20': [{ ...showtime, movie: { ...film, posterUrl: 'https://example.test/poster.jpg' } }],
        });
      }
      return success({});
    });
    const user = openRoute('/showtimes?cinemaId=5&date=2026-12-20');
    const movieLink = await screen.findByRole('link', { name: film.title });
    expect(movieLink).toHaveAttribute('href', '/movies/7');
    expect(screen.getByAltText('Poster phim ' + film.title)).toHaveAttribute('src', 'https://example.test/poster.jpg');
    expect(screen.getByText('108 phút')).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: inactiveCinema.name })).not.toBeInTheDocument();
    const cinemaSelect = screen.getByLabelText('Rạp chiếu');
    expect(cinemaSelect).toHaveValue('5');
    expect(pickedDate()).toHaveTextContent('20/12');
    await user.selectOptions(cinemaSelect, '9');
    expect(await screen.findByText('Chưa có suất chiếu')).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith('/showtimes/by-cinema/9', expect.objectContaining({ params: { fromDate: '2026-12-20', toDate: '2026-12-20' } }));
    // Bấm một ngày trên thanh ngày, gửi đúng ngày đó làm hai mốc.
    const target = upcomingDates(14)[3] ?? '';
    await user.click(screen.getByRole('button', { name: labelScheduleDate(target) }));
    await waitFor(() => expect(get).toHaveBeenLastCalledWith('/showtimes/by-cinema/9', expect.objectContaining({ params: { fromDate: target, toDate: target } })));
    expect(screen.getByLabelText('URL lịch')).toHaveTextContent('date=' + target);
    await user.click(screen.getByRole('button', { name: 'Lùi lịch sử' }));
    expect(pickedDate()).toHaveTextContent('20/12');
  });

  it('sửa ngày không tồn tại và lấy rạp hợp lệ từ trang tiếp theo', async () => {
    get.mockImplementation(async (path, config) => {
      if (path === '/cinemas') {
        // Kiểm tra kiểu query params của Axios trước khi đọc số trang.
        const params: unknown = config?.params;
        const isFirstPage = typeof params === 'object' && params !== null && 'page' in params && params.page === 1;
        return success(isFirstPage ? [inactiveCinema] : [cinema], { totalPages: 2 });
      }
      return success({});
    });
    openRoute('/showtimes?cinemaId=8&date=2026-02-30');
    expect(await screen.findByText('Chưa có suất chiếu')).toBeInTheDocument();
    const today = todayInVietnam();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await waitFor(() => expect(screen.getByLabelText('URL lịch')).toHaveTextContent('/showtimes?cinemaId=5&date=' + today));
    expect(get).toHaveBeenLastCalledWith('/showtimes/by-cinema/5', expect.objectContaining({ params: { fromDate: today, toDate: today } }));
  });

  it('chọn ngày và rạp ngay trên trang phim, không gọi lại máy chủ', async () => {
    const early = { ...showtime, id: 50, publicStartTime: '2099-12-18T03:00:00.000Z', movieEndTime: '2099-12-18T05:00:00.000Z' };
    const other = { ...early, id: 51, room: { id: 2, name: 'Phòng 2', cinema: { ...otherCinema, city: 'Đà Nẵng' } } };
    get.mockImplementation(async (path) =>
      path === '/movies/get-movie/7' ? success(film) : success({ '2099-12-18': [early, other], '2099-12-20': [showtime] }),
    );
    const user = openRoute('/movies/7');
    // Mặc định là ngày gần nhất và mọi rạp.
    expect(await screen.findByRole('heading', { name: cinema.name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: otherCinema.name })).toBeInTheDocument();
    const requests = get.mock.calls.length;
    await user.selectOptions(screen.getByLabelText('Rạp chiếu'), String(otherCinema.id));
    expect(screen.queryByRole('heading', { name: cinema.name })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: labelScheduleDate('2099-12-20') }));
    expect(await screen.findByText('Rạp này không chiếu phim trong ngày đã chọn')).toBeInTheDocument();
    expect(screen.getByLabelText('URL lịch')).toHaveTextContent('cinemaId=9&date=2099-12-20');
    await user.click(screen.getByRole('button', { name: 'Xem tất cả rạp' }));
    expect(await screen.findByRole('link', { name: /chọn ghế lúc 00:30/i })).toBeInTheDocument();
    expect(get.mock.calls.length).toBe(requests);
  });

  it.each([
    ['Hết vé', { seatsLeft: 0 }],
    ['Chưa mở bán', { price: null }],
  ])('không cho đặt suất %s', async (label, change) => {
    get.mockImplementation(async (path) =>
      path === '/movies/get-movie/7' ? success(film) : success({ '2099-12-20': [{ ...showtime, ...change }] }),
    );
    openRoute('/movies/7');
    expect(await screen.findByText(label)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /chọn ghế/i })).not.toBeInTheDocument();
  });
});
