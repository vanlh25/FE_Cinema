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
import * as adminCinemasService from '../services/adminCinemasService';

vi.mock('../services/adminCinemasService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminCinemasService')>();
  return {
    ...actual,
    fetchAdminCinemas: vi.fn(),
    createAdminCinema: vi.fn(),
    updateAdminCinema: vi.fn(),
    uploadCinemaImage: vi.fn(),
    deleteAdminCinema: vi.fn(),
  };
});

const fetchCinemasMock = vi.mocked(adminCinemasService.fetchAdminCinemas);
const createCinemaMock = vi.mocked(adminCinemasService.createAdminCinema);
const uploadImageMock = vi.mocked(adminCinemasService.uploadCinemaImage);
const updateCinemaMock = vi.mocked(adminCinemasService.updateAdminCinema);
const deleteCinemaMock = vi.mocked(adminCinemasService.deleteAdminCinema);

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
  id: 2,
  email: 'staff@cinepulse.test',
  role: EUserRole.STAFF,
};

function UrlProbe() {
  const { pathname, search } = useLocation();
  return <output aria-label="URL hiện tại">{pathname + search}</output>;
}

function renderAdminCinemas(url = '/admin/cinemas', user: IAuthUser | null = ADMIN_USER) {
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

describe('AdminCinemasPage (P6.03)', () => {
  beforeEach(() => {
    fetchCinemasMock.mockReset();
    createCinemaMock.mockReset();
    updateCinemaMock.mockReset();
    uploadImageMock.mockReset();
    // jsdom không có địa chỉ tạm cho tệp.
    URL.createObjectURL = vi.fn(() => 'blob:anh-rap');
    URL.revokeObjectURL = vi.fn();
    deleteCinemaMock.mockReset();
  });

  it('chặn người dùng không phải ADMIN vào /admin/cinemas', async () => {
    renderAdminCinemas('/admin/cinemas', STAFF_USER);
    expect(await screen.findByText('Bạn không có quyền truy cập trang này')).toBeInTheDocument();
    expect(fetchCinemasMock).not.toHaveBeenCalled();
  });

  it('lọc rạp đồng bộ URL, tạo rạp mới làm mới cache công khai và xử lý lỗi 409 khi xóa rạp còn phòng', async () => {
    fetchCinemasMock.mockResolvedValue({
      cinemas: [
        {
          id: 7,
          name: 'CinePulse Quận 1',
          address: '123 Nguyễn Huệ, Quận 1',
          city: 'TP. Hồ Chí Minh',
          imageUrl: null,
          phone: '02838221234',
          email: 'q1@cinepulse.vn',
          status: 'ACTIVE',
        },
      ],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });
    createCinemaMock.mockResolvedValue({
      id: 8,
      name: 'CinePulse Thủ Đức',
      address: '45 Võ Văn Ngân, Thủ Đức',
      city: 'TP. Hồ Chí Minh',
      imageUrl: null,
      phone: '02838990011',
      email: 'td@cinepulse.vn',
      status: 'ACTIVE',
    });
    deleteCinemaMock.mockRejectedValueOnce(
      new AppApiError(
        'Không thể xóa rạp khi vẫn còn phòng chiếu trực thuộc',
        409,
        'CINEMA_HAS_ROOMS',
      ),
    );

    const { user, invalidateSpy } = renderAdminCinemas();

    expect(await screen.findByText('CinePulse Quận 1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Phòng chiếu' })).toHaveAttribute(
      'href',
      '/admin/cinemas/7/rooms',
    );

    // Lọc theo tên rạp và kiểm tra đồng bộ URL.
    await user.type(screen.getByLabelText('Tên rạp'), 'Quận 1');
    await user.click(screen.getByRole('button', { name: 'Tìm rạp' }));
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('name=Qu%E1%BA%ADn+1');
    });

    // Tạo rạp mới -> làm mới cache schedule-cinemas & home-page.
    await user.click(screen.getByRole('button', { name: 'Thêm rạp mới' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Tên rạp chiếu/), 'CinePulse Thủ Đức');
    await user.type(within(dialog).getByLabelText(/Địa chỉ/), '45 Võ Văn Ngân, Thủ Đức');
    await user.type(within(dialog).getByLabelText(/Tỉnh, thành phố/), 'TP. Hồ Chí Minh');
    await user.type(within(dialog).getByLabelText(/Số điện thoại/), '02838990011');
    // Ảnh quá nặng bị chặn, ảnh đúng được tải lên sau khi rạp đã lưu.
    const photoInput = within(dialog).getByLabelText('Ảnh rạp');
    const heavy = new File(['x'], 'nang.png', { type: 'image/png' });
    Object.defineProperty(heavy, 'size', { value: 6 * 1024 * 1024 });
    await user.upload(photoInput, heavy);
    expect(await within(dialog).findByText('Ảnh không được vượt quá 5 MB.')).toBeInTheDocument();
    const photo = new File(['anh'], 'rap.png', { type: 'image/png' });
    await user.upload(photoInput, photo);
    uploadImageMock.mockRejectedValueOnce(new AppApiError('Kho ảnh đang bận', 502, 'UPLOAD_FAILED'));
    await user.click(within(dialog).getByRole('button', { name: 'Tạo rạp' }));

    await waitFor(() => {
      expect(createCinemaMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'CinePulse Thủ Đức',
          address: '45 Võ Văn Ngân, Thủ Đức',
          city: 'TP. Hồ Chí Minh',
          phone: '02838990011',
        }),
      );
    });
    expect(uploadImageMock).toHaveBeenCalledWith(8, photo);
    // Lỗi ảnh không làm mất rạp vừa lưu.
    expect(await screen.findByText(/Đã lưu rạp nhưng chưa tải được ảnh: Kho ảnh đang bận/)).toBeInTheDocument();
    expect(await screen.findByText('Đã thêm rạp mới "CinePulse Thủ Đức".')).toBeInTheDocument();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['schedule-cinemas'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['home-page'] });

    // Xóa rạp còn phòng -> hiện thông báo 409 và liên kết Mở danh sách phòng.
    await user.click(screen.getByRole('button', { name: 'Xóa rạp CinePulse Quận 1' }));
    await user.click(screen.getByRole('button', { name: 'Xóa rạp' }));
    expect(
      await screen.findByText('Không thể xóa rạp khi vẫn còn phòng chiếu trực thuộc'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Mở danh sách phòng/ })).toHaveAttribute(
      'href',
      '/admin/cinemas/7/rooms',
    );
  });
});
