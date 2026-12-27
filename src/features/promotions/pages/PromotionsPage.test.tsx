import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import * as publicPromotionsService from '../services/publicPromotionsService';

vi.mock('../services/publicPromotionsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/publicPromotionsService')>();
  return {
    ...actual,
    fetchPublicPromotions: vi.fn(),
  };
});

const fetchPromotionsMock = vi.mocked(publicPromotionsService.fetchPublicPromotions);

function renderPromotionsPage(url = '/promotions') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: IAuthContextValue = {
    user: null,
    isAuthenticated: false,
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
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );

  return userEvent.setup();
}

describe('PromotionsPage (/promotions)', () => {
  beforeEach(() => {
    fetchPromotionsMock.mockReset();
  });

  it('hiển thị mã ưu đãi đang áp dụng, hỗ trợ sao chép mã và dẫn đúng sang trang phim hoặc lịch chiếu', async () => {
    fetchPromotionsMock.mockResolvedValue({
      promotions: [
        {
          id: 11,
          code: 'WEEKEND20',
          description: 'Giảm 20% vé cuối tuần toàn hệ thống',
          discountType: 'PERCENTAGE',
          discountValue: 20,
          startDate: '2026-12-01',
          endDate: '2026-12-31',
          movieId: null,
          movie: null,
          remainingUsage: 42,
        },
        {
          id: 12,
          code: 'DIADAO30K',
          description: 'Ưu đãi đặc biệt phim Địa Đạo',
          discountType: 'FIXED_AMOUNT',
          discountValue: 30000,
          startDate: '2026-12-10',
          endDate: '2026-12-25',
          movieId: 9,
          movie: { id: 9, title: 'Địa Đạo', posterUrl: null },
          remainingUsage: null,
        },
      ],
      pagination: { page: 1, pageSize: 9, totalItems: 2, totalPages: 1 },
    });

    const user = renderPromotionsPage();
    const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText');

    expect(await screen.findByText('WEEKEND20')).toBeInTheDocument();
    expect(screen.getByText('Còn 42 lượt')).toBeInTheDocument();
    expect(screen.getByText('DIADAO30K')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem lịch chiếu phim này' })).toHaveAttribute(
      'href',
      '/movies/9',
    );
    expect(screen.getByRole('link', { name: 'Đặt vé áp mã ngay' })).toHaveAttribute(
      'href',
      '/showtimes',
    );

    const copyButtons = screen.getAllByRole('button', { name: 'Sao chép mã' });
    await user.click(copyButtons[0]!);
    expect(writeTextSpy).toHaveBeenCalledWith('WEEKEND20');
    expect(await screen.findByText('Đã sao chép')).toBeInTheDocument();
  });

  it('hiển thị trạng thái rỗng kèm nút chuyển tới trang phim khi chưa có ưu đãi', async () => {
    fetchPromotionsMock.mockResolvedValue({
      promotions: [],
      pagination: { page: 1, pageSize: 9, totalItems: 0, totalPages: 0 },
    });

    renderPromotionsPage();

    expect(
      await screen.findByText('Hiện chưa có chương trình ưu đãi nào đang mở'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Khám phá phim đang chiếu' })).toHaveAttribute(
      'href',
      '/movies',
    );
  });
});
