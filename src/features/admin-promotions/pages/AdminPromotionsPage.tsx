import { CheckCircle2, Plus, X } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { AdminPromotionDeleteModal } from '../components/AdminPromotionDeleteModal';
import { AdminPromotionFormModal } from '../components/AdminPromotionFormModal';
import { AdminPromotionTable } from '../components/AdminPromotionTable';
import { useAdminPromotions } from '../hooks/useAdminPromotions';

/**
 * Trang Quản lý khuyến mãi & voucher (/admin/promotions — P6.09).
 */
export default function AdminPromotionsPage() {
  const {
    listQuery,
    movies,
    cinemas,
    isCorrectingPage,
    isFormOpen,
    editingPromotion,
    deletingPromotion,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    toggleActiveMutation,
    deleteMutation,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
  } = useAdminPromotions();

  const upsertErrorMessage =
    upsertMutation.error instanceof Error ? upsertMutation.error.message : null;
  const deleteErrorMessage =
    deleteMutation.error instanceof Error ? deleteMutation.error.message : null;
  const togglingPromotionId = toggleActiveMutation.isPending
    ? (toggleActiveMutation.variables?.id ?? null)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text">
            Quản lý khuyến mãi &amp; voucher
          </h1>
          <p className="mt-1 text-sm text-app-secondary">
            Tạo và kiểm soát mã giảm giá theo phần trăm hoặc tiền mặt, điều kiện áp dụng và hạn sử dụng
            theo giờ Việt Nam.
          </p>
        </div>
        <Button
          type="button"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
          onClick={openCreateModal}
        >
          Tạo mã khuyến mãi
        </Button>
      </div>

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

      <AdminPromotionTable
        promotions={listQuery.data?.promotions ?? []}
        pagination={listQuery.data?.pagination}
        isLoading={listQuery.isPending || isCorrectingPage}
        isError={listQuery.isError}
        errorMessage={listQuery.error instanceof Error ? listQuery.error.message : undefined}
        togglingPromotionId={togglingPromotionId}
        onRetry={() => void listQuery.refetch()}
        onPageChange={setPage}
        onEdit={openEditModal}
        onToggleActive={(promo) => toggleActiveMutation.mutate(promo)}
        onDelete={openDeleteModal}
        onCreate={openCreateModal}
      />

      <AdminPromotionFormModal
        isOpen={isFormOpen}
        editingPromotion={editingPromotion}
        movies={movies}
        cinemas={cinemas}
        isSubmitting={upsertMutation.isPending}
        submitErrorMessage={upsertErrorMessage}
        onClose={closeFormModal}
        onSubmit={(values) =>
          upsertMutation.mutate({
            promotionId: editingPromotion ? editingPromotion.id : null,
            values,
          })
        }
      />

      <AdminPromotionDeleteModal
        promotion={deletingPromotion}
        isDeleting={deleteMutation.isPending}
        errorMessage={deleteErrorMessage}
        onClose={closeDeleteModal}
        onConfirm={(promotionId) => deleteMutation.mutate(promotionId)}
      />
    </div>
  );
}
