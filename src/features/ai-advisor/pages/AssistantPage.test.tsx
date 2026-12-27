import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuth } from '../../../core/auth/useAuth';
import { AppApiError } from '../../../core/types/api.types';
import { AdvisorChatProvider } from '../hooks/AdvisorChatProvider';
import { askAdvisor, deleteSavedChat, fetchSavedChat } from '../services/aiAdvisorService';
import AssistantPage from './AssistantPage';

vi.mock('../../../core/auth/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../services/aiAdvisorService', () => ({
  askAdvisor: vi.fn(), fetchSavedChat: vi.fn(), deleteSavedChat: vi.fn(), MAX_MESSAGE_LENGTH: 500,
}));

const askMock = vi.mocked(askAdvisor);
const savedMock = vi.mocked(fetchSavedChat);
const deleteMock = vi.mocked(deleteSavedChat);

function setup(isAuthenticated = true) {
  vi.mocked(useAuth).mockReturnValue({
    user: isAuthenticated ? { id: 1, role: 'CUSTOMER' } : null,
    isAuthenticated,
  } as ReturnType<typeof useAuth>);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AdvisorChatProvider>
          <AssistantPage />
        </AdvisorChatProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('AssistantPage', () => {
  beforeEach(() => {
    askMock.mockReset();
    savedMock.mockReset().mockResolvedValue({ messages: [], expiresAt: null });
    deleteMock.mockReset().mockResolvedValue(null);
  });

  it('lets guests chat without signing in', async () => {
    askMock.mockResolvedValue({ reply: 'Chào bạn', suggestions: [] });
    const user = setup(false);

    await user.type(screen.getByRole('textbox'), 'Có phim gì?{Enter}');

    expect(await screen.findByText('Chào bạn')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
  });

  it('shows the answer with movie, price, seatsLeft, and seat links', async () => {
    askMock.mockResolvedValue({
      reply: 'Bạn thử phim này nhé',
      suggestions: [{
        movieId: 3, title: 'Phim Vui', posterUrl: null, reason: 'Nhẹ nhàng',
        showtimes: [{ showtimeId: 9, startTime: '2030-01-01T12:00:00Z', cinemaName: 'Rạp A', format: 'FORMAT_2D', price: 85000, seatsLeft: 32 }],
      }],
    });
    const user = setup();

    await user.type(await screen.findByRole('textbox'), 'Có phim hài không?{Enter}');

    expect(await screen.findByText('Bạn thử phim này nhé')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Phim Vui' })).toHaveAttribute('href', '/movies/3');
    expect(screen.getByRole('link', { name: /Rạp A/ })).toHaveAttribute('href', '/booking/seats?showtimeId=9');
    expect(screen.getByText(/Còn 32 ghế/)).toBeInTheDocument();
  });

  it('keeps the question and retries after an error', async () => {
    askMock.mockRejectedValueOnce(new AppApiError('Trợ lý đang bận', 503, 'AI_UNAVAILABLE'));
    askMock.mockResolvedValue({ reply: 'Đây rồi', suggestions: [] });
    const user = setup();

    await user.click(await screen.findByRole('button', { name: 'Sắp tới có phim mới nào?' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Trợ lý đang bận');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByText('Đây rồi')).toBeInTheDocument();
    expect(askMock).toHaveBeenLastCalledWith('Sắp tới có phim mới nào?', []);
  });

  it('restores the saved chat of a member and adds new answers after it', async () => {
    savedMock.mockResolvedValue({
      messages: [{ id: 40, role: 'user', content: 'Câu hỏi hôm qua', suggestions: [] }],
      expiresAt: '2030-01-01T00:00:00Z',
    });
    askMock.mockResolvedValue({ reply: 'Trả lời mới', suggestions: [] });
    const user = setup();

    expect(await screen.findByText('Câu hỏi hôm qua')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox'), 'Còn nữa không?{Enter}');

    expect(await screen.findByText('Trả lời mới')).toBeInTheDocument();
    expect(screen.getByText('Câu hỏi hôm qua')).toBeInTheDocument();
  });

  it('asks before clearing and keeps the chat when the server refuses', async () => {
    savedMock.mockResolvedValue({
      messages: [{ id: 1, role: 'user', content: 'Câu cũ', suggestions: [] }], expiresAt: null,
    });
    deleteMock.mockRejectedValueOnce(new AppApiError('Mất kết nối', 0, 'NETWORK_ERROR'));
    const user = setup();

    await user.click(await screen.findByRole('button', { name: 'Xóa cuộc trò chuyện' }));
    expect(deleteMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    expect(await screen.findByText('Mất kết nối')).toBeInTheDocument();
    expect(screen.getByText('Câu cũ')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xóa' }));
    await waitFor(() => expect(screen.queryByText('Câu cũ')).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('never loads a saved chat for guests', () => {
    setup(false);
    expect(savedMock).not.toHaveBeenCalled();
  });
});
