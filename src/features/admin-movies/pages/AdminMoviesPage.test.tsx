import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import { AppApiError } from '../../../core/types/api.types';
import { EUserRole, EUserStatus, type IAuthUser } from '../../../core/types/auth.types';
import * as moviesService from '../../movies/services/moviesService';
import * as adminMoviesService from '../services/adminMoviesService';

vi.mock('../../movies/services/moviesService', () => ({
  fetchMovies: vi.fn(),
  fetchMovieDetail: vi.fn(),
}));

vi.mock('../services/adminMoviesService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminMoviesService')>();
  return {
    ...actual,
    fetchAdminMovieDetail: vi.fn(),
    createAdminMovie: vi.fn(),
    updateAdminMovie: vi.fn(),
    hideAdminMovie: vi.fn(),
    deleteAdminMovie: vi.fn(),
  };
});

const fetchMoviesMock = vi.mocked(moviesService.fetchMovies);
const fetchAdminMovieDetailMock = vi.mocked(adminMoviesService.fetchAdminMovieDetail);
const createAdminMovieMock = vi.mocked(adminMoviesService.createAdminMovie);
const updateAdminMovieMock = vi.mocked(adminMoviesService.updateAdminMovie);
const hideAdminMovieMock = vi.mocked(adminMoviesService.hideAdminMovie);
const deleteAdminMovieMock = vi.mocked(adminMoviesService.deleteAdminMovie);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

const STAFF_USER: IAuthUser = {
  ...ADMIN_USER,
  id: 3,
  email: 'staff@cinepulse.test',
  role: EUserRole.STAFF,
};

function renderAdminMovies(user: IAuthUser | null = ADMIN_USER) {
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
        <MemoryRouter initialEntries={['/admin/movies']}>
          <AppRouter />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );

  return { user: userEvent.setup({ applyAccept: false }), invalidateSpy };
}

describe('AdminMoviesPage (P6.02)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fetchMoviesMock.mockReset();
    fetchAdminMovieDetailMock.mockReset();
    createAdminMovieMock.mockReset();
    updateAdminMovieMock.mockReset();
    hideAdminMovieMock.mockReset();
    deleteAdminMovieMock.mockReset();

    URL.createObjectURL = vi.fn(() => 'blob:mock-poster-preview');
    URL.revokeObjectURL = vi.fn();
  });

  it('chặn STAFF không phải ADMIN vào /admin/movies', async () => {
    renderAdminMovies(STAFF_USER);
    expect(await screen.findByText('Bạn không có quyền truy cập trang này')).toBeInTheDocument();
    expect(fetchMoviesMock).not.toHaveBeenCalled();
  });

  it('thêm phim mới kèm xem trước poster, kiểm tra tệp lỗi, xử lý upload lỗi và làm mới cache công khai', async () => {
    fetchMoviesMock.mockResolvedValue({
      movies: [],
      pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
    });
    createAdminMovieMock
      .mockRejectedValueOnce(
        new AppApiError(
          'Tải ảnh lên máy chủ lưu trữ thất bại, vui lòng thử lại',
          502,
          'CLOUDINARY_UPLOAD_FAILED',
        ),
      )
      .mockResolvedValueOnce({
        id: 101,
        title: 'Phim Mới Thử Nghiệm',
        genre: 'Hành động, Phiêu lưu',
        genres: ['Hành động', 'Phiêu lưu'],
        durationMinutes: 115,
        status: 'NOW_SHOWING',
        posterUrl: 'https://res.cloudinary.com/demo/image/upload/poster.png',
        trailerUrl: null,
        description: null,
        director: null,
        cast: null,
        releaseDate: null,
        screeningEndDate: null,
        language: null,
        ageRating: 'T13',
      });

    const { user, invalidateSpy } = renderAdminMovies();

    await user.click(await screen.findByRole('button', { name: 'Thêm phim mới' }));

    // Thử chọn tệp sai định dạng và tệp vượt 5 MB -> hiện lỗi ngay, không giữ tệp.
    const fileInput = screen.getByLabelText(/Chọn ảnh tải lên/i, { selector: 'input' });
    const badFile = new File(['bad'], 'notes.txt', { type: 'text/plain' });
    await user.upload(fileInput, badFile);
    expect(await screen.findByText('Ảnh chỉ hỗ trợ định dạng JPEG, PNG, WEBP hoặc GIF.')).toBeInTheDocument();

    const oversizedFile = new File(['big'], 'huge.png', { type: 'image/png' });
    Object.defineProperty(oversizedFile, 'size', { value: 6 * 1024 * 1024 });
    await user.upload(fileInput, oversizedFile);
    expect(await screen.findByText('Ảnh không được vượt quá 5 MB.')).toBeInTheDocument();

    // Chọn tệp ảnh PNG hợp lệ -> hiển thị ảnh xem trước qua ObjectURL.
    const validPng = new File([new Uint8Array([137, 80, 78, 71])], 'poster.png', {
      type: 'image/png',
    });
    await user.upload(fileInput, validPng);
    expect(await screen.findByAltText('Xem trước poster phim')).toHaveAttribute(
      'src',
      'blob:mock-poster-preview',
    );

    await user.type(screen.getByLabelText(/Tên phim/), 'Phim Mới Thử Nghiệm');
    await user.click(screen.getByRole('checkbox', { name: 'Hành động' }));
    await user.click(screen.getByRole('checkbox', { name: 'Phiêu lưu' }));
    await user.selectOptions(screen.getByLabelText('Phân loại độ tuổi'), 'T13');

    // Lần 1: giả lập lỗi Cloudinary -> modal vẫn mở, giữ nguyên dữ liệu đã nhập.
    await user.click(screen.getByRole('button', { name: 'Tạo phim' }));
    expect(
      await screen.findByText('Tải ảnh lên máy chủ lưu trữ thất bại, vui lòng thử lại'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Tên phim/)).toHaveValue('Phim Mới Thử Nghiệm');

    // Lần 2: lưu thành công -> gọi createAdminMovie với đúng File và invalidate cache public.
    await user.click(screen.getByRole('button', { name: 'Tạo phim' }));
    await waitFor(() => {
      expect(createAdminMovieMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ name: 'Phim Mới Thử Nghiệm', genres: ['Hành động', 'Phiêu lưu'], ageRating: 'T13' }),
        validPng,
      );
    });
    expect(await screen.findByText('Đã thêm phim mới "Phim Mới Thử Nghiệm".')).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['movies'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['home-page'] });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-poster-preview');
  });

  it('sửa phim không chọn tệp mới vẫn giữ poster cũ và xử lý xóa khi phim đang có suất chiếu (409)', async () => {
    fetchMoviesMock.mockResolvedValue({
      movies: [
        {
          id: 55,
          name: 'Bầu Trời Đêm',
          posterUrl: 'https://cdn.example.com/old-poster.jpg',
          imageUrl: 'https://cdn.example.com/old-poster.jpg',
          genre: 'Tình cảm, Hài',
          durationMinutes: 108,
          ageRating: 'T16',
          status: 'NOW_SHOWING',
        },
      ],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });
    fetchAdminMovieDetailMock.mockResolvedValue({
      id: 55,
      title: 'Bầu Trời Đêm',
      genre: 'Tình cảm, Hài',
      genres: ['Tình cảm', 'Hài'],
      durationMinutes: 108,
      status: 'NOW_SHOWING',
      posterUrl: 'https://cdn.example.com/old-poster.jpg',
      trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      description: 'Mô tả cũ',
      director: 'Đạo diễn A',
      cast: 'Diễn viên 1, Diễn viên 2',
      releaseDate: '2026-12-01',
      screeningEndDate: '2026-12-30',
      language: 'Tiếng Việt',
      ageRating: 'T16',
    });
    updateAdminMovieMock.mockResolvedValue({
      id: 55,
      title: 'Bầu Trời Đêm (Bản Mới)',
      genre: 'Tình cảm, Hài',
      genres: ['Tình cảm', 'Hài'],
      durationMinutes: 108,
      status: 'NOW_SHOWING',
      posterUrl: 'https://cdn.example.com/old-poster.jpg',
      trailerUrl: null,
      description: 'Mô tả cũ',
      director: 'Đạo diễn A',
      cast: 'Diễn viên 1, Diễn viên 2',
      releaseDate: '2026-12-01',
      screeningEndDate: '2026-12-30',
      language: 'Tiếng Việt',
      ageRating: 'T16',
    });
    deleteAdminMovieMock.mockRejectedValueOnce(
      new AppApiError(
        'Không thể xóa phim đang có suất chiếu hoặc chương trình khuyến mãi gắn liền',
        409,
        'MOVIE_IN_USE',
      ),
    );
    hideAdminMovieMock.mockResolvedValue({
      id: 55,
      title: 'Bầu Trời Đêm',
      genre: 'Tình cảm, Hài',
      genres: ['Tình cảm', 'Hài'],
      durationMinutes: 108,
      status: 'STOPPED',
      posterUrl: 'https://cdn.example.com/old-poster.jpg',
      trailerUrl: null,
      description: null,
      director: null,
      cast: null,
      releaseDate: null,
      screeningEndDate: null,
      language: null,
      ageRating: 'T16',
    });

    const { user } = renderAdminMovies();

    // Bấm Sửa và kiểm tra xem trước poster cũ, không chọn file mới.
    await user.click(await screen.findByRole('button', { name: 'Sửa phim Bầu Trời Đêm' }));
    const titleInput = await screen.findByLabelText(/Tên phim/);
    expect(titleInput).toHaveValue('Bầu Trời Đêm');
    expect(screen.getByAltText('Xem trước poster Bầu Trời Đêm')).toHaveAttribute(
      'src',
      'https://cdn.example.com/old-poster.jpg',
    );

    await user.clear(titleInput);
    await user.type(titleInput, 'Bầu Trời Đêm (Bản Mới)');
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateAdminMovieMock).toHaveBeenCalledWith(
        55,
        expect.objectContaining({
          name: 'Bầu Trời Đêm (Bản Mới)',
          posterUrl: 'https://cdn.example.com/old-poster.jpg',
        }),
        null,
        false,
      );
    });

    // Bấm Xóa -> gặp lỗi 409 MOVIE_IN_USE -> bấm nút chuyển sang Đã ngừng chiếu.
    await user.click(screen.getByRole('button', { name: 'Xóa phim Bầu Trời Đêm' }));
    await user.click(screen.getByRole('button', { name: 'Xóa phim' }));

    expect(
      await screen.findByText(
        'Không thể xóa phim đang có suất chiếu hoặc chương trình khuyến mãi gắn liền',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Chuyển sang Đã ngừng chiếu' }));
    await waitFor(() => {
      expect(hideAdminMovieMock).toHaveBeenCalledWith(55, false);
    });
    expect(
      await screen.findByText('Đã chuyển phim "Bầu Trời Đêm" sang trạng thái Đã ngừng chiếu.'),
    ).toBeInTheDocument();
  });

  it('đóng gói FormData đúng chuẩn multipart cho BE khi có tệp poster và 1 diễn viên', () => {
    const file = new File(['img'], 'poster.webp', { type: 'image/webp' });
    const formData = adminMoviesService.buildMovieFormData(
      {
        name: 'Phim Test',
        genres: ['Hành động'],
        duration: '95',
        status: 'COMING_SOON',
        releaseDate: '',
        screeningEndDate: '',
        ageRating: 'P',
        language: '',
        director: '',
        actorsText: 'Diễn viên Duy Nhất',
        posterUrl: '',
        trailerUrl: '',
        description: '',
      },
      file,
      false,
    );

    expect(formData.get('poster')).toBe(file);
    expect(formData.get('genres')).toBe('Hành động');
    expect(formData.get('ageRating')).toBe('P');
    expect(formData.get('actors[0]')).toBe('Diễn viên Duy Nhất');
    expect(formData.has('releaseDate')).toBe(false);
    expect(formData.has('screeningEndDate')).toBe(false);
    expect(formData.has('ageLimit')).toBe(false);
  });
});
