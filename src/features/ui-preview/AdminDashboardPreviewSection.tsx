import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn, formatCurrencyVnd } from '../../core/utils/formatters';
import { Badge, type BadgeVariant } from '../../shared/components/Badge';
import { EmptyState } from '../../shared/components/EmptyState';
import { Input } from '../../shared/components/Input';
import { AdminPreviewSidebar } from './AdminPreviewSidebar';
import {
  PREVIEW_ADMIN_KPIS,
  PREVIEW_ADMIN_ORDERS,
  type IPreviewAdminOrder,
} from './previewData';

// Các tùy chọn lọc trạng thái đơn hàng trong bảng mẫu Admin
type OrderStatusFilter = 'ALL' | IPreviewAdminOrder['status'];

// Nhãn và biến thể Badge cho từng trạng thái đơn đặt vé
const ORDER_STATUS_META: Record<
  IPreviewAdminOrder['status'],
  { label: string; variant: BadgeVariant }
> = {
  PAID: { label: 'Đã thanh toán', variant: 'success' },
  PENDING: { label: 'Chờ thanh toán', variant: 'warning' },
  CANCELLED: { label: 'Đã hủy', variant: 'danger' },
};

// Danh sách nút lọc nhanh theo trạng thái
const ORDER_FILTER_TABS: readonly { value: OrderStatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'PENDING', label: 'Chờ thanh toán' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

/**
 * Khối 4 của trang /ui-preview: Mô phỏng trực quan khu vực Quản trị viên trên nền Clean Light Mode
 * (tách biệt hẳn với Cinema Dark Mode bằng data-surface="ops"), gồm sidebar gọn, 4 thẻ KPI
 * và bảng đơn đặt vé có tìm kiếm + lọc trạng thái tương tác thật.
 *
 * @returns Section xem thử Admin Dashboard chuẩn Linear/Stripe
 */
export function AdminDashboardPreviewSection() {
  // Từ khóa tìm kiếm theo mã đơn, tên khách hoặc tên phim
  const [searchTerm, setSearchTerm] = useState<string>('');
  // Bộ lọc trạng thái đơn đang kích hoạt
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('ALL');

  // Lọc danh sách đơn đặt vé theo từ khóa và trạng thái bằng useMemo
  const filteredOrders = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    return PREVIEW_ADMIN_ORDERS.filter((order) => {
      // Kiểm tra điều kiện trạng thái trước
      if (statusFilter !== 'ALL' && order.status !== statusFilter) {
        return false;
      }
      // Nếu không nhập từ khóa thì giữ lại toàn bộ bản ghi hợp trạng thái
      if (normalizedQuery.length === 0) {
        return true;
      }
      // So khớp trên mã đơn, tên khách hàng hoặc tên phim
      return (
        order.bookingCode.toLowerCase().includes(normalizedQuery) ||
        order.customerName.toLowerCase().includes(normalizedQuery) ||
        order.movieTitle.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [searchTerm, statusFilter]);

  // Render khối Admin Dashboard độc lập trong ngữ cảnh Clean Light Mode (data-surface="ops")
  return (
    <section
      id="admin-dashboard-section"
      data-surface="ops"
      className="overflow-hidden rounded-2xl border border-admin-border bg-admin-bg text-admin-text shadow-admin-card"
    >
      {/* Thanh tiêu đề giới thiệu khung Admin Light Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-border bg-admin-surface px-6 py-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-admin-text">
            Mẫu Admin Dashboard (Clean Light Mode)
          </h2>
          <p className="mt-0.5 text-sm text-admin-secondary">
            Bề mặt sáng độ tương phản cao, giữ nguyên màu nhấn Đỏ điện ảnh duy
            nhất giúp đọc bảng số liệu và soát vé nhanh không mỏi mắt.
          </p>
        </div>
        <Badge variant="brand">Staff &amp; Admin · Light Mode</Badge>
      </div>

      {/* Khung ứng dụng Admin thu nhỏ gồm Sidebar bên trái và Nội dung thống kê bên phải */}
      <div className="grid lg:grid-cols-[224px_minmax(0,1fr)]">
        {/* Sidebar quản trị tách gọn sang AdminPreviewSidebar */}
        <AdminPreviewSidebar />

        {/* Không gian nội dung chính: 4 thẻ KPI + bảng đơn đặt vé có bộ lọc */}
        <div className="min-w-0 space-y-6 p-5 sm:p-6">
          {/* Lưới 4 thẻ KPI gọn gàng, số liệu dùng JetBrains Mono tabular-nums */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {PREVIEW_ADMIN_KPIS.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-admin-border bg-admin-surface p-4 shadow-admin-card"
              >
                <p className="text-xs font-medium text-admin-secondary">
                  {kpi.label}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-admin-text font-tabular">
                  {kpi.value}
                </p>
                <div className="mt-2.5">
                  <Badge variant={kpi.tone} size="sm">
                    {kpi.delta}
                  </Badge>
                </div>
              </div>
            ))}
          </div>

          {/* Bảng đơn đặt vé gần đây kèm ô tìm kiếm và bộ lọc trạng thái */}
          <div className="rounded-xl border border-admin-border bg-admin-surface shadow-admin-card">
            {/* Thanh công cụ tìm kiếm & lọc trạng thái */}
            <div className="flex flex-col gap-3 border-b border-admin-border p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-admin-text">
                  Đơn đặt vé gần đây
                </h3>
                <p className="text-xs text-admin-muted">
                  Dữ liệu minh họa kiểm tra mật độ bảng và khả năng đọc trên nền
                  sáng
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                {/* Bộ nút lọc nhanh trạng thái */}
                <div
                  role="tablist"
                  aria-label="Lọc trạng thái đơn đặt vé"
                  className="inline-flex rounded-lg border border-admin-border bg-admin-subtle p-0.5"
                >
                  {ORDER_FILTER_TABS.map((tab) => {
                    const isActive = statusFilter === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setStatusFilter(tab.value)}
                        className={cn(
                          'cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                          isActive
                            ? 'bg-admin-surface text-admin-text shadow-sm'
                            : 'text-admin-secondary hover:text-admin-text',
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Ô tìm kiếm mã đơn / tên khách hàng */}
                <Input
                  type="search"
                  aria-label="Tìm kiếm đơn đặt vé"
                  placeholder="Tìm mã đơn, khách, phim…"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  leadingSlot={<Search className="h-4 w-4" strokeWidth={1.75} />}
                  containerClassName="sm:w-56"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Bảng dữ liệu hoặc EmptyState khi bộ lọc không ra kết quả */}
            {filteredOrders.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-admin-border bg-admin-subtle text-xs font-medium text-admin-secondary">
                      <th className="px-4 py-3">Mã đơn</th>
                      <th className="px-4 py-3">Khách hàng</th>
                      <th className="px-4 py-3">Phim &amp; Suất chiếu</th>
                      <th className="px-4 py-3">Ghế</th>
                      <th className="px-4 py-3 text-right">Tổng tiền</th>
                      <th className="px-4 py-3">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-admin-border">
                    {filteredOrders.map((order) => {
                      const statusMeta = ORDER_STATUS_META[order.status];
                      return (
                        <tr
                          key={order.bookingCode}
                          className="transition-colors duration-150 hover:bg-admin-bg"
                        >
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-admin-text font-tabular">
                            {order.bookingCode}
                          </td>
                          <td className="px-4 py-3 font-medium text-admin-text">
                            {order.customerName}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-admin-text">
                              {order.movieTitle}
                            </p>
                            <p className="font-mono text-xs text-admin-muted font-tabular">
                              {order.showtimeLabel}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-medium text-admin-secondary font-tabular">
                            {order.seatsLabel}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-admin-text font-tabular">
                            {formatCurrencyVnd(order.totalAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={statusMeta.variant} size="sm">
                              {statusMeta.label}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6">
                <EmptyState
                  title="Không tìm thấy đơn đặt vé nào"
                  description="Thử xóa từ khóa tìm kiếm hoặc chuyển bộ lọc về Tất cả để xem danh sách đơn mẫu."
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
