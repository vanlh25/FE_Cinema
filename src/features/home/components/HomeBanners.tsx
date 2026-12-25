import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { loadBanners, type Banner } from '../../news/services/newsApi';
import { resizeImage } from '../../../shared/utils/imageUrl';

/** Ảnh banner, bọc trong liên kết khi quản lý có đặt đường dẫn. */
function BannerImage({ banner }: { banner: Banner }) {
  const image = <img src={resizeImage(banner.imageUrl, 1600)} alt={banner.title} className="aspect-[3/1] w-full rounded-xl object-cover" />;
  const linkClass = 'block rounded-xl focus-visible:outline-brand';
  if (!banner.linkUrl) return image;
  // Trang trong web chuyển không tải lại; địa chỉ ngoài mở tab mới.
  return banner.linkUrl.startsWith('/')
    ? <Link to={banner.linkUrl} className={linkClass}>{image}</Link>
    : <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>{image}</a>;
}

/** Dải banner của rạp ở trang chủ; vuốt ngang trên điện thoại, không tự chạy. */
export function HomeBanners() {
  const listRef = useRef<HTMLUListElement>(null);
  const banners = useQuery({ queryKey: ['home-banners'], queryFn: ({ signal }) => loadBanners(signal) });
  // Banner là phần phụ: đang tải, lỗi hoặc chưa có thì trang chủ vẫn hiện bình thường.
  if (!banners.data?.length) return null;
  const move = (direction: 1 | -1) => {
    const list = listRef.current;
    // Mỗi lần bấm đi đúng một khung nhìn.
    list?.scrollBy({ left: direction * list.clientWidth, behavior: 'smooth' });
  };
  const arrowClass = 'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-app-border-strong bg-app-surface hover:bg-app-subtle focus-visible:outline-brand';
  return (
    <section aria-label="Chương trình của rạp" className="pt-8 sm:pt-10">
      <ul ref={listRef} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto">
        {banners.data.map((banner) => (
          <li key={banner.id} className="w-full shrink-0 snap-start"><BannerImage banner={banner} /></li>
        ))}
      </ul>
      {banners.data.length > 1 && (
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" aria-label="Banner trước" onClick={() => move(-1)} className={arrowClass}><ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
          <button type="button" aria-label="Banner sau" onClick={() => move(1)} className={arrowClass}><ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
        </div>
      )}
    </section>
  );
}
