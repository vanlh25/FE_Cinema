import { Link } from 'react-router-dom';

/** Quy định vé, hiện ở mọi bước trước khi khách trả tiền. */
export function TicketPolicyNote() {
  return (
    <p className="text-xs leading-relaxed text-app-secondary">
      Vé đã thanh toán không hủy và không đổi được. Tiền chỉ được hoàn khi rạp hủy hoặc đổi giờ suất chiếu.{' '}
      {/* Mở tab mới để không mất bước đang đặt. */}
      <Link to="/ticket-policy" target="_blank" className="rounded-sm font-semibold text-brand-text-light hover:underline focus-visible:outline-brand">Chính sách vé</Link>
    </p>
  );
}
