import { CalendarRange, CheckCircle2, Plus, X } from 'lucide-react';
import { useMemo } from 'react';
import { ImpactConfirmModal } from '../../../shared/components/ImpactConfirmModal';
import { Button } from '../../../shared/components/Button';
import { AdminShowtimeBulkModal } from '../components/AdminShowtimeBulkModal';
import { AdminShowtimeDeleteModal } from '../components/AdminShowtimeDeleteModal';
import { AdminShowtimeFilters } from '../components/AdminShowtimeFilters';
import { AdminShowtimeFormModal } from '../components/AdminShowtimeFormModal';
import { AdminShowtimeTable } from '../components/AdminShowtimeTable';
import { useAdminShowtimes } from '../hooks/useAdminShowtimes';

/**
 * Trang Quản trị Suất chiếu (/admin/showtimes):
 * - P6.05: Danh sách lọc theo URL, thêm/sửa/xóa suất chiếu đơn lẻ, xử lý xung đột & 409 SHOWTIME_IN_USE.
 * - P6.06: Modal tạo suất chiếu hàng loạt theo khoảng ngày và nhiều khung giờ (POST /showtimes/bulk).
 */
export default function AdminShowtimesPage() {
  // Toàn bộ trạng thái, truy vấn và mutation được điều phối qua hook useAdminShowtimes.
  const {
    query,
    listQuery,
    movies,
    cinemas,
    isCorrectingPage,
    isFormOpen,
    editingShowtime,
    deletingShowtime,
    isBulkOpen,
    bulkResult,
    feedbackMessage,
    setFeedbackMessage,
    upsertMutation,
    deleteMutation,
    cancelShowtimeMutation,
    bulkMutation,
    setFilters,
    clearFilters,
    setPage,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    closeDeleteModal,
    openBulkModal,
    closeBulkModal,
    clearBulkResult,
    impactQuestion,
  } = useAdminShowtimes();

  // Ổn định tham chiếu bộ lọc mặc định để tránh reset form khi trang re-render do lỗi mutation.
  const defaultFilters = useMemo(
    () => ({
      cinemaId: query.cinemaId,
      movieId: query.movieId,
      date: query.date,
    }),
    [query.cinemaId, query.movieId, query.date],
  );

  // Kiểm tra có bộ lọc đang bật để hiển thị trạng thái rỗng phù hợp.
  const hasActiveFilters = Boolean(
    query.cinemaId !== null || query.movieId !== null || query.status || query.date,
  );

  // Rút trích thông báo lỗi cho từng modal từ đối tượng mutation error.
  const upsertErrorMessage =
    upsertMutation.error instanceof Error ? upsertMutation.error.message : null;
  const bulkErrorMessage =
    bulkMutation.error instanceof Error ? bulkMutation.error.message : null;

  return (
    <div className="space-y-5">
      {/* Tiêu đề trang và hai nút hành động chính: Thêm suất đơn lẻ & Tạo hàng loạt */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text">
            Quản lý lịch &amp; suất chiếu
          </h1>
          <p className="mt-1 text-sm text-app-secondary">
            Lên lịch chiếu đơn lẻ hoặc tạo hàng loạt theo khung giờ Việt Nam, tự động kiểm tra
            xung đột phòng chiếu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            leftIcon={<CalendarRange className="h-4 w-4" strokeWidth={1.75} />}
            onClick={openBulkModal}
          >
            Tạo lịch hàng loạt
          </Button>
          <Button
            type="button"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
            onClick={openCreateModal}
          >
            Thêm suất chiếu
          </Button>
        </div>
      </div>

      {/* Thanh thông báo phản hồi sau khi tạo/sửa/xóa thành công */}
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

      {/* Bộ lọc danh sách đồng bộ URL (rạp, phim, trạng thái, ngày chiếu) */}
      <AdminShowtimeFilters
        query={query}
        cinemas={cinemas}
        movies={movies}
        onFilterChange={setFilters}
        onReset={clearFilters}
      />

      {/* Bảng danh sách suất chiếu có phân trang server */}
      <AdminShowtimeTable
        showtimes={listQuery.data?.showtimes ?? []}
        pagination={listQuery.data?.pagination}
        isLoading={listQuery.isPending || isCorrectingPage}
        isError={listQuery.isError}
        errorMessage={listQuery.error instanceof Error ? listQuery.error.message : undefined}
        hasActiveFilters={hasActiveFilters}
        onRetry={() => void listQuery.refetch()}
        onPageChange={setPage}
        onEdit={openEditModal}
        onDelete={openDeleteModal}
        onCreate={openCreateModal}
        onClearFilters={clearFilters}
      />

      {/* Modal thêm/sửa suất chiếu đơn lẻ (P6.05) */}
      <AdminShowtimeFormModal
        isOpen={isFormOpen}
        editingShowtime={editingShowtime}
        defaultFilters={defaultFilters}
        movies={movies}
        cinemas={cinemas}
        isSubmitting={upsertMutation.isPending}
        submitErrorMessage={upsertErrorMessage}
        onClose={closeFormModal}
        onSubmit={(values) =>
          upsertMutation.mutate({
            showtimeId: editingShowtime ? editingShowtime.id : null,
            values,
          })
        }
      />

      {/* Modal xác nhận xóa suất chiếu (P6.05) */}
      <AdminShowtimeDeleteModal
        showtime={deletingShowtime}
        isDeleting={deleteMutation.isPending}
        isCancelling={cancelShowtimeMutation.isPending}
        error={deleteMutation.error ?? cancelShowtimeMutation.error}
        onClose={closeDeleteModal}
        onConfirmDelete={(showtimeId) => deleteMutation.mutate(showtimeId)}
        onQuickCancelStatus={(showtimeId) => cancelShowtimeMutation.mutate(showtimeId)}
      />

      {/* Modal tạo suất chiếu hàng loạt (P6.06) */}
      <AdminShowtimeBulkModal
        isOpen={isBulkOpen}
        defaultFilters={defaultFilters}
        movies={movies}
        cinemas={cinemas}
        isSubmitting={bulkMutation.isPending}
        submitErrorMessage={bulkErrorMessage}
        bulkResult={bulkResult}
        onClose={closeBulkModal}
        onClearResult={clearBulkResult}
        onSubmit={(payload) => bulkMutation.mutate(payload)}
      />

      {/* Hỏi lại khi thao tác ảnh hưởng tới vé đã bán */}
      <ImpactConfirmModal question={impactQuestion} />
    </div>
  );
}
