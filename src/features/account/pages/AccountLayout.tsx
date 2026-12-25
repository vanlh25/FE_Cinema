import { Bell, CalendarDays, Coins, Heart, Ticket, User } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '../../../core/utils/formatters';

// Các lối vào đã có route thật, thống nhất mobile và desktop.
const sections = [
  { path: '/account/profile', label: 'Hồ sơ', icon: User },
  { path: '/account/tickets', label: 'Vé điện tử', icon: Ticket },
  { path: '/account/bookings', label: 'Lịch sử đặt vé', icon: CalendarDays },
  { path: '/account/points', label: 'Lịch sử điểm', icon: Coins },
  { path: '/account/favorites', label: 'Phim yêu thích', icon: Heart },
  { path: '/account/notifications', label: 'Thông báo', icon: Bell },
];

/** Bố cục tài khoản trên nền sáng, giữ điều hướng chung khi mở vé hoặc đơn. */
export function AccountLayout() {
  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 pb-12 pt-6 sm:px-6 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8 md:pt-10">
      <nav aria-label="Điều hướng tài khoản" className="flex flex-wrap self-start gap-1 border-b border-app-border pb-3 md:flex-col md:border-none md:pb-0">
        {sections.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} className={({ isActive }) => cn(
            'inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-brand',
            isActive ? 'bg-brand-soft-light text-brand-text-light' : 'text-app-secondary hover:bg-app-subtle',
          )}>
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0"><Outlet /></div>
    </div>
  );
}
