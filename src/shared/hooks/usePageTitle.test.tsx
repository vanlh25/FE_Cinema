import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it } from 'vitest';
import { usePageTitle } from './usePageTitle';

/** Hai trang tối thiểu để kiểm tra tên tab khi chuyển trang. */
function Site() {
  usePageTitle();
  return (
    <Routes>
      <Route path="/" element={<><h1>Tối nay xem gì?</h1><Link to="/faq">Hỏi đáp</Link></>} />
      <Route path="/faq" element={<h1>Câu hỏi thường gặp</h1>} />
    </Routes>
  );
}

it('đổi tên tab theo tiêu đề của trang', async () => {
  render(<MemoryRouter><Site /></MemoryRouter>);
  expect(document.title).toBe('CinePulse — Đặt vé xem phim trực tuyến');
  await userEvent.click(screen.getByRole('link', { name: 'Hỏi đáp' }));
  await waitFor(() => expect(document.title).toBe('Câu hỏi thường gặp | CinePulse'));
});
