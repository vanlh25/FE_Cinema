import {
  BRAND_ACCENT_SWATCHES,
  CINEMA_DARK_SWATCHES,
  OPS_LIGHT_SWATCHES,
  type IColorSwatchItem,
} from './previewData';

// Component nội bộ hiển thị 1 hàng thẻ màu có ô xem trước, tên token và mã hex
function ColorSwatchRow({
  title,
  items,
}: {
  title: string;
  items: readonly IColorSwatchItem[];
}) {
  // Render tiêu đề nhóm màu và lưới thẻ màu đáp ứng đa màn hình
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-cinema-text">{title}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <div
            key={item.cssVar}
            className="overflow-hidden rounded-xl border border-cinema-border bg-cinema-surface"
          >
            {/* Ô màu lớn mô phỏng trực tiếp màu thật của token */}
            <div
              className={`h-14 w-full border-b border-cinema-border ${item.previewBgClass}`}
            />
            {/* Thông tin tên, mã hex monospace và mục đích sử dụng */}
            <div className="p-2.5">
              <p className="truncate text-xs font-semibold text-cinema-text">
                {item.name}
              </p>
              <p className="mt-0.5 font-mono text-[11px] font-medium text-brand-text-dark font-tabular">
                {item.hex}
              </p>
              <p className="mt-1 truncate text-[11px] text-cinema-muted">
                {item.usage}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Bảng trưng bày trực quan 3 nhóm màu cốt lõi của Design System cùng kiểu chữ Be Vietnam Pro & JetBrains Mono.
 * Tách riêng khỏi TokensShowcaseSection để giữ kích thước component gọn gàng dưới 250 dòng code thực.
 *
 * @returns Khối bảng màu & Typography tiếng Việt
 */
export function ColorAndTypeShowcase() {
  // Render lần lượt 3 nhóm màu chuẩn và 2 thẻ trình diễn Typography
  return (
    <div className="space-y-6">
      <ColorSwatchRow
        title="Khu vực Khách hàng — Cinema Dark Mode (Obsidian trung tính)"
        items={CINEMA_DARK_SWATCHES}
      />
      <ColorSwatchRow
        title="Khu vực Staff & Admin — Clean Light Mode"
        items={OPS_LIGHT_SWATCHES}
      />
      <ColorSwatchRow
        title="Màu nhấn thương hiệu & Vàng VIP dùng chung"
        items={BRAND_ACCENT_SWATCHES}
      />

      {/* Trình diễn Typography tiếng Việt và số liệu thẳng hàng tabular-nums */}
      <div className="grid gap-6 border-t border-cinema-border pt-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-cinema-border bg-cinema-surface p-5">
          <h3 className="text-sm font-semibold text-cinema-text">
            Kiểu chữ chính — Be Vietnam Pro (tự host, dấu tiếng Việt sắc nét)
          </h3>
          <p className="text-3xl font-bold tracking-tight text-cinema-text text-balance">
            Đặt vé xem phim trực tuyến nhanh trong 30 giây
          </p>
          <p className="text-lg font-semibold text-cinema-text">
            Lịch chiếu hôm nay · Thứ Năm, 17/12/2026
          </p>
          <p className="text-sm leading-relaxed text-cinema-secondary">
            Chọn suất chiếu, giữ ghế theo thời gian thực và nhận mã QR soát vé
            ngay qua email mà không cần in vé giấy tại quầy.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-cinema-border bg-cinema-surface p-5">
          <h3 className="text-sm font-semibold text-cinema-text">
            Dữ liệu kỹ thuật — JetBrains Mono (tabular-nums)
          </h3>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-lg border border-cinema-border bg-cinema-elevated p-3">
              <p className="text-xs text-cinema-muted">Giờ chiếu</p>
              <p className="mt-1 font-mono text-xl font-semibold text-cinema-text font-tabular">
                20:15
              </p>
            </div>
            <div className="rounded-lg border border-cinema-border bg-cinema-elevated p-3">
              <p className="text-xs text-cinema-muted">Giữ ghế còn lại</p>
              <p className="mt-1 font-mono text-xl font-semibold text-brand-text-dark font-tabular">
                09:48
              </p>
            </div>
            <div className="rounded-lg border border-cinema-border bg-cinema-elevated p-3">
              <p className="text-xs text-cinema-muted">Mã ghế</p>
              <p className="mt-1 font-mono text-base font-semibold text-vip-text-dark font-tabular">
                D05 · D06 · F02
              </p>
            </div>
            <div className="rounded-lg border border-cinema-border bg-cinema-elevated p-3">
              <p className="text-xs text-cinema-muted">Tổng thanh toán</p>
              <p className="mt-1 font-mono text-base font-semibold text-cinema-text font-tabular">
                430.000 ₫
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
