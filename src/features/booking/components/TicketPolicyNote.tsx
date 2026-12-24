/** Quy định vé, hiện ở mọi bước trước khi khách trả tiền. */
export function TicketPolicyNote() {
  return (
    <p className="text-xs leading-relaxed text-app-secondary">
      Vé đã thanh toán không hủy và không đổi được. Tiền chỉ được hoàn khi rạp hủy hoặc đổi giờ suất chiếu.
    </p>
  );
}
