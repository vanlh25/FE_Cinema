import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useImpactConfirm } from '../../../shared/hooks/useImpactConfirm';
import { parsePublicId } from '../../../shared/utils/publicSchedule';
import {
  createAdminRoom,
  deleteAdminRoom,
  fetchAdminCinemaById,
  fetchRoomsByCinema,
  fetchSeatsByRoom,
  regenerateRoomSeats,
  updateAdminRoom,
  updateAdminSeatStatus,
} from '../services/adminCinemasService';
import type { AdminRoom, AdminSeat, RoomFormValues } from '../types/adminCinemas.types';
import type { PendingSeatToggle } from '../components/AdminSeatStatusModal';

// Loại thao tác xác nhận rủi ro cao trên phòng chiếu (xóa phòng hoặc sinh lại toàn bộ ghế).
export interface PendingRoomAction {
  mode: 'delete' | 'regenerate';
  room: AdminRoom;
}

/**
 * Hook quản lý danh sách phòng chiếu và sơ đồ ghế theo rạp (/admin/cinemas/:cinemaId/rooms).
 */
export function useAdminRooms(cinemaId: number) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  // Trạng thái hộp thoại thêm/sửa phòng và hộp thoại xác nhận xóa/sinh lại ghế.
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<AdminRoom | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingRoomAction | null>(null);
  const [pendingSeatToggle, setPendingSeatToggle] = useState<PendingSeatToggle | null>(null);
  // Phòng đang mở màn vẽ; đổi phòng khác thì tự đóng.
  const [layoutRoomId, setLayoutRoomId] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Tải thông tin rạp để hiển thị tên, địa chỉ và kiểm tra rạp tồn tại.
  const cinemaQuery = useQuery({
    queryKey: ['admin-cinema-detail', cinemaId],
    queryFn: ({ signal }) => fetchAdminCinemaById(cinemaId, signal),
  });

  // Tải danh sách phòng chiếu thuộc rạp.
  const roomsQuery = useQuery({
    queryKey: ['admin-rooms', cinemaId],
    queryFn: ({ signal }) => fetchRoomsByCinema(cinemaId, signal),
  });

  // Đọc roomId đang chọn từ URL; nếu chưa có hoặc không khớp danh sách thì tự chọn phòng đầu tiên.
  const requestedRoomId = parsePublicId(searchParams.get('roomId'));
  const rooms = roomsQuery.data ?? [];
  const selectedRoom =
    rooms.find((room) => room.id === requestedRoomId) ?? rooms[0] ?? null;

  // Tải danh sách ghế thực tế (gồm trạng thái EMPTY/MAINTENANCE) của phòng đang chọn.
  const seatsQuery = useQuery({
    queryKey: ['admin-room-seats', selectedRoom?.id],
    queryFn: selectedRoom
      ? ({ signal }) => fetchSeatsByRoom(selectedRoom.id, signal)
      : skipToken,
  });

  // Làm mới cache phòng, ghế và dữ liệu công khai liên quan.
  const invalidateRoomCaches = async (roomId?: number) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-rooms', cinemaId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-cinema-detail', cinemaId] }),
      queryClient.invalidateQueries({ queryKey: ['schedule-cinemas'] }),
      queryClient.invalidateQueries({ queryKey: ['home-page'] }),
      roomId
        ? queryClient.invalidateQueries({ queryKey: ['admin-room-seats', roomId] })
        : queryClient.invalidateQueries({ queryKey: ['admin-room-seats'] }),
    ]);
  };

  // Chọn phòng trên danh sách và ghi roomId lên URL để giữ nguyên khi reload.
  const selectRoom = (roomId: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('roomId', String(roomId));
    setSearchParams(next);
  };

  // Hỏi lại quản lý khi thao tác ảnh hưởng tới vé đã bán.
  const { question: impactQuestion, withConfirm } = useImpactConfirm();

  // Mutation thêm mới hoặc cập nhật phòng chiếu.
  const upsertRoomMutation = useMutation({
    mutationFn: async (input: { roomId: number | null; values: RoomFormValues }) => {
      const { roomId } = input;
      if (roomId !== null) {
        return withConfirm((isConfirmed) => updateAdminRoom(roomId, input.values, isConfirmed));
      }
      return createAdminRoom(cinemaId, input.values);
    },
    onSuccess: async (savedRoom, input) => {
      await invalidateRoomCaches(savedRoom.id);
      setIsFormOpen(false);
      setEditingRoom(null);
      selectRoom(savedRoom.id);
      setFeedbackMessage(
        input.roomId !== null
          ? `Đã cập nhật phòng "${savedRoom.name}".`
          : `Đã tạo phòng "${savedRoom.name}" kèm ${savedRoom.totalSeats} ghế.`,
      );
    },
  });

  // Mutation xóa phòng chiếu.
  const deleteRoomMutation = useMutation({
    mutationFn: (roomId: number) => deleteAdminRoom(roomId),
    onSuccess: async (_data, roomId) => {
      const removedName = pendingAction?.room.name ?? '';
      await invalidateRoomCaches(roomId);
      setPendingAction(null);
      setFeedbackMessage(
        removedName ? `Đã xóa phòng "${removedName}".` : 'Đã xóa phòng chiếu thành công.',
      );
    },
  });

  // Mutation sinh lại toàn bộ sơ đồ ghế cho phòng.
  const regenerateSeatsMutation = useMutation({
    mutationFn: (roomId: number) => regenerateRoomSeats(roomId),
    onSuccess: async (seats, roomId) => {
      const roomName = pendingAction?.room.name ?? '';
      await invalidateRoomCaches(roomId);
      setPendingAction(null);
      setFeedbackMessage(
        `Đã sinh lại ${seats.length} ghế cho phòng "${roomName}".`,
      );
    },
  });

  // Mutation chuyển trạng thái bảo trì / hoạt động cho từng ghế đơn lẻ.
  const seatStatusMutation = useMutation({
    mutationFn: (input: { roomId: number; seatId: number; status: AdminSeat['status'] }) =>
      updateAdminSeatStatus(input.roomId, input.seatId, input.status),
    onSuccess: async (updatedSeat, input) => {
      // Làm mới sơ đồ ghế phòng đang xem sau khi máy chủ cập nhật.
      await queryClient.invalidateQueries({ queryKey: ['admin-room-seats', input.roomId] });
      // Đóng hộp thoại xác nhận bảo trì ghế.
      setPendingSeatToggle(null);
      // Tính nhãn ghế để hiển thị phản hồi trực quan cho quản trị viên.
      const label = updatedSeat.label || `${updatedSeat.row}${updatedSeat.number}`;
      setFeedbackMessage(
        updatedSeat.status === 'MAINTENANCE'
          ? `Đã chuyển ghế ${label} sang trạng thái bảo trì.`
          : `Đã mở lại ghế ${label} để hoạt động.`,
      );
    },
  });

  const openCreateModal = () => {
    upsertRoomMutation.reset();
    setEditingRoom(null);
    setIsFormOpen(true);
  };

  const openEditModal = (room: AdminRoom) => {
    upsertRoomMutation.reset();
    setEditingRoom(room);
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (upsertRoomMutation.isPending) return;
    setIsFormOpen(false);
    setEditingRoom(null);
    upsertRoomMutation.reset();
  };

  const openDeleteModal = (room: AdminRoom) => {
    deleteRoomMutation.reset();
    regenerateSeatsMutation.reset();
    setPendingAction({ mode: 'delete', room });
  };

  const openRegenerateModal = (room: AdminRoom) => {
    deleteRoomMutation.reset();
    regenerateSeatsMutation.reset();
    setPendingAction({ mode: 'regenerate', room });
  };

  const closeActionModal = () => {
    if (deleteRoomMutation.isPending || regenerateSeatsMutation.isPending) return;
    setPendingAction(null);
    deleteRoomMutation.reset();
    regenerateSeatsMutation.reset();
  };

  // Mở hộp thoại chuyển trạng thái bảo trì / hoạt động cho ghế vừa bấm.
  const openSeatModal = (room: AdminRoom, seat: AdminSeat) => {
    seatStatusMutation.reset();
    setPendingSeatToggle({ room, seat });
  };

  // Đóng hộp thoại bảo trì ghế khi không có mutation đang chờ.
  const closeSeatModal = () => {
    if (seatStatusMutation.isPending) return;
    setPendingSeatToggle(null);
    seatStatusMutation.reset();
  };

  return {
    isEditingLayout: selectedRoom !== null && layoutRoomId === selectedRoom.id,
    openLayoutEditor: () => setLayoutRoomId(selectedRoom?.id ?? null),
    closeLayoutEditor: () => setLayoutRoomId(null),
    finishLayoutEdit: () => {
      setLayoutRoomId(null);
      setFeedbackMessage(`Đã lưu sơ đồ ghế phòng "${selectedRoom?.name ?? ''}".`);
    },
    impactQuestion,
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
    dismissFeedback: () => setFeedbackMessage(null),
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
  };
}
