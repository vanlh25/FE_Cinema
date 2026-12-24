import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../../../app/router';
import {
  AuthContext,
  type IAuthContextValue,
} from '../../../core/auth/authContextInstance';
import * as publicCinemasService from '../services/publicCinemasService';

vi.mock('../services/publicCinemasService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/publicCinemasService')>();
  return {
    ...actual,
    fetchPublicCinemasDirectory: vi.fn(),
    fetchCinemaCities: vi.fn(),
  };
});

const fetchCinemasMock = vi.mocked(publicCinemasService.fetchPublicCinemasDirectory);

function UrlProbe() {
  const { pathname, search } = useLocation();
  return <output aria-label="URL hiện tại">{pathname + search}</output>;
}

function renderCinemasPage(url = '/cinemas') {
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
          <UrlProbe />
        </MemoryRouter>
      </AuthContext>
    </QueryClientProvider>,
  );

  return userEvent.setup();
}

describe('CinemasPage (/cinemas)', () => {
  beforeEach(() => {
    fetchCinemasMock.mockReset();
    vi.mocked(publicCinemasService.fetchCinemaCities).mockResolvedValue(['Hà Nội', 'TP. Hồ Chí Minh']);
  });

  it('hiển thị danh sách cụm rạp thật, đồng bộ tìm kiếm lên URL và gắn link Xem lịch chiếu đúng rạp đang hoạt động', async () => {
    fetchCinemasMock.mockResolvedValue({
      cinemas: [
        {
          id: 5,
          name: 'CinePulse Quận 1',
          address: '123 Nguyễn Huệ, Quận 1, TP.HCM',
          phone: '02838221234',
          email: 'q1@cinepulse.vn',
          status: 'ACTIVE',
        },
        {
          id: 8,
          name: 'CinePulse Thủ Đức',
          address: '88 Võ Văn Ngân, TP. Thủ Đức',
          phone: null,
          email: null,
          status: 'MAINTENANCE',
        },
      ],
      pagination: { page: 1, pageSize: 9, totalItems: 2, totalPages: 1 },
    });

    const user = renderCinemasPage();

    expect(await screen.findByText('CinePulse Quận 1')).toBeInTheDocument();
    expect(screen.getByText('CinePulse Thủ Đức')).toBeInTheDocument();

    const scheduleLink = screen.getByRole('link', { name: 'Xem lịch chiếu' });
    expect(scheduleLink).toHaveAttribute('href', '/showtimes?cinemaId=5');
    expect(
      screen.getByText('Cụm rạp tạm thời chưa mở bán vé trực tuyến'),
    ).toBeInTheDocument();

    // Tìm theo tên rạp và kiểm tra tham số được đồng bộ lên URL.
    await user.type(screen.getByLabelText('Tên cụm rạp'), 'Quận 1');
    await user.click(screen.getByRole('button', { name: 'Tìm rạp' }));
    await waitFor(() => {
      expect(screen.getByLabelText('URL hiện tại')).toHaveTextContent('name=Qu%E1%BA%ADn+1');
    });

    // Tỉnh thành áp dụng ngay và giữ tên rạp đang tìm.
    await user.selectOptions(screen.getByLabelText('Tỉnh thành'), 'Hà Nội');
    await waitFor(() => expect(fetchCinemasMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'Quận 1', city: 'Hà Nội' }), expect.any(AbortSignal),
    ));

    // Bản đồ chỉ tải khi mở; đường dẫn chỉ đường mang địa chỉ rạp.
    expect(document.querySelector('iframe')).toBeNull();
    expect(await screen.findByRole('link', { name: 'Chỉ đường tới CinePulse Thủ Đức' })).toHaveAttribute('href', expect.stringContaining('google.com/maps/dir'));
    await user.click(screen.getByRole('button', { name: 'Xem bản đồ CinePulse Quận 1' }));
    expect(screen.getByTitle('Bản đồ CinePulse Quận 1')).toHaveAttribute('src', expect.stringContaining('output=embed'));
  });
});
