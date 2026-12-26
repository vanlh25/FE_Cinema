import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import type { AdminRoom } from '../../admin-cinemas/types/adminCinemas.types';
import * as adminShowtimesService from '../services/adminShowtimesService';
import type {
  AdminShowtimeRecord,
  BulkCreateShowtimeResult,
  ShowtimeCinemaOption,
  ShowtimeMovieOption,
} from '../types/adminShowtimes.types';

vi.mock('../services/adminShowtimesService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminShowtimesService')>();
  return {
    ...actual,
    fetchAdminShowtimes: vi.fn(),
    fetchShowtimeMovieOptions: vi.fn(),
    fetchShowtimeCinemaOptions: vi.fn(),
    fetchRoomsByCinemaForShowtime: vi.fn(),
    createAdminShowtime: vi.fn(),
    updateAdminShowtime: vi.fn(),
    deleteAdminShowtime: vi.fn(),
    bulkCreateAdminShowtimes: vi.fn(),
  };
});

const fetchShowtimesMock = vi.mocked(adminShowtimesService.fetchAdminShowtimes);
const fetchMoviesMock = vi.mocked(adminShowtimesService.fetchShowtimeMovieOptions);
const fetchCinemasMock = vi.mocked(adminShowtimesService.fetchShowtimeCinemaOptions);
const fetchRoomsMock = vi.mocked(adminShowtimesService.fetchRoomsByCinemaForShowtime);
const createShowtimeMock = vi.mocked(adminShowtimesService.createAdminShowtime);
const updateShowtimeMock = vi.mocked(adminShowtimesService.updateAdminShowtime);
const deleteShowtimeMock = vi.mocked(adminShowtimesService.deleteAdminShowtime);
const bulkCreateMock = vi.mocked(adminShowtimesService.bulkCreateAdminShowtimes);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

const CUSTOMER_USER: IAuthUser = {
  ...ADMIN_USER,
  id: 3,
  email: 'customer@cinepulse.test',
  role: EUserRole.CUSTOMER,
};

const SAMPLE_MOVIES: ShowtimeMovieOption[] = [
  {
    id: 10,
    title: 'Đào, Phở và Piano',
    durationMinutes: 100,
    status: 'NOW_SHOWING',
    screeningEndDate: '2026-12-31',
  },
  {
    id: 11,
    title: 'Phim Cũ Đã Ngừng',
    durationMinutes: 115,
    status: 'STOPPED',
    screeningEndDate: '2025-12-31',
  },
];

const SAMPLE_CINEMAS: ShowtimeCinemaOption[] = [
  { id: 5, name: 'CinePulse Quận 1', status: 'ACTIVE' },
];

const SAMPLE_ROOMS: AdminRoom[] = [
  {
    id: 21,
    cinemaId: 5,
    name: 'Phòng 01',
    roomType: 'STANDARD',
    rows: 8,
    columns: 10,
    totalSeats: 80,
    isCouple: false,
    status: 'ACTIVE',
  },
  {
    id: 22,
    cinemaId: 5,
    name: 'Phòng IMAX',
    roomType: 'IMAX',
    rows: 10,
    columns: 12,
    totalSeats: 120,
    isCouple: false,
    status: 'ACTIVE',
  },
];

const SAMPLE_SHOWTIME: AdminShowtimeRecord = {
  id: 101,
  movieId: 10,
  roomId: 21,
  publicStartTime: '2026-12-25T19:30:00+07:00',
  movieStartTime: '2026-12-25T19:40:00+07:00',
  movieEndTime: '2026-12-25T21:20:00+07:00',
  roomReleaseTime: '2026-12-25T21:35:00+07:00',
  preShowMinutes: 10,
  postMovieBufferMinutes: 15,
  format: 'FORMAT_2D',
  languageVersion: 'SUBTITLED',
  status: 'SCHEDULED',
  movie: SAMPLE_MOVIES[0],
  room: {
    id: 21,
    cinemaId: 5,
    name: 'Phòng 01',
    roomType: 'STANDARD',
    status: 'ACTIVE',
    cinema: SAMPLE_CINEMAS[0],
  },
};

function UrlProbe() {
  const { pathname, search } = useLocation();
  return <output aria-label="URL hiện tại">{pathname + search}</output>;
}

function renderAdminShowtimes(url = '/admin/showtimes', user: IAuthUser | null = ADMIN_USER) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const authValue: IAuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isInitializing: false,
    setSession: vi.fn(),
    updateProfileIdentity: vi.fn(),
    clearSession: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  };

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext value={authValue}>
        <MemoryRouter initialEntries={[url]}>
          <AppRouter />
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );

  return { user: userEvent.setup(), invalidateSpy };
}

describe('AdminShowtimesPage (P6.05 & P6.06)', () => {
  beforeEach(() => {
    fetchShowtimesMock.mockReset();
    fetchMoviesMock.mockReset();
    fetchCinemasMock.mockReset();
    fetchRoomsMock.mockReset();
    createShowtimeMock.mockReset();
    updateShowtimeMock.mockReset();
    deleteShowtimeMock.mockReset();
    bulkCreateMock.mockReset();

    fetchMoviesMock.mockResolvedValue(SAMPLE_MOVIES);
    fetchCinemasMock.mockResolvedValue(SAMPLE_CINEMAS);
    fetchRoomsMock.mockResolvedValue(SAMPLE_ROOMS);
    fetchShowtimesMock.mockResolvedValue({
      showtimes: [SAMPLE_SHOWTIME],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });
  });

  it('chặn người dùng không phải ADMIN truy cập /admin/showtimes', async () => {
    renderAdminShowtimes('/admin/showtimes', CUSTOMER_USER);
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('/403');
    });
  });

  it('đồng bộ bộ lọc URL, tạo suất đơn lẻ theo giờ VN và hiển thị lỗi 409 xung đột', async () => {
    createShowtimeMock.mockRejectedValueOnce(
      new AppApiError(
        'Suất chiếu bị trùng với suất chiếu #101 trong cùng phòng',
        409,
        'SHOWTIME_CONFLICT',
      ),
    );
    createShowtimeMock.mockResolvedValueOnce({ ...SAMPLE_SHOWTIME, id: 102 });

    const { user, invalidateSpy } = renderAdminShowtimes();
    // Chờ danh sách hiển thị giờ chiếu Việt Nam.
    expect(await screen.findByText(/19:30 – 21:20/)).toBeInTheDocument();

    // Lọc theo rạp và kiểm tra URL đồng bộ đúng cinemaId.
    await user.selectOptions(screen.getByLabelText('Lọc theo rạp chiếu'), '5');
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('/admin/showtimes?cinemaId=5');
    });

    // Mở modal thêm suất đơn lẻ.
    await user.click(screen.getByRole('button', { name: 'Thêm suất chiếu' }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Phim chiếu'), '10');
    await waitFor(() => {
      expect(within(dialog).getByLabelText('Phòng chiếu')).not.toBeDisabled();
    });
    await user.selectOptions(within(dialog).getByLabelText('Phòng chiếu'), '21');

    // Lần 1 gặp 409 SHOWTIME_CONFLICT -> hiển thị cảnh báo ngay trong modal.
    await user.click(within(dialog).getByRole('button', { name: 'Tạo suất chiếu' }));
    expect(
      await within(dialog).findByText(/Suất chiếu bị trùng với suất chiếu #101/),
    ).toBeInTheDocument();

    // Lần 2 gửi lại thành công -> đóng modal và làm mới cache công khai.
    await user.click(within(dialog).getByRole('button', { name: 'Tạo suất chiếu' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(createShowtimeMock).toHaveBeenCalledTimes(2);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['movie-showtimes'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['cinema-showtimes'] });
  });

  it('hiển thị timeline chiếm phòng trong khung 06:00–24:00, ẩn phim ngừng chiếu và tìm phim theo tên', async () => {
    const { user } = renderAdminShowtimes();
    expect(await screen.findByText(/19:30 – 21:20/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Thêm suất chiếu' }));
    const dialog = screen.getByRole('dialog');

    // Phim đã ngừng chiếu không xuất hiện trong ô chọn phim.
    expect(within(dialog).queryByRole('option', { name: /Phim Cũ Đã Ngừng/ })).not.toBeInTheDocument();

    // Tìm phim theo tên không dấu và bấm chọn nhanh từ danh sách kết quả.
    await user.type(within(dialog).getByLabelText('Tìm phim theo tên'), 'dao pho');
    const results = within(dialog).getByRole('list', { name: 'Kết quả tìm phim' });
    await user.click(within(results).getByRole('button', { name: /Đào, Phở và Piano/ }));
    expect(within(dialog).getByLabelText('Phim chiếu')).toHaveValue('10');

    await user.selectOptions(within(dialog).getByLabelText('Rạp chiếu'), '5');
    await waitFor(() => {
      expect(within(dialog).getByLabelText('Phòng chiếu')).not.toBeDisabled();
    });
    await user.selectOptions(within(dialog).getByLabelText('Phòng chiếu'), '21');

    // Đặt cùng ngày 2026-12-25 với SAMPLE_SHOWTIME (#101: 19:30–21:35).
    const dateInput = within(dialog).getByLabelText('Ngày chiếu (giờ VN)');
    await user.clear(dateInput);
    await user.type(dateInput, '2026-12-25');

    const timeline = await within(dialog).findByRole('region', {
      name: 'Timeline lịch chiếm phòng chiếu',
    });
    expect(within(timeline).getByText('19:30–21:35')).toBeInTheDocument();
    expect(within(timeline).getByText('24:00')).toBeInTheDocument();
    expect(within(timeline).queryByText('26:00')).not.toBeInTheDocument();
    expect(within(timeline).queryByText(/đang trùng với/)).not.toBeInTheDocument();

    // Bấm giờ trống gợi ý 08:00 -> cập nhật ô giờ.
    await user.click(within(timeline).getByRole('button', { name: '08:00' }));
    expect(within(dialog).getByLabelText('Giờ mở cửa (HH:mm)')).toHaveValue('08:00');
  });

  it('xử lý xóa suất chiếu đã gắn đơn (409 SHOWTIME_IN_USE) và chuyển nhanh sang Đã hủy', async () => {
    deleteShowtimeMock.mockRejectedValueOnce(
      new AppApiError(
        'Không thể xóa suất chiếu đã có đơn đặt vé hoặc vé phát sinh; hãy chuyển trạng thái sang CANCELLED',
        409,
        'SHOWTIME_IN_USE',
      ),
    );
    // Suất đã có khách đặt nên máy chủ yêu cầu xác nhận ở lần gửi đầu.
    updateShowtimeMock.mockRejectedValueOnce(
      new AppApiError('Có 1 suất chiếu sắp tới sẽ bị hủy. 2 đơn với 3 ghế đã đặt sẽ bị hủy', 409, 'CONFIRMATION_REQUIRED'),
    );
    updateShowtimeMock.mockResolvedValueOnce({
      ...SAMPLE_SHOWTIME,
      status: 'CANCELLED',
    });

    const { user } = renderAdminShowtimes();
    expect(await screen.findByText(/19:30 – 21:20/)).toBeInTheDocument();

    // Mở modal xác nhận xóa và bấm Xóa suất chiếu.
    await user.click(screen.getByRole('button', { name: /Xóa suất chiếu/ }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Xóa suất chiếu' }));

    // Hiển thị nút chuyển nhanh sang Đã hủy khi gặp 409 SHOWTIME_IN_USE.
    const quickCancelBtn = await within(dialog).findByRole('button', {
      name: 'Chuyển sang Đã hủy',
    });
    await user.click(quickCancelBtn);

    // Quản lý thấy số vé bị ảnh hưởng, chưa đồng ý thì chưa gửi yêu cầu có xác nhận.
    expect(await screen.findByText(/2 đơn với 3 ghế/)).toBeInTheDocument();
    expect(updateShowtimeMock).toHaveBeenCalledExactlyOnceWith(101, { status: 'CANCELLED', isConfirmed: false });
    await user.click(screen.getByRole('button', { name: 'Tôi hiểu, tiếp tục' }));
    await waitFor(() => {
      expect(updateShowtimeMock).toHaveBeenLastCalledWith(101, { status: 'CANCELLED', isConfirmed: true });
    });
    expect(
      await screen.findByText('Đã chuyển suất chiếu #101 sang trạng thái Đã hủy.'),
    ).toBeInTheDocument();
  });

  it('tạo suất chiếu hàng loạt: kiểm tra giới hạn 31 ngày, chống trùng giờ, hiển thị xung đột và chống gửi lặp', async () => {
    let resolveBulk: ((value: BulkCreateShowtimeResult) => void) | null = null;
    bulkCreateMock.mockImplementationOnce(
      () =>
        new Promise<BulkCreateShowtimeResult>((resolve) => {
          resolveBulk = resolve;
        }),
    );

    const { user } = renderAdminShowtimes();
    expect(await screen.findByText(/19:30 – 21:20/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tạo lịch hàng loạt' }));
    const dialog = screen.getByRole('dialog');

    await user.selectOptions(within(dialog).getByLabelText('Phim chiếu'), '10');
    await user.selectOptions(within(dialog).getByLabelText('Rạp chiếu'), '5');

    // Nhập khoảng ngày vượt 31 ngày -> bị chặn ở Zod validation.
    const startInput = within(dialog).getByLabelText('Từ ngày (giờ VN)');
    const endInput = within(dialog).getByLabelText('Đến ngày (tối đa 31 ngày)');
    await user.clear(startInput);
    await user.type(startInput, '2026-12-01');
    await user.clear(endInput);
    await user.type(endInput, '2027-01-10');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo lịch hàng loạt' }));
    expect(
      await within(dialog).findByText(/tối đa 31 ngày mỗi lần/),
    ).toBeInTheDocument();
    expect(bulkCreateMock).not.toHaveBeenCalled();

    // Sửa lại khoảng 3 ngày và thêm khung giờ thứ 2 (+09:30).
    await user.clear(endInput);
    await user.type(endInput, '2026-12-03');
    await user.click(within(dialog).getByRole('button', { name: '+09:30' }));

    // Kiểm tra khối xem trước hiển thị đúng 3 ngày x 2 khung = 6 suất dự kiến.
    expect(within(dialog).getByText(/Tổng suất dự kiến:/)).toHaveTextContent('6');

    // Gửi yêu cầu và xác minh nút bị khóa không gửi lặp khi đang chờ.
    const submitButton = within(dialog).getByRole('button', { name: 'Tạo lịch hàng loạt' });
    await user.click(submitButton);
    expect(submitButton).toBeDisabled();
    await user.click(submitButton);
    expect(bulkCreateMock).toHaveBeenCalledTimes(1);

    // Hoàn tất phản hồi với 5 thành công và 1 khung giờ kẹt phòng.
    resolveBulk!({
      successCount: 5,
      failedCount: 1,
      createdShowtimes: [],
      failedSlots: [
        { date: '2026-12-02 19:30', reason: 'Tất cả các phòng hợp lệ đều kẹt lịch' },
      ],
    });

    expect(
      await within(dialog).findByText('Đã tạo thành công 5 suất chiếu.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('2026-12-02 19:30')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Tất cả các phòng hợp lệ đều kẹt lịch'),
    ).toBeInTheDocument();
  });

  it('không báo thành công từng mục khi POST /showtimes/bulk lỗi hoặc rollback giao dịch', async () => {
    bulkCreateMock.mockRejectedValueOnce(
      new AppApiError('Giao dịch tạo lịch bị hủy do lỗi cơ sở dữ liệu', 500, 'INTERNAL_ERROR'),
    );

    const { user } = renderAdminShowtimes();
    expect(await screen.findByText(/19:30 – 21:20/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tạo lịch hàng loạt' }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Phim chiếu'), '10');
    await user.selectOptions(within(dialog).getByLabelText('Rạp chiếu'), '5');

    await user.click(within(dialog).getByRole('button', { name: 'Tạo lịch hàng loạt' }));

    expect(
      await within(dialog).findByText('Không thể tạo lịch chiếu hàng loạt'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Giao dịch tạo lịch bị hủy do lỗi cơ sở dữ liệu'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/Đã tạo thành công/)).not.toBeInTheDocument();
  });
});
