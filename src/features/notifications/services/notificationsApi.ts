import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { INotificationEvent } from '../../../core/types/notification.types';
import { readAccountData, readAccountPage } from '../../account/services/accountApi';

// Count và các trang dùng chung prefix nhưng không trùng giữa tài khoản.
export const notificationsKey = (userId: number | undefined) => ['customer-notifications', userId];
export const unreadKey = (userId: number | undefined) => [...notificationsKey(userId), 'unread'];
export const loadUnread = (signal: AbortSignal) => readAccountData<{ count: number }>('/notifications/unread-count', signal);
export const loadNotifications = (page: number, signal: AbortSignal) => readAccountPage<INotificationEvent>('/notifications', page, signal);

/** Dùng endpoint cho tài khoản hiện tại; null nghĩa là đọc tất cả. */
export async function markNotificationsRead(id: number | null) {
  const path = id === null ? '/notifications/read-all' : '/notifications/' + id + '/read';
  const { data } = await httpClient.patch<IApiResponse<null>>(path);
  return unwrapApiData(data);
}

/** Chỉ mở các route thật của dự án; ánh xạ link cũ từ thông báo lịch sử. */
export function notificationDestination(link: string | null | undefined) {
  if (link === '/profile') return '/account/profile';
  if (link === '/booking-history') return '/account/bookings';
  if (link === '/' || ['/account/profile', '/account/tickets', '/account/bookings', '/movies', '/showtimes', '/promotions'].includes(link ?? '')) return link ?? null;
  if (link && /^\/(?:movies|account\/(?:tickets|bookings))\/[1-9]\d*$/.test(link)) return link;
  return null;
}
