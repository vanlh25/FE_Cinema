import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchRoomLayout, saveRoomLayout } from '../services/adminCinemasService';
import { trimLayout } from '../services/seatLayout';
import type { LayoutSeat } from '../types/seatLayout.types';

/** Tải sơ đồ, giữ bản nháp đang vẽ và lưu lên máy chủ. */
export function useSeatLayout(roomId: number, onSaved: () => void) {
  const client = useQueryClient();
  const layout = useQuery({
    queryKey: ['admin-room-layout', roomId],
    queryFn: ({ signal }) => fetchRoomLayout(roomId, signal),
    // Ghế có khách thay đổi liên tục nên mỗi lần mở đều tải lại.
    staleTime: 0,
    gcTime: 0,
    // Không tự tải lại giữa chừng khi quản lý đang vẽ dở.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  // null nghĩa là chưa sửa gì, đang hiện đúng dữ liệu máy chủ.
  const [draft, setDraft] = useState<readonly LayoutSeat[] | null>(null);
  const save = useMutation({
    mutationFn: (seats: readonly LayoutSeat[]) => saveRoomLayout(roomId, trimLayout(seats)),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['admin-rooms'] }),
        client.invalidateQueries({ queryKey: ['admin-room-seats', roomId] }),
      ]);
      onSaved();
    },
  });
  return {
    layout,
    seats: draft ?? layout.data?.seats ?? [],
    isDirty: draft !== null,
    // Hàm set của React không đổi giữa các lần render, nhờ vậy các ô không phải vẽ lại.
    change: setDraft,
    reset: () => {
      setDraft(null);
      save.reset();
    },
    save,
  };
}
