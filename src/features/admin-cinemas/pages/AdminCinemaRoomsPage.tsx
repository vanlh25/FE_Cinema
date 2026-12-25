import { ArrowLeft, CheckCircle2, Plus, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AppApiError } from '../../../core/types/api.types';
import { ImpactConfirmModal } from '../../../shared/components/ImpactConfirmModal';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { PageLoader } from '../../../shared/components/PageLoader';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import { AdminRoomActionModal } from '../components/AdminRoomActionModal';
import { AdminRoomFormModal } from '../components/AdminRoomFormModal';
import { AdminRoomList } from '../components/AdminRoomList';
import { AdminRoomSeatMap } from '../components/AdminRoomSeatMap';
import { AdminSeatLayoutEditor } from '../components/AdminSeatLayoutEditor';
import { AdminSeatStatusModal } from '../components/AdminSeatStatusModal';
import { useAdminRooms } from '../hooks/useAdminRooms';
import {
  CINEMA_STATUS_LABELS,
  FACILITY_STATUS_BADGE,
} from '../types/adminCinemas.types';

/** Liên kết quay về danh sách rạp chiếu Admin. */
function BackToCinemasLink() {
  return (
    <Link
      to="/admin/cinemas"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-app-secondary hover:text-app-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-sm"
    >
      <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      <span>Quay lại danh sách rạp</span>
    </Link>
  );
}

/** Nội dung chính chỉ mount khi cinemaId hợp lệ để không gửi request rác. */
function AdminCinemaRoomsContent({ cinemaId }: { cinemaId: number }) {
  const {
    cinemaQuery,
    roomsQuery,
    seatsQuery,
    selectedRoom,
    selectRoom,
    isFormOpen,
    editingRoom,
    pendingAction,
    pendingSeatToggle,
    feedbackMessage,
    dismissFeedback,
    upsertRoomMutation,
    deleteRoomMutation,
    regenerateSeatsMutation,
    seatStatusMutation,
    openCreateModal,
    openEditModal,
    closeFormModal,
    openDeleteModal,
    openRegenerateModal,
    closeActionModal,
    openSeatModal,
    closeSeatModal,
    impactQuestion,
    isEditingLayout,
    openLayoutEditor,
    closeLayoutEditor,
    finishLayoutEdit,
  } = useAdminRooms(cinemaId);

  if (cinemaQuery.isPending) {
    return <PageLoader label="Đang tải thông tin rạp chiếu…" />;
  }

  if (cinemaQuery.error instanceof AppApiError && cinemaQuery.error.status === 404) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackToCinemasLink />
        <EmptyState
          title="Không tìm thấy rạp chiếu"
          description="Rạp chiếu không tồn tại hoặc đã bị xóa khỏi hệ thống."
        />
      </div>
    );
  }

  if (cinemaQuery.isError || !cinemaQuery.data) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackToCinemasLink />
        <ErrorState
          title="Không thể tải thông tin rạp chiếu"
          message={
            cinemaQuery.error instanceof AppApiError
              ? cinemaQuery.error.message
              : 'Vui lòng kiểm tra kết nối và thử lại.'
          }
          onRetry={() => void cinemaQuery.refetch()}
        />
      </div>
    );
  }

  const cinema = cinemaQuery.data;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <BackToCinemasLink />

      {/* Đầu trang hiển thị tên rạp, địa chỉ, trạng thái và nút thêm phòng chiếu */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-app-text">
              Phòng chiếu — {cinema.name}
            </h1>
            <Badge variant={FACILITY_STATUS_BADGE[cinema.status]} size="sm">
              {CINEMA_STATUS_LABELS[cinema.status]}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-app-secondary">{cinema.address}</p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={openCreateModal}
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
        >
          Thêm phòng chiếu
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

      {/* Khi vẽ thì dùng cả chiều ngang vì sơ đồ rộng; lúc xem thì chia hai cột có min-w-0 chống tràn */}
      {isEditingLayout && selectedRoom ? (
        <AdminSeatLayoutEditor
          key={selectedRoom.id}
          room={selectedRoom}
          onSaved={finishLayoutEdit}
          onClose={closeLayoutEditor}
        />
      ) : (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div className="min-w-0">
            <AdminRoomList
              rooms={roomsQuery.data}
              selectedRoomId={selectedRoom?.id ?? null}
              isPending={roomsQuery.isPending}
              isError={roomsQuery.isError}
              error={roomsQuery.error}
              onRetry={() => void roomsQuery.refetch()}
              onSelectRoom={selectRoom}
              onCreateClick={openCreateModal}
              onEditClick={openEditModal}
              onDeleteClick={openDeleteModal}
            />
          </div>

          <div className="min-w-0">
            <AdminRoomSeatMap
              room={selectedRoom}
              onEditLayout={openLayoutEditor}
              seats={seatsQuery.data}
              isPending={Boolean(selectedRoom) && seatsQuery.isPending}
              isError={seatsQuery.isError}
              error={seatsQuery.error}
              onRetry={() => void seatsQuery.refetch()}
              onRegenerateClick={openRegenerateModal}
              onSeatClick={openSeatModal}
            />
          </div>
        </div>
      )}

      <AdminRoomFormModal
        isOpen={isFormOpen}
        editingRoom={editingRoom}
        isSubmitting={upsertRoomMutation.isPending}
        submitError={upsertRoomMutation.error}
        onClose={closeFormModal}
        onSubmit={(values) =>
          upsertRoomMutation.mutate({
            roomId: editingRoom ? editingRoom.id : null,
            values,
          })
        }
      />

      <AdminRoomActionModal
        action={pendingAction}
        isBusy={deleteRoomMutation.isPending || regenerateSeatsMutation.isPending}
        error={
          pendingAction?.mode === 'delete'
            ? deleteRoomMutation.error
            : regenerateSeatsMutation.error
        }
        onClose={closeActionModal}
        onConfirm={(action) => {
          if (action.mode === 'delete') {
            deleteRoomMutation.mutate(action.room.id);
          } else {
            regenerateSeatsMutation.mutate(action.room.id);
          }
        }}
      />

      <AdminSeatStatusModal
        target={pendingSeatToggle}
        isBusy={seatStatusMutation.isPending}
        error={seatStatusMutation.error}
        onClose={closeSeatModal}
        onConfirm={(roomId, seatId, status) =>
          seatStatusMutation.mutate({ roomId, seatId, status })
        }
      />

      {/* Hỏi lại khi thao tác ảnh hưởng tới vé đã bán */}
      <ImpactConfirmModal question={impactQuestion} />
    </div>
  );
}

/**
 * Trang quản lý phòng chiếu, cấu hình loại phòng và sơ đồ ghế theo rạp (/admin/cinemas/:cinemaId/rooms).
 */
export default function AdminCinemaRoomsPage() {
  const { cinemaId: rawCinemaId } = useParams();
  const cinemaId = parsePublicId(rawCinemaId);

  if (cinemaId === null) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackToCinemasLink />
        <EmptyState
          title="Mã rạp chiếu không hợp lệ"
          description="Đường dẫn rạp không đúng định dạng số nguyên dương."
        />
      </div>
    );
  }

  return <AdminCinemaRoomsContent cinemaId={cinemaId} />;
}
