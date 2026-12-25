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

  it('checks a banner before saving it', async () => {
    get.mockResolvedValue(page([]));
    const user = show(<AdminBannersPage />);
    await user.click(await screen.findByRole('button', { name: 'Thêm banner' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText(/Tiêu đề/), 'Tết');
    await user.type(dialog.getByLabelText('Đường dẫn khi bấm'), 'javascript:alert(1)');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    expect(await dialog.findByText('Bắt đầu bằng / hoặc https://')).toBeInTheDocument();
    await user.clear(dialog.getByLabelText('Đường dẫn khi bấm'));
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    expect(await dialog.findByText('Chọn ảnh cho banner.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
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
