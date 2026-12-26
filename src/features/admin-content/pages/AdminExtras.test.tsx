import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../core/api/httpClient';
import AdminAuditPage from '../../admin-audit/pages/AdminAuditPage';
import AdminReportsPage from '../../admin-reports/pages/AdminReportsPage';
import AdminReviewsPage from '../../admin-reviews/pages/AdminReviewsPage';
import AdminBannersPage from './AdminBannersPage';
import AdminNewsPage from './AdminNewsPage';

const page = (data: unknown[]) => ({ data: { success: true, data, pagination: { page: 1, pageSize: 10, totalItems: data.length, totalPages: 1 } } });
const ok = (data: unknown) => ({ data: { success: true, data } });

function show(element: React.ReactNode, url = '/admin') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[url]}>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

describe('Trang quản trị nội dung, đánh giá, nhật ký và báo cáo', () => {
  const get = vi.spyOn(httpClient, 'get');
  const put = vi.spyOn(httpClient, 'put');
  const post = vi.spyOn(httpClient, 'post');
  beforeEach(() => {
    get.mockReset();
    put.mockReset().mockResolvedValue(ok(null));
    post.mockReset().mockResolvedValue(ok({ id: 1 }));
  });

  it('hides a bad review', async () => {
    get.mockResolvedValue(page([{ id: 5, authorName: 'Lan', authorEmail: 'lan@example.com', movieId: 1, movieTitle: 'Phim A', rating: 1, comment: 'Xấu', isHidden: false, createdAt: '2026-12-01T10:00:00Z' }]));
    const user = show(<AdminReviewsPage />);
    await user.click(await screen.findByRole('button', { name: 'Ẩn đánh giá của Lan' }));
    expect(put).toHaveBeenCalledWith('/reviews/5/hidden', { isHidden: true });
  });

  it('checks a banner movie and link before saving it', async () => {
    get.mockImplementation(async (url) => {
      if (url === '/movies/get-all-movies') {
        return page([{ id: 7, name: 'Dune 3', posterUrl: 'https://img/dune.jpg', imageUrl: 'https://img/dune.jpg', genre: 'Viễn tưởng', durationMinutes: 150, ageRating: 'T13', status: 'NOW_SHOWING' }]);
      }
      return page([]);
    });
    const user = show(<AdminBannersPage />);
    await user.click(await screen.findByRole('button', { name: 'Thêm banner' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    expect(await dialog.findByText('Vui lòng chọn phim hiển thị trên banner.')).toBeInTheDocument();

    const movieSelect = await dialog.findByLabelText(/Bộ phim hiển thị/);
    await waitFor(() => expect(within(movieSelect).getByRole('option', { name: /Dune 3/ })).toBeInTheDocument());
    await user.selectOptions(movieSelect, '7');
    await user.type(dialog.getByLabelText(/Đường dẫn khi bấm/), 'javascript:alert(1)');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    expect(await dialog.findByText('Bắt đầu bằng / hoặc https://')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();

    await user.clear(dialog.getByLabelText(/Đường dẫn khi bấm/));
    await user.type(dialog.getByLabelText(/Nhãn nổi bật/), 'Bom tấn tuần này');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/banners', {
      movieId: 7,
      title: 'Bom tấn tuần này',
      linkUrl: null,
      sortOrder: 0,
      startDate: null,
      endDate: null,
      isActive: true,
      imageUrl: null,
    }));
  });

  it('saves a news draft without a cover image', async () => {
    get.mockResolvedValue(page([]));
    const user = show(<AdminNewsPage />);
    await user.click(await screen.findByRole('button', { name: 'Viết bài' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText(/Tiêu đề/), 'Tin mới');
    await user.type(dialog.getByLabelText('Tóm tắt'), 'Ngắn');
    await user.type(dialog.getByLabelText(/Nội dung/), 'Dài');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/news', { title: 'Tin mới', summary: 'Ngắn', content: 'Dài', isPublished: false, coverUrl: null }));
  });

  it('shows audit details in words, not raw field names', async () => {
    get.mockResolvedValue(page([{ id: 1, actorId: 1, actorName: 'Quản lý A', actorRole: 'ADMIN', area: 'USER', action: 'Khóa hoặc mở tài khoản', targetId: '12', details: { status: 'BLOCKED', fooBar: 'x' }, ipAddress: null, createdAt: '2026-12-01T10:00:00Z' }]));
    show(<AdminAuditPage />, '/admin/audit-logs?area=USER&startDate=2026-99-01');
    expect(await screen.findByText('Trạng thái: khóa')).toBeInTheDocument();
    expect(screen.queryByText(/fooBar/)).not.toBeInTheDocument();
    // Ngày sai trên địa chỉ không được gửi lên máy chủ.
    expect(get).toHaveBeenCalledWith('/audit-logs', expect.objectContaining({ params: { page: 1, pageSize: 20, area: 'USER' } }));
  });

  it('does not ask for a report with a wrong date range', async () => {
    get.mockResolvedValue(ok([]));
    show(<AdminReportsPage />, '/admin/reports?startDate=2026-12-20&endDate=2026-12-01');
    expect(await screen.findByText('Ngày bắt đầu không được sau ngày kết thúc.')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/statistics/sales-report', expect.anything());
  });
});
