/** Giữ lại chữ số người dùng gõ, bỏ dấu chấm và chữ. */
export function parseMoneyInput(value: string): number | null {
  const digits = value.replace(/\D/g, '');
  // Quá 10 chữ số chắc chắn là gõ nhầm.
  return digits && digits.length <= 10 ? Number(digits) : null;
}

/** Hiện số tiền có dấu chấm ngăn hàng nghìn ngay khi gõ. */
export function formatMoneyInput(value: string): string {
  const amount = parseMoneyInput(value);
  return amount === null ? '' : amount.toLocaleString('vi-VN');
}
