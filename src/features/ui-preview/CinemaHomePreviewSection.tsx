import { Clock, Play, Star, Ticket } from 'lucide-react';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { PREVIEW_HERO_MOVIE, PREVIEW_MOVIES } from './previewData';

/**
 * Khối 2 của trang /ui-preview: Mô phỏng trực quan Trang chủ rạp chiếu phim trên nền Cinema Dark Mode
 * gồm Hero Banner 16:9 bất đối xứng và lưới Poster phim tỷ lệ 2:3 chuẩn rạp chiếu thực tế.
 *
 * @returns Section xem thử Trang chủ rạp phim
 */
export function CinemaHomePreviewSection() {
  // Render khu vực Trang chủ rạp phim trong bề mặt Cinema Dark Mode nhất quán
  return (
    <section
      id="cinema-home-section"
      data-surface="cinema"
      className="space-y-8 rounded-2xl border border-cinema-border bg-cinema-bg p-6 sm:p-8"
    >
      {/* Tiêu đề khối xem thử */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cinema-border pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-cinema-text">
            Mẫu Trang chủ rạp phim (Cinema Dark Mode)
          </h2>
          <p className="mt-1 text-sm text-cinema-secondary">
            Bố cục bất đối xứng tôn poster phim 2:3 và banner 16:9 trên nền
            Obsidian sâu, không dùng hiệu ứng phát sáng lòe loẹt.
          </p>
        </div>
        <Badge variant="neutral">Khách hàng · Public</Badge>
      </div>

      {/* Hero Banner 16:9 bất đối xứng với tối đa 4 thành phần văn bản và nút CTA nổi bật */}
      <div className="relative overflow-hidden rounded-xl border border-cinema-border bg-cinema-surface">
        {/* Ảnh nền phim nổi bật tỷ lệ chuẩn 16:9 với kích thước tường minh tránh giật bố cục */}
        <div className="relative aspect-[16/9] max-h-[460px] w-full overflow-hidden bg-cinema-elevated">
          <img
            src={PREVIEW_HERO_MOVIE.bannerUrl}
            alt={`Ảnh bìa phim ${PREVIEW_HERO_MOVIE.title}`}
            width={1280}
            height={720}
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
          {/* Lớp phủ tối chuyển hướng từ trái sang phải giúp chữ luôn đạt độ tương phản cao trên mọi khung hình */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-cinema-bg via-cinema-bg/85 to-cinema-bg/20"
          />
          {/* Lớp phủ tối nhẹ phía chân banner tách rõ phần nội dung với đáy thẻ */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-cinema-bg to-transparent"
          />

          {/* Nội dung Hero căn trái gọn gàng, tối đa 4 khối thông tin chính */}
          <div className="absolute inset-0 flex items-end p-6 sm:items-center sm:p-10">
            <div className="max-w-xl space-y-4">
              {/* Khối 1: Dòng thông số phim gọn với sao vàng Amber và phân loại độ tuổi */}
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand" size="sm">
                  {PREVIEW_HERO_MOVIE.ageRating}
                </Badge>
                <Badge variant="neutral" size="sm">
                  {PREVIEW_HERO_MOVIE.format}
                </Badge>
                <Badge
                  variant="vip"
                  size="sm"
                  leadingIcon={
                    <Star
                      className="h-3 w-3 fill-current"
                      strokeWidth={1.75}
                    />
                  }
                >
                  <span className="font-mono font-tabular">
                    {PREVIEW_HERO_MOVIE.rating.toFixed(1)}
                  </span>
                </Badge>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-cinema-secondary font-tabular">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  {PREVIEW_HERO_MOVIE.durationMinutes} phút
                </span>
              </div>

              {/* Khối 2: Tiêu đề phim rõ nét tối đa 2 dòng */}
              <h3 className="text-3xl font-bold tracking-tight text-cinema-text text-balance sm:text-4xl">
                {PREVIEW_HERO_MOVIE.title}
              </h3>

              {/* Khối 3: Mô tả ngắn gọn không quá 3 dòng */}
              <p className="line-clamp-3 text-sm leading-relaxed text-cinema-secondary sm:text-base">
                {PREVIEW_HERO_MOVIE.synopsis}
              </p>

              {/* Khối 4: 1 nút hành động chính Đỏ điện ảnh + 1 nút phụ xem trailer */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  leftIcon={<Ticket className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Đặt vé ngay
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  leftIcon={<Play className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Xem trailer
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lưới Poster phim đang chiếu chuẩn tỷ lệ 2:3 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-cinema-text">
            Phim đang chiếu
          </h3>
          <span className="text-xs font-medium text-cinema-muted">
            4 phim nổi bật hôm nay
          </span>
        </div>

        {/* Lưới CSS Grid responsive: 2 cột trên mobile, 4 cột trên desktop */}
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {PREVIEW_MOVIES.map((movie) => (
            <article
              key={movie.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-cinema-border bg-cinema-surface transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-cinema-border-strong"
            >
              {/* Khung ảnh Poster tỷ lệ 2:3 cố định chống nhảy layout */}
              <div className="relative aspect-[2/3] w-full overflow-hidden bg-cinema-elevated">
                <img
                  src={movie.posterUrl}
                  alt={`Poster phim ${movie.title}`}
                  width={400}
                  height={600}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {/* Nhãn phân loại độ tuổi góc trên trái */}
                <span className="absolute left-2.5 top-2.5">
                  <Badge
                    variant={movie.ageRating === 'P' ? 'success' : 'brand'}
                    size="sm"
                  >
                    {movie.ageRating}
                  </Badge>
                </span>
                {/* Điểm sao vàng Amber góc trên phải với nền tối bám tốt trên mọi poster */}
                <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-cinema-bg/85 px-2 py-1 font-mono text-xs font-semibold text-vip-text-dark backdrop-blur-sm font-tabular">
                  <Star
                    className="h-3 w-3 fill-current"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {movie.rating.toFixed(1)}
                </span>
              </div>

              {/* Thông tin tên phim, thể loại và nút mua vé nhanh */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-semibold text-cinema-text">
                    {movie.title}
                  </h4>
                  <p className="mt-1 truncate text-xs text-cinema-muted">
                    {movie.genre}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-cinema-secondary">
                    <span className="font-mono font-tabular">
                      {movie.durationMinutes} phút
                    </span>
                    <span>{movie.format}</span>
                  </div>
                </div>

                <Button variant="secondary" size="sm" isFullWidth>
                  Chọn suất chiếu
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
