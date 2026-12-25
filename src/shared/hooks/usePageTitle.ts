import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Tên hệ thống đứng sau tên trang trên tab trình duyệt.
const SITE_NAME = 'CinePulse';
// Trang chủ dùng câu giới thiệu thay cho tiêu đề lớn trong trang.
const HOME_TITLE = `${SITE_NAME} — Đặt vé xem phim trực tuyến`;

/** Đặt tên tab trình duyệt theo tiêu đề lớn (h1) của trang đang mở, kể cả tên phim tải sau. */
export function usePageTitle(): void {
  // Đổi trang thì đọc lại tiêu đề.
  const { pathname } = useLocation();

  useEffect(() => {
    /** Đọc tiêu đề hiện có trên trang và ghi lên tab. */
    const update = () => {
      // Trang đang tải thì chưa có tiêu đề.
      const heading = document.querySelector('h1')?.textContent?.trim();
      // Chưa có tiêu đề hoặc đang ở trang chủ thì dùng tên chung.
      const title = heading && pathname !== '/' ? `${heading} | ${SITE_NAME}` : HOME_TITLE;
      // Chỉ ghi khi thật sự đổi.
      if (document.title !== title) document.title = title;
    };
    update();

    // Trang tải từng phần nên tiêu đề có thể xuất hiện sau, theo dõi để cập nhật đúng lúc.
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    // Ngừng theo dõi trang cũ khi chuyển trang.
    return () => observer.disconnect();
  }, [pathname]);
}
