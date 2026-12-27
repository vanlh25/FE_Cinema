import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../../core/auth/useAuth';
import { loadFavoriteIds, setFavorite } from '../services/favoritesApi';
import { FavoriteButton } from './FavoriteButton';

vi.mock('../../../core/auth/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../services/favoritesApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/favoritesApi')>()),
  loadFavoriteIds: vi.fn(),
  setFavorite: vi.fn(),
}));

function setup(isSignedIn = true) {
  vi.mocked(useAuth).mockReturnValue({ user: isSignedIn ? { id: 1 } : null } as ReturnType<typeof useAuth>);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/movies']}>
        <Routes>
          <Route path="/movies" element={<FavoriteButton movieId={7} title="Phim Vui" />} />
          <Route path="/login" element={<p>Trang đăng nhập</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('FavoriteButton', () => {
  beforeEach(() => {
    vi.mocked(loadFavoriteIds).mockReset().mockResolvedValue([]);
    vi.mocked(setFavorite).mockReset().mockResolvedValue(null);
  });

  it('sends guests to sign in', async () => {
    const user = setup(false);
    await user.click(screen.getByRole('button', { name: 'Thích phim Phim Vui' }));
    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
    expect(setFavorite).not.toHaveBeenCalled();
  });

  it('goes back to the old state when saving fails', async () => {
    vi.mocked(setFavorite).mockRejectedValue(new Error('hỏng'));
    const user = setup();
    const button = screen.getByRole('button', { name: 'Thích phim Phim Vui' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(setFavorite).toHaveBeenCalledWith(7, true);
    // Sau khi lỗi, danh sách được tải lại từ máy chủ nên nút trở về như cũ.
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));
    expect(loadFavoriteIds).toHaveBeenCalledTimes(2);
  });
});
