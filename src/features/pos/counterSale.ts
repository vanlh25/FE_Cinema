// Số phút quầy còn bán sau giờ chiếu; máy chủ kiểm tra lại cùng mức này.
const COUNTER_LATE_SALE_MINUTES = 15;
const MINUTE_MS = 60_000;

/** Suất còn bán được tại quầy, kể cả khi vừa bắt đầu. */
export function isCounterSaleOpen(publicStartTime: string): boolean {
  return Date.parse(publicStartTime) + COUNTER_LATE_SALE_MINUTES * MINUTE_MS > Date.now();
}

/** Số phút đã trôi qua từ giờ chiếu, 0 khi suất chưa bắt đầu. */
export function getLateMinutes(publicStartTime: string): number {
  return Math.max(0, Math.floor((Date.now() - Date.parse(publicStartTime)) / MINUTE_MS));
}
