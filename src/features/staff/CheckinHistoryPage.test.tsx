import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import CheckinHistoryPage from './CheckinHistoryPage';
import { loadCheckins } from './staffApi';

vi.mock('./staffApi', () => ({ loadCheckins: vi.fn() }));

function CurrentUrl() {
  const location = useLocation();
  return <output>{location.search}</output>;
}

it('đọc bộ lọc từ URL và gửi thay đổi tới máy chủ từ trang đầu', async () => {
  vi.mocked(loadCheckins).mockResolvedValue({
    summary: { totalTickets: 0, checkedInCount: 0, pendingCount: 0 },
    items: [],
    pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
  });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={['/staff/history?showtimeId=42&page=2']}><CheckinHistoryPage /><CurrentUrl /></MemoryRouter></QueryClientProvider>);
  expect(screen.getByLabelText('Mã suất chiếu')).toHaveValue(42);
  await screen.findByText('Không tìm thấy vé phù hợp.');
  fireEvent.change(screen.getByLabelText('Trạng thái'), { target: { value: 'true' } });
  await waitFor(() => expect(screen.getByText('?showtimeId=42&isCheckedIn=true')).toBeInTheDocument());
  await waitFor(() => expect(vi.mocked(loadCheckins).mock.calls.some(([params]) => params.get('isCheckedIn') === 'true' && !params.has('page'))).toBe(true));
});
