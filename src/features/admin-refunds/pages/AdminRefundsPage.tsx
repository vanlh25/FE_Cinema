import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { CompleteRefundModal } from '../components/CompleteRefundModal';
import { RefundFilters } from '../components/RefundFilters';
import { RefundTable } from '../components/RefundTable';
import { useAdminRefunds } from '../hooks/useAdminRefunds';

/** Trang hoàn tiền: xem khoản phải trả và ghi nhận đã chuyển. */
export default function AdminRefundsPage() {
  // Toàn bộ dữ liệu và thao tác nằm trong hook, trang chỉ sắp xếp giao diện
  const { query, list, selected, feedback, complete, updateQuery, openRefund, closeRefund } = useAdminRefunds();
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Hoàn tiền</h1>
        <p className="mt-1 text-sm text-app-secondary">Chuyển tiền cho khách trước, sau đó ghi lại mã giao dịch tại đây.</p>
      </header>
      {/* Đọc cho trình đọc màn hình ngay khi lưu xong */}
      {feedback && <p role="status" className="rounded-lg border border-surface-success-text/25 bg-surface-success-bg px-4 py-3 text-sm text-surface-success-text">{feedback}</p>}
      {/* Đổi key để ô tìm kiếm khớp với địa chỉ trang khi bấm Back */}
      <RefundFilters key={query.search} query={query} onChange={updateQuery} />
      {list.isPending && <SkeletonBlock className="h-72 w-full rounded-xl" />}
      {list.isError && <ErrorState title="Không thể tải danh sách hoàn tiền" message={list.error.message} onRetry={() => void list.refetch()} />}
      {list.isSuccess && <RefundTable refunds={list.data.refunds} pagination={list.data.pagination} onPageChange={(page) => updateQuery({ page })} onSelect={openRefund} />}
      {selected && (
        <CompleteRefundModal
          refund={selected}
          isSubmitting={complete.isPending}
          error={complete.error}
          onClose={closeRefund}
          onSubmit={(values) => complete.mutate({ refund: selected, values })}
        />
      )}
    </div>
  );
}
