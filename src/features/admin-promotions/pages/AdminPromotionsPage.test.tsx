import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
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
import * as showtimesService from '../../admin-showtimes/services/adminShowtimesService';
import * as promotionsService from '../services/adminPromotionsService';

vi.mock('../services/adminPromotionsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/adminPromotionsService')>();
  return {
    ...actual,
    fetchAdminPromotions: vi.fn(),
    createAdminPromotion: vi.fn(),
    updateAdminPromotion: vi.fn(),
    deleteAdminPromotion: vi.fn(),
  };
});

vi.mock('../../admin-showtimes/services/adminShowtimesService', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../admin-showtimes/services/adminShowtimesService')>();
  return {
    ...actual,
    fetchShowtimeMovieOptions: vi.fn(),
    fetchShowtimeCinemaOptions: vi.fn().mockResolvedValue([
      { id: 3, name: 'Rạp A', status: 'ACTIVE' },
      { id: 4, name: 'Rạp B', status: 'ACTIVE' },
    ]),
  };
});

const fetchPromotionsMock = vi.mocked(promotionsService.fetchAdminPromotions);
const createPromotionMock = vi.mocked(promotionsService.createAdminPromotion);
const deletePromotionMock = vi.mocked(promotionsService.deleteAdminPromotion);
const fetchMoviesMock = vi.mocked(showtimesService.fetchShowtimeMovieOptions);

const ADMIN_USER: IAuthUser = {
  id: 1,
  email: 'admin@cinepulse.test',
  fullName: 'Quản Trị Viên',
  role: EUserRole.ADMIN,
  phone: '0901234567',
  status: EUserStatus.ACTIVE,
  loyaltyPoints: 0,
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: IAuthContextValue = {
    user: ADMIN_USER,
    isAuthenticated: true,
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
        <MemoryRouter initialEntries={['/admin/promotions']}>
          <AppRouter />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup() };
}

describe('AdminPromotionsPage (P6.09)', () => {
  beforeEach(() => {
    fetchPromotionsMock.mockReset();
    createPromotionMock.mockReset();
    deletePromotionMock.mockReset();
    fetchMoviesMock.mockReset();

    fetchMoviesMock.mockResolvedValue([
      { id: 10, title: 'Đào, Phở và Piano', durationMinutes: 100, status: 'NOW_SHOWING' },
    ]);
    fetchPromotionsMock.mockResolvedValue({
      promotions: [
        {
          id: 12,
          code: 'TET2026',
          description: 'Giảm 20% vé Tết',
          discountType: 'PERCENTAGE',
          discountValue: 20,
          movieId: 10,
          movie: { id: 10, title: 'Đào, Phở và Piano' },
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          maxUsage: 100,
          usedCount: 15,
          isActive: true,
        },
      ],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });
  });

  it('kiểm tra validation % > 100, xử lý mã trùng 409 và ngừng áp dụng mềm khi xóa mã đã dùng', async () => {
    createPromotionMock.mockRejectedValueOnce(
      new AppApiError('Mã khuyến mãi đã tồn tại', 409, 'PROMOTION_CODE_EXISTS'),
    );
    deletePromotionMock.mockResolvedValueOnce(
      'Mã khuyến mãi đã được sử dụng trong đơn hàng nên đã chuyển sang ngừng hoạt động',
    );

    const { user } = renderPage();
    expect(await screen.findByText('TET2026')).toBeInTheDocument();
    expect(screen.getByText('-20%')).toBeInTheDocument();

    // Mở form tạo mới và nhập mức giảm 150% -> bị Zod chặn.
    await user.click(screen.getByRole('button', { name: 'Tạo mã khuyến mãi' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Mã khuyến mãi'), 'tet2026');
    const valueInput = within(dialog).getByLabelText('Mức giảm (%)');
    await user.clear(valueInput);
    await user.type(valueInput, '150');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo mã khuyến mãi' }));
    expect(
      await within(dialog).findByText('Mức giảm theo phần trăm không được vượt quá 100%.'),
    ).toBeInTheDocument();
    expect(createPromotionMock).not.toHaveBeenCalled();

    // Sửa lại mức giảm 20% -> gọi API và hiển thị lỗi 409 mã trùng.
    await user.clear(valueInput);
    await user.type(valueInput, '20');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo mã khuyến mãi' }));
    expect(await within(dialog).findByText('Mã khuyến mãi đã tồn tại')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));

    // Xóa mã đã có lượt dùng -> hiển thị thông điệp ngừng hoạt động mềm từ BE.
    await user.click(screen.getByRole('button', { name: 'Xóa mã TET2026' }));
    const deleteDialog = screen.getByRole('dialog');
    await user.click(within(deleteDialog).getByRole('button', { name: 'Xác nhận xóa' }));
    await waitFor(() => {
      expect(
        screen.getByText(
          'Mã khuyến mãi đã được sử dụng trong đơn hàng nên đã chuyển sang ngừng hoạt động',
        ),
      ).toBeInTheDocument();
    });
  });

  it('gửi điều kiện áp dụng và hiện điều kiện trong danh sách', async () => {
    fetchPromotionsMock.mockResolvedValue({
      promotions: [{
        id: 12, code: 'CUOITUAN', description: null, discountType: 'PERCENTAGE', discountValue: 15, movieId: null,
        startDate: '2026-12-01', endDate: '2026-12-31', maxUsage: null, usedCount: 0, isActive: true,
        minOrderAmount: 150_000, maxDiscountAmount: 40_000, weekdays: [6, 7], cinemaIds: [3],
      }],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });
    createPromotionMock.mockRejectedValueOnce(new AppApiError('Mã khuyến mãi đã tồn tại', 409, 'PROMOTION_CODE_EXISTS'));
    const { user } = renderPage();
    expect(await screen.findByText('Suất chiếu T7, CN')).toBeInTheDocument();
    expect(screen.getByText(/Đơn từ 150\.000/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tạo mã khuyến mãi' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Mã khuyến mãi'), 'moi');
    await user.type(within(dialog).getByLabelText('Đơn tối thiểu (đồng)'), '200000');
    await user.click(within(dialog).getByRole('checkbox', { name: 'T3' }));
    await user.click(await within(dialog).findByRole('checkbox', { name: 'Rạp B' }));
    await user.click(within(dialog).getByRole('button', { name: 'Tạo mã khuyến mãi' }));
    await waitFor(() => expect(createPromotionMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ minOrderAmount: '200000', maxDiscountAmount: '', weekdays: [2], cinemaIds: [4] }),
    ));
  });
});
