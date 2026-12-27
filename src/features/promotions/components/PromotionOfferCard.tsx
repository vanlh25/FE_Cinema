import { Calendar, Check, Copy, Film, Tag, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCurrencyVnd } from '../../../core/utils/formatters';
import { describePromotionConditions } from '../../../shared/utils/promotionConditions';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import {
  formatPromotionDate,
  type PublicPromotionItem,
} from '../services/publicPromotionsService';

// Khai báo props cho thẻ hiển thị một chương trình ưu đãi công khai.
interface PromotionOfferCardProps {
  promotion: PublicPromotionItem;
}

/**
 * Thẻ ưu đãi / voucher công khai cho phép khách sao chép mã giảm giá một chạm
 * và đi thẳng tới trang phim hoặc lịch chiếu để áp dụng lúc đặt vé.
 */
export function PromotionOfferCard({ promotion }: PromotionOfferCardProps) {
  // Cờ trạng thái phản hồi sau khi người dùng sao chép mã giảm giá.
  const [isCopied, setIsCopied] = useState(false);

  // Tự đặt lại nhãn nút sao chép sau 2 giây và dọn timer khi component unmount.
  useEffect(() => {
    if (!isCopied) return;
    const timer = window.setTimeout(() => setIsCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [isCopied]);

  // Định dạng giá trị giảm giá rõ ràng theo loại phần trăm hoặc số tiền cố định.
  const discountLabel =
    promotion.discountType === 'PERCENTAGE'
      ? `Giảm ${promotion.discountValue}%`
      : `Giảm ${formatCurrencyVnd(promotion.discountValue)}`;

  // Điều kiện hiện ngay trên thẻ để khách không bị từ chối bất ngờ lúc đặt.
  const conditions = describePromotionConditions(promotion, promotion.cinemaNames);

  // Xác định đường dẫn đặt vé trực tiếp theo phạm vi áp dụng của mã ưu đãi.
  const bookingTargetHref = promotion.movie ? `/movies/${promotion.movie.id}` : '/showtimes';

  // Sao chép mã ưu đãi vào clipboard trình duyệt kèm xử lý an toàn khi bị chặn quyền.
  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(promotion.code);
      setIsCopied(true);
    } catch {
      // Bỏ qua im lặng nếu trình duyệt không hỗ trợ Clipboard API trong ngữ cảnh hiện tại.
      setIsCopied(false);
    }
  };

  // Render thẻ voucher theo phong cách Light-First, khóa điểm nhấn Đỏ Điện Ảnh.
  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-app-border bg-app-surface p-5">
      <div className="space-y-3">
        {/* Hàng nhãn mức giảm giá và số lượt còn lại (nếu có giới hạn) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="brand" size="md" className="font-mono font-tabular">
            {discountLabel}
          </Badge>
          {promotion.remainingUsage !== null && (
            <Badge variant="warning" size="sm" className="font-mono font-tabular">
              Còn {promotion.remainingUsage} lượt
            </Badge>
          )}
        </div>

        {/* Mô tả ngắn gọn điều kiện và nội dung ưu đãi */}
        <div className="space-y-1.5">
          <h2 className="text-base font-bold leading-snug text-app-text">
            {promotion.description?.trim() || `Ưu đãi ${discountLabel} khi đặt vé trực tuyến`}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-app-secondary">
            <span className="inline-flex items-center gap-1.5 font-mono font-tabular">
              <Calendar className="h-3.5 w-3.5 text-app-muted" strokeWidth={1.75} aria-hidden="true" />
              {formatPromotionDate(promotion.startDate)} – {formatPromotionDate(promotion.endDate)}
            </span>

            {promotion.movie ? (
              <Link
                to={`/movies/${promotion.movie.id}`}
                className="inline-flex items-center gap-1.5 font-medium text-brand-text-light hover:underline"
              >
                <Film className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Chỉ áp dụng: {promotion.movie.title}</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-app-muted" strokeWidth={1.75} aria-hidden="true" />
                <span>Áp dụng mọi phim đang chiếu</span>
              </span>
            )}
          </div>
          {conditions.length > 0 && (
            <ul aria-label="Điều kiện áp dụng" className="space-y-0.5 text-xs text-app-secondary">
              {conditions.map((line) => <li key={line} className="break-words">{line}</li>)}
            </ul>
          )}
        </div>
      </div>

      {/* Khu vực mã giảm giá dạng monospace + nút sao chép và CTA đặt vé */}
      <div className="space-y-3 border-t border-app-border pt-4">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-app-border-strong bg-app-bg px-3 py-2">
          <span className="font-mono text-sm font-semibold tracking-wide text-app-text select-all">
            {promotion.code}
          </span>
          <Button
            type="button"
            variant={isCopied ? 'secondary' : 'outline'}
            size="sm"
            leftIcon={
              isCopied ? (
                <Check className="h-3.5 w-3.5 text-surface-success-text" strokeWidth={1.75} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              )
            }
            onClick={() => void handleCopyCode()}
          >
            {isCopied ? 'Đã sao chép' : 'Sao chép mã'}
          </Button>
        </div>

        <Link
          to={bookingTargetHref}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Ticket className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{promotion.movie ? 'Xem lịch chiếu phim này' : 'Đặt vé áp mã ngay'}</span>
        </Link>
      </div>
    </article>
  );
}
