import { Bell } from 'lucide-react';
import { NavLink } from 'react-router-dom';

/** Hiển thị số chưa đọc thật, có tên truy cập ngay cả khi số đếm bằng 0. */
export function NotificationBell({ count }: { count: number | undefined }) {
  return (
    <NavLink
      to="/account/notifications"
      aria-label={count ? 'Thông báo (' + count + ' chưa đọc)' : 'Thông báo'}
      className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-app-secondary hover:bg-app-subtle focus-visible:outline-brand"
    >
      <Bell className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      {!!count && <span aria-hidden="true" className="absolute right-0 top-0 min-w-5 rounded-md bg-brand px-1 text-center text-[11px] font-semibold text-white">{count > 99 ? '99+' : count}</span>}
    </NavLink>
  );
}
