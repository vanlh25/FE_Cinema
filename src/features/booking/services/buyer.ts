// Người mua chưa đăng nhập; máy chủ nhận diện bằng cookie riêng nên ở đây chỉ cần một nhãn chung.
export const GUEST_BUYER = 'guest';

// ID tài khoản, hoặc nhãn khách chưa đăng nhập.
export type BuyerId = number | typeof GUEST_BUYER;

/** Lấy người mua từ phiên hiện tại. */
export function toBuyerId(user: { id: number } | null): BuyerId {
  return user?.id ?? GUEST_BUYER;
}
