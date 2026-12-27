import { ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../../shared/components/Button';

// Chỉ nạp iframe từ nền tảng đã biết, không nhúng website tùy ý từ dữ liệu.
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com']);

/** Đọc liên kết công khai có giao thức web, bỏ dữ liệu không hợp lệ. */
function parseTrailerUrl(value: string | null) {
  // Không tạo nút khi server chưa cung cấp trailer.
  if (!value?.trim()) return null;
  try {
    // Dùng URL để kiểm tra hostname và giao thức tách biệt.
    const url = new URL(value.trim());
    // Chặn javascript:, data: và địa chỉ gắn thông tin đăng nhập.
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url : null;
  } catch {
    // Chuỗi chưa phải URL tuyệt đối không được đem ra làm liên kết.
    return null;
  }
}

/** Đọc mã video từ link YouTube phổ biến, không dùng trực tiếp URL làm iframe. */
function getYouTubeSource(url: URL) {
  // Tách đoạn đường dẫn để hỗ trợ link rút gọn, embed và shorts.
  const [, route, segment] = url.pathname.split('/');
  // Host phải khớp đầy đủ, không chấp nhận tên giả có hậu tố.
  const id = url.hostname === 'youtu.be'
    ? route
    : YOUTUBE_HOSTS.has(url.hostname)
      ? route === 'watch' ? url.searchParams.get('v') : route === 'embed' || route === 'shorts' ? segment : null
      : null;
  // Chỉ ghép mã video đúng định dạng vào URL trình phát cố định.
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? 'https://www.youtube-nocookie.com/embed/' + id : null;
}

/** Trailer thật: phát YouTube sau khi người dùng bấm, còn link web khác mở nguồn. */
export function MovieTrailer({ trailerUrl, title }: { trailerUrl: string | null; title: string }) {
  // Lưu đúng nguồn đã được kích hoạt để không tự phát sau khi đổi phim.
  const [playingSource, setPlayingSource] = useState<string>();
  // Xác thực URL trước khi đưa vào bất kỳ phần tử tương tác nào.
  const url = parseTrailerUrl(trailerUrl);
  // Không render khung trình phát rỗng.
  if (!url) return null;
  // Chỉ dùng iframe nếu lấy được ID rõ ràng.
  const youtubeSource = getYouTubeSource(url);
  // Đầu ra HTML cho URL gốc luôn dùng liên kết đã được phân tích.
  const originalUrl = url.href;
  // Giữ đường mở nguồn khi máy người dùng chặn iframe hoặc nhà phát hành cấm nhúng.
  return (
    <section aria-label="Trailer" className="mt-5 space-y-3">
      {youtubeSource && playingSource !== youtubeSource && (
        <Button variant="outline" leftIcon={<Play className="h-4 w-4" strokeWidth={1.75} />} onClick={() => setPlayingSource(youtubeSource)}>
          Xem trailer
        </Button>
      )}
      {/* Chỉ mở kết nối đến trình phát sau khi có thao tác chủ động. */}
      {youtubeSource && playingSource === youtubeSource && (
        <div data-surface="theater" className="overflow-hidden rounded-lg bg-theater-bg">
          <iframe title={'Trailer phim ' + title} src={youtubeSource} className="aspect-video w-full" allowFullScreen />
        </div>
      )}
      {/* Trailer không nhúng được vẫn có đường dẫn thật đến nguồn. */}
      {(!youtubeSource || playingSource === youtubeSource) && (
        <a href={originalUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">
          Mở trailer ở tab mới <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
