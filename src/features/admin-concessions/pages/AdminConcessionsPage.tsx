import { CheckCircle2, Plus, X } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { AdminConcessionDeleteModal } from '../components/AdminConcessionDeleteModal';
import { AdminConcessionFilters } from '../components/AdminConcessionFilters';
import { AdminConcessionFormModal } from '../components/AdminConcessionFormModal';
import { AdminConcessionStockModal } from '../components/AdminConcessionStockModal';
import { AdminConcessionTable } from '../components/AdminConcessionTable';
import { useAdminConcessions } from '../hooks/useAdminConcessions';

/**
 * Trang Quản lý bắp nước, combo và tồn kho (/admin/concessions — P6.08).
 */
export default function AdminConcessionsPage() {
  const {
    query,
    listQuery,
    isCorrectingPage,
    isFormOpen,
    editingProduct,
    deletingProduct,
    stockProduct,
    setStockProduct,
    finishStock,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    toggleActiveMutation,
    deleteMutation,
    setFilters,
    clearFilters,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
  } = useAdminConcessions();

  const hasActiveFilters = Boolean(
    query.search || query.inStockOnly || !query.includeInactive || query.cinemaId,
  );
  const upsertErrorMessage =
    upsertMutation.error instanceof Error ? upsertMutation.error.message : null;
  const deleteErrorMessage =
    deleteMutation.error instanceof Error ? deleteMutation.error.message : null;
  const togglingProductId = toggleActiveMutation.isPending
    ? (toggleActiveMutation.variables?.id ?? null)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text">
            Quản lý bắp nước &amp; combo
          </h1>
          <p className="mt-1 text-sm text-app-secondary">
            Quản lý món bán, giá và tồn kho của từng rạp.
          </p>
        </div>
        <Button
          type="button"
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
          onClick={openCreateModal}
        >
          Thêm sản phẩm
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

      <AdminConcessionFilters
        query={query}
        onFilterChange={setFilters}
        onReset={clearFilters}
      />

      <AdminConcessionTable
        products={listQuery.data?.products ?? []}
        pagination={listQuery.data?.pagination}
        isLoading={listQuery.isPending || isCorrectingPage}
        isError={listQuery.isError}
        errorMessage={listQuery.error instanceof Error ? listQuery.error.message : undefined}
        hasActiveFilters={hasActiveFilters}
        isSingleCinema={query.cinemaId !== null}
        togglingProductId={togglingProductId}
        onRetry={() => void listQuery.refetch()}
        onPageChange={setPage}
        onEdit={openEditModal}
        onStock={setStockProduct}
        onToggleActive={(product) => toggleActiveMutation.mutate(product)}
        onDelete={openDeleteModal}
        onCreate={openCreateModal}
        onClearFilters={clearFilters}
      />

      <AdminConcessionFormModal
        isOpen={isFormOpen}
        editingProduct={editingProduct}
        isSubmitting={upsertMutation.isPending}
        submitErrorMessage={upsertErrorMessage}
        onClose={closeFormModal}
        onSubmit={(values) =>
          upsertMutation.mutate({
            productId: editingProduct ? editingProduct.id : null,
            values,
          })
        }
      />

      {stockProduct && (
        <AdminConcessionStockModal
          product={stockProduct}
          onClose={() => setStockProduct(null)}
          onSaved={() => void finishStock()}
        />
      )}

      <AdminConcessionDeleteModal
        product={deletingProduct}
        isDeleting={deleteMutation.isPending}
        errorMessage={deleteErrorMessage}
        onClose={closeDeleteModal}
        onConfirm={(productId) => deleteMutation.mutate(productId)}
      />
    </div>
  );
}
