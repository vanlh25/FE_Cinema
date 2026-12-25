import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../../core/auth/useAuth';
import { loadMovieReviews, loadMyReview, saveMyReview } from '../services/reviewsApi';
import { MovieReviewsSection } from './MovieReviewsSection';

vi.mock('../../../core/auth/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../services/reviewsApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/reviewsApi')>()),
  loadMovieReviews: vi.fn(),
  loadMyReview: vi.fn(),
  saveMyReview: vi.fn(),
}));

function setup(isSignedIn = true) {
  vi.mocked(useAuth).mockReturnValue({ user: isSignedIn ? { id: 1 } : null } as ReturnType<typeof useAuth>);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MovieReviewsSection movieId={3} />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('MovieReviewsSection', () => {
  beforeEach(() => {
    vi.mocked(loadMovieReviews).mockReset().mockResolvedValue({
      ratingAverage: 4.5, ratingCount: 2,
      distribution: [5, 4, 3, 2, 1].map((rating) => ({ rating, count: rating >= 4 ? 1 : 0 })),
      items: [{ id: 1, authorName: 'Lan', rating: 5, comment: '<b>Hay</b>', createdAt: '2026-12-01T10:00:00Z' }],
      pagination: { page: 1, pageSize: 5, totalItems: 1, totalPages: 1 },
    });
    vi.mocked(loadMyReview).mockReset().mockResolvedValue({ canReview: true, review: null });
    vi.mocked(saveMyReview).mockReset().mockResolvedValue(null);
  });

  it('shows the score to guests and never runs HTML in comments', async () => {
    setup(false);
    expect(await screen.findByText('4,5')).toBeInTheDocument();
    expect(screen.getByText('<b>Hay</b>')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Đánh giá của bạn' })).not.toBeInTheDocument();
    expect(loadMyReview).not.toHaveBeenCalled();
  });

  it('explains why a customer who has not watched the movie cannot review', async () => {
    vi.mocked(loadMyReview).mockResolvedValue({ canReview: false, review: null });
    setup();
    expect(await screen.findByText('Bạn đánh giá được sau khi xem phim này tại rạp.')).toBeInTheDocument();
  });

  it('needs a star before sending', async () => {
    const user = setup();
    await user.type(await screen.findByRole('textbox'), 'Tuyệt');
    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chọn số sao');
    expect(saveMyReview).not.toHaveBeenCalled();

    await user.click(screen.getByRole('radio', { name: '4 sao' }));
    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));
    await waitFor(() => expect(saveMyReview).toHaveBeenCalledWith(3, { rating: 4, comment: 'Tuyệt' }));
  });
});
