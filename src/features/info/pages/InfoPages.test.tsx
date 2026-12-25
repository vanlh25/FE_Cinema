import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../app/App';
import { httpClient } from '../../../core/api/httpClient';

/** Mở trang bằng router thật của ứng dụng. */
function openPage(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

describe('Trang thông tin', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['/terms', 'Điều khoản sử dụng'],
    ['/ticket-policy', 'Chính sách vé và hoàn tiền'],
    ['/privacy', 'Chính sách bảo mật'],
    ['/faq', 'Câu hỏi thường gặp'],
  ])('%s mở được và chân trang dẫn tới đủ các trang', async (path, title) => {
    openPage(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    for (const href of ['/terms', '/ticket-policy', '/privacy', '/faq', '/contact']) {
      expect(document.querySelector(`footer a[href="${href}"]`)).not.toBeNull();
    }
    expect(screen.getByText(/không phải rạp chiếu phim đang kinh doanh/)).toBeInTheDocument();
  });

  it('liên hệ hiện số và email của rạp đang hoạt động', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: {
        success: true,
        data: [
          { id: 1, name: 'Rạp A', address: '1 Đường A', phone: '02811112222', email: 'a@example.test', status: 'ACTIVE' },
          { id: 2, name: 'Rạp B', address: '2 Đường B', phone: '02833334444', email: null, status: 'MAINTENANCE' },
        ],
        pagination: { totalPages: 1 },
      },
    });
    openPage('/contact');
    expect(await screen.findByRole('link', { name: '02811112222' })).toHaveAttribute('href', 'tel:02811112222');
    expect(screen.getByRole('link', { name: 'a@example.test' })).toHaveAttribute('href', 'mailto:a@example.test');
    expect(screen.queryByText('Rạp B')).not.toBeInTheDocument();
  });
});
