import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { resizeImage } from '../../../shared/utils/imageUrl';

/** Ảnh rạp; chưa có hoặc tải lỗi thì hiện khung trống cùng kích thước. */
export function CinemaPhoto({ name, imageUrl }: { name: string; imageUrl: string | null | undefined }) {
  // Nhớ địa chỉ lỗi để ảnh mới vẫn được thử tải.
  const [failedUrl, setFailedUrl] = useState<string>();
  return (
    <div className="aspect-video overflow-hidden bg-app-subtle">
      {imageUrl && imageUrl !== failedUrl ? (
        <img src={resizeImage(imageUrl, 800)} alt={'Ảnh rạp ' + name} loading="lazy" onError={() => setFailedUrl(imageUrl)} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center text-app-muted">
          <Building2 className="h-10 w-10" strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Rạp chưa có ảnh</span>
        </div>
      )}
    </div>
  );
}
