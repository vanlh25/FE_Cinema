import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useNotificationSocket } from '../../../core/socket/useNotificationSocket';
import { loadUnread, notificationsKey, unreadKey } from '../services/notificationsApi';

// Gom một đợt phát hàng loạt thành một lần tải lại; giữ tập chống lặp có giới hạn.
const RESYNC_DELAY_MS = 100;
const MAX_REMEMBERED_EVENTS = 256;
const DISCONNECTED_POLL_MS = 60_000;

/** Theo dõi một cache đếm chưa đọc, phối hợp giữa thanh điều hướng và trang. */
export function useUnreadNotifications(userId: number | undefined, refetchInterval: number | false = false) {
  return useQuery({
    queryKey: unreadKey(userId),
    enabled: userId !== undefined,
    queryFn: ({ signal }) => loadUnread(signal),
    refetchInterval,
    refetchOnWindowFocus: 'always',
  });
}

/** Một socket cho toàn layout công khai; REST vẫn là nguồn số chưa đọc. */
export function useNotificationRealtime(userId: number | undefined) {
  const client = useQueryClient();
  const seen = useRef(new Set<number>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => {
    // Loại lịch tải lại và các ID cũ khi đổi tài khoản hoặc rời layout.
    clearTimeout(timer.current);
    timer.current = undefined;
    seen.current.clear();
  }, [userId]);

  function resync() {
    if (userId === undefined || timer.current !== undefined) return;
    timer.current = setTimeout(() => {
      timer.current = undefined;
      const queryKey = notificationsKey(userId);
      // Hủy cả GET đầu tiên nếu nó có thể chứa snapshot từ trước sự kiện.
      void client.cancelQueries({ queryKey }).then(() => client.invalidateQueries({ queryKey }));
    }, RESYNC_DELAY_MS);
  }

  const { isConnected } = useNotificationSocket({
    isEnabled: userId !== undefined,
    onJoined: resync,
    onNotification: (item) => {
      if (item.userId !== userId || seen.current.has(item.id)) return;
      seen.current.add(item.id);
      if (seen.current.size > MAX_REMEMBERED_EVENTS) {
        const oldest = seen.current.values().next().value;
        if (oldest !== undefined) seen.current.delete(oldest);
      }
      // Không cộng badge cục bộ; kể cả sự kiện phát lại cũng không nhân bản item.
      resync();
    },
  });
  return useUnreadNotifications(userId, isConnected ? false : DISCONNECTED_POLL_MS);
}
