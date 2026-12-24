import { CheckCircle2, Plus, X } from 'lucide-react';
import { ImpactConfirmModal } from '../../../shared/components/ImpactConfirmModal';
import { Button } from '../../../shared/components/Button';
import { AdminMovieDeleteModal } from '../components/AdminMovieDeleteModal';
import { AdminMovieFilters } from '../components/AdminMovieFilters';
import { AdminMovieFormModal } from '../components/AdminMovieFormModal';
import { AdminMovieTable } from '../components/AdminMovieTable';
import { useAdminMovies } from '../hooks/useAdminMovies';

/**
 * Trang quản lý phim và poster cho Admin (/admin/movies).
 * Cho phép tìm kiếm, lọc, thêm/sửa phim kèm xem trước poster trước khi tải lên Cloudinary,
 * và xác nhận xóa hoặc chuyển trạng thái Đã ngừng chiếu khi phim đang gắn suất chiếu.
 */
export default function AdminMoviesPage() {
  const {
    query,
    listQuery,
    isCorrectingPage,
    isFormOpen,
    editingMovieId,
    detailQuery,
    deletingMovie,
    feedbackMessage,
    dismissFeedback,
    upsertMutation,
    deleteMutation,
    hideMutation,
    setFilters,
    clearFilters,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
    impactQuestion,
  } = useAdminMovies();

  const hasFilters = Boolean(
    query.search || query.status || query.sortBy !== 'id' || query.genres.length > 0,
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Tiêu đề trang và nút mở hộp thoại thêm phim mới */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text">
            Quản lý phim chiếu rạp
          </h1>
          <p className="mt-1 text-sm text-app-secondary">
            Thêm mới, cập nhật thông tin, tải lên poster và quản lý trạng thái phát hành phim.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={openCreateModal}
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
        >
          Thêm phim mới
        </Button>
      </div>

      {/* Thông báo phản hồi gọn sau khi thêm, sửa, xóa hoặc ẩn phim thành công */}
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

      {/* Thanh tìm kiếm, lọc trạng thái và sắp xếp đồng bộ URL */}
      <AdminMovieFilters query={query} onChange={setFilters} onClear={clearFilters} />

      {/* Bảng danh sách phim kèm phân trang */}
      <AdminMovieTable
        movies={listQuery.data?.movies}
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

      {/* Hộp thoại Thêm mới / Cập nhật phim & upload poster */}
      <AdminMovieFormModal
        isOpen={isFormOpen}
        editingMovieId={editingMovieId}
        detailData={detailQuery.data}
        isLoadingDetail={detailQuery.isPending}
        detailError={detailQuery.error}
        onRetryDetail={() => void detailQuery.refetch()}
        isSubmitting={upsertMutation.isPending}
        submitError={upsertMutation.error}
        onClose={closeFormModal}
        onSubmit={(values, posterFile) =>
          upsertMutation.mutate({ movieId: editingMovieId, values, posterFile })
        }
      />

      {/* Hộp thoại Xác nhận xóa hoặc chuyển sang Đã ngừng chiếu */}
      <AdminMovieDeleteModal
        movie={deletingMovie}
        isDeleting={deleteMutation.isPending}
        deleteError={deleteMutation.error}
        isHiding={hideMutation.isPending}
        hideError={hideMutation.error}
        onClose={closeDeleteModal}
        onConfirmDelete={(movieId) => deleteMutation.mutate(movieId)}
        onConfirmHide={(movieId) => hideMutation.mutate(movieId)}
      />

      {/* Hỏi lại khi thao tác ảnh hưởng tới vé đã bán */}
      <ImpactConfirmModal question={impactQuestion} />
    </div>
  );
}
