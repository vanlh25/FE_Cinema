import { CheckCircle2, Plus, X } from 'lucide-react';
import { ImpactConfirmModal } from '../../../shared/components/ImpactConfirmModal';
import { Button } from '../../../shared/components/Button';
import { AdminCinemaDeleteModal } from '../components/AdminCinemaDeleteModal';
import { AdminCinemaFilters } from '../components/AdminCinemaFilters';
import { AdminCinemaFormModal } from '../components/AdminCinemaFormModal';
import { AdminCinemaTable } from '../components/AdminCinemaTable';
import { useAdminCinemas } from '../hooks/useAdminCinemas';

/**
 * Trang quản lý danh sách cụm rạp chiếu phim cho Admin (/admin/cinemas).
 * Từ mỗi rạp có thể điều hướng trực tiếp sang trang quản lý phòng chiếu và sơ đồ ghế.
 */
export default function AdminCinemasPage() {
  const {
    query,
    listQuery,
    isCorrectingPage,
    isFormOpen,
    editingCinema,
    deletingCinema,
    feedbackMessage,
    imageError,
    dismissFeedback,
    upsertMutation,
    deleteMutation,
    setFilters,
    clearFilters,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
    impactQuestion,
  } = useAdminCinemas();

  const hasFilters = Boolean(query.name || query.address || query.phone || query.email);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text">
            Quản lý cụm rạp chiếu phim
          </h1>
          <p className="mt-1 text-sm text-app-secondary">
            Quản lý địa chỉ, thông tin liên hệ, trạng thái hoạt động và điều hướng vào phòng chiếu từng rạp.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={openCreateModal}
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
        >
          Thêm rạp mới
        </Button>
      </div>

      {feedbackMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-surface-success-text/30 bg-surface-success-bg px-4 py-3 text-sm font-medium text-surface-success-text"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={dismissFeedback}
            aria-label="Đóng thông báo"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-app-surface/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Rạp đã lưu nhưng ảnh lỗi thì phải nói rõ để quản lý tải lại. */}
      {imageError && (
        <p role="alert" className="rounded-xl bg-surface-danger-bg px-4 py-3 text-sm font-medium text-surface-danger-text">{imageError}</p>
      )}

      <AdminCinemaFilters query={query} onChange={setFilters} onClear={clearFilters} />

      <AdminCinemaTable
        cinemas={listQuery.data?.cinemas}
        pagination={listQuery.data?.pagination}
        hasFilters={hasFilters}
        isPending={listQuery.isPending || isCorrectingPage}
        isError={listQuery.isError}
        error={listQuery.error}
        onRetry={() => void listQuery.refetch()}
        onClearFilters={clearFilters}
        onCreateClick={openCreateModal}
        onEditClick={openEditModal}
        onDeleteClick={openDeleteModal}
        onPageChange={setPage}
      />

      <AdminCinemaFormModal
        isOpen={isFormOpen}
        editingCinema={editingCinema}
        isSubmitting={upsertMutation.isPending}
        submitError={upsertMutation.error}
        onClose={closeFormModal}
        onSubmit={(values, imageFile) =>
          upsertMutation.mutate({
            cinemaId: editingCinema ? editingCinema.id : null,
            values,
            imageFile,
          })
        }
      />

      <AdminCinemaDeleteModal
        cinema={deletingCinema}
        isDeleting={deleteMutation.isPending}
        deleteError={deleteMutation.error}
        onClose={closeDeleteModal}
        onConfirmDelete={(cinemaId) => deleteMutation.mutate(cinemaId)}
      />

      {/* Hỏi lại khi thao tác ảnh hưởng tới vé đã bán */}
      <ImpactConfirmModal question={impactQuestion} />
    </div>
  );
}
