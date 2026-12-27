import { CheckCircle2, Info, Plus, X } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { ErrorState } from '../../../shared/components/ErrorState';
import { SkeletonBlock } from '../../../shared/components/Skeleton';
import { PriceRulesSection } from '../components/PriceRulesSection';
import { TicketPriceDeleteModal } from '../components/TicketPriceDeleteModal';
import { TicketPriceFormModal } from '../components/TicketPriceFormModal';
import { TicketPriceMatrixCard } from '../components/TicketPriceMatrixCard';
import { useAdminTicketPrices } from '../hooks/useAdminTicketPrices';

/**
 * Trang Quản lý Bảng giá vé (/admin/ticket-prices — P6.07).
 * Hỗ trợ cấu hình đơn giá theo Loại phòng × Ngày thường/Cuối tuần (VND) và lưu hàng loạt.
 */
export default function AdminTicketPricesPage() {
  const {
    listQuery,
    isFormOpen,
    editingPrice,
    deletingPrice,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    bulkSaveMutation,
    deleteMutation,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
  } = useAdminTicketPrices();

  const upsertErrorMessage =
    upsertMutation.error instanceof Error ? upsertMutation.error.message : null;
  const bulkErrorMessage =
    bulkSaveMutation.error instanceof Error ? bulkSaveMutation.error.message : null;
  const deleteErrorMessage =
    deleteMutation.error instanceof Error ? deleteMutation.error.message : null;

  return (
    <div className="space-y-5">
      {/* Tiêu đề trang và nút thêm mức giá đơn lẻ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text">
            Quản lý bảng giá vé
          </h1>
          <p className="mt-1 text-sm text-app-secondary">
            Giá gốc theo loại phòng và ngày, cộng phụ thu theo loại ghế, giờ chiếu, 3D và ngày lễ.
          </p>
        </div>
        <Button
          type="button"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
          onClick={openCreateModal}
        >
          Thêm mức giá
        </Button>
      </div>

      {/* Ghi chú phạm vi loại ngày đúng hợp đồng hiện tại của hệ thống */}
      <div className="flex items-start gap-2.5 rounded-xl border border-app-border bg-app-surface px-4 py-3 text-xs text-app-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-surface-info-text" strokeWidth={1.75} />
        <p>
          Hệ thống tự động xác định giá theo múi giờ Việt Nam: <strong>Ngày thường</strong> (Thứ 2 –
          Thứ 6) và <strong>Cuối tuần</strong> (Thứ 7, Chủ nhật). Đây là giá
          người lớn của ghế chuẩn trong phòng (phòng ghế đôi là giá hai người). Loại phòng chưa cài giá
          thì suất chiếu của phòng đó chưa bán vé được.
        </p>
      </div>

      {/* Thanh phản hồi thao tác thành công */}
      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-surface-success-text/25 bg-surface-success-bg px-4 py-3 text-sm text-surface-success-text"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setFeedbackMessage(null)}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-app-surface/60"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Trạng thái tải / lỗi / ma trận bảng giá */}
      {listQuery.isPending ? (
        <div className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : listQuery.isError ? (
        <ErrorState
          title="Không thể tải bảng giá vé"
          message={
            listQuery.error instanceof Error
              ? listQuery.error.message
              : 'Đã xảy ra lỗi khi đọc bảng giá vé.'
          }
          onRetry={() => void listQuery.refetch()}
        />
      ) : (
        <TicketPriceMatrixCard
          prices={listQuery.data ?? []}
          isSavingBulk={bulkSaveMutation.isPending}
          bulkErrorMessage={bulkErrorMessage}
          onBulkSave={(items) => bulkSaveMutation.mutate(items)}
          onEditItem={openEditModal}
          onDeleteItem={openDeleteModal}
        />
      )}

      <PriceRulesSection onDone={setFeedbackMessage} />

      {/* Modal thêm/sửa 1 cấu hình giá vé */}
      <TicketPriceFormModal
        isOpen={isFormOpen}
        editingPrice={editingPrice}
        isSubmitting={upsertMutation.isPending}
        submitErrorMessage={upsertErrorMessage}
        onClose={closeFormModal}
        onSubmit={(values) =>
          upsertMutation.mutate({
            priceId: editingPrice ? editingPrice.id : null,
            values,
          })
        }
      />

      {/* Modal xác nhận xóa cấu hình giá vé */}
      <TicketPriceDeleteModal
        priceItem={deletingPrice}
        isDeleting={deleteMutation.isPending}
        errorMessage={deleteErrorMessage}
        onClose={closeDeleteModal}
        onConfirm={(priceId) => deleteMutation.mutate(priceId)}
      />
    </div>
  );
}
