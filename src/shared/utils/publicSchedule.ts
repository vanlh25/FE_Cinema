// Hợp đồng ngày lịch với API, độc lập với múi giờ thiết bị.
const vietnamCalendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' });
// Đọc ngày nhóm của server theo giờ Việt Nam, không chuyển về ngày UTC.
const vietnamDayLabel = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'full' });
// Khóa số nguyên PostgreSQL của phim, rạp và suất chiếu.
const MAX_PUBLIC_ID = 2_147_483_647;

/** Đọc ID công khai mà không gửi chuỗi sai hoặc số ngoài phạm vi lên API. */
export function parsePublicId(value: string | null | undefined) {
  // Chỉ nhận dạng thập phân dương, không nhận số thực hay ký pháp khoa học.
  if (!value || !/^[1-9]\d*$/.test(value)) return null;
  // Chuyển thành số để dùng cho query key và kiểm tra biên cơ sở dữ liệu.
  const id = Number(value);
  // Không chuyển giá trị quá lớn xuống PostgreSQL.
  return id <= MAX_PUBLIC_ID ? id : null;
}

/** Kiểm tra cả cú pháp và ngày lịch thật (ví dụ 30/02 không hợp lệ). */
export function isScheduleDate(value: string | null): value is string {
  // API dùng ngày dân sự YYYY-MM-DD, không nhận timestamp từ màn hình này.
  if (!value || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // So sánh khứ hồi để phát hiện ngày tràn sang tháng kế tiếp.
  const date = new Date(value + 'T00:00:00Z');
  // Guard trước khi gọi toISOString vì ngày sai có thể ném RangeError.
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value + 'T');
}

/** Đọc ngày hiện tại theo cùng lịch Việt Nam mà server dùng để gom suất. */
export function todayInVietnam() {
  // en-CA dùng ISO ngày/tháng khi cấu hình đầy đủ thành phần ngày.
  const parts = vietnamCalendar.formatToParts();
  // Đọc thành phần theo tên thay vì phụ thuộc thứ tự hiển thị của locale.
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  // Chuẩn hóa độ dài để dùng trực tiếp trong input date và DTO.
  return [read('year'), read('month')?.padStart(2, '0'), read('day')?.padStart(2, '0')].join('-');
}

/** Trình bày ngày đã được server nhóm, gồm cả thứ để dễ tra lịch. */
export function labelScheduleDate(date: string) {
  // Chuỗi ngày dân sự được neo đầu ngày Việt Nam.
  return isScheduleDate(date) ? vietnamDayLabel.format(new Date(date + 'T00:00:00+07:00')) : date;
}

// Thứ viết tắt trên thanh chọn ngày.
const vietnamWeekday = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'short' });
// Số mili-giây của một ngày; Việt Nam không đổi giờ mùa hè nên cộng thẳng được.
const DAY_MS = 86_400_000;

/** Nhãn ngắn cho một ô ngày, ví dụ "Hôm nay" và "24/12". */
export function shortScheduleDate(date: string) {
  const [, month, day] = date.split('-');
  return {
    weekday: date === todayInVietnam() ? 'Hôm nay' : vietnamWeekday.format(new Date(date + 'T00:00:00+07:00')),
    day: day + '/' + month,
  };
}

/** Các ngày liên tiếp kể từ hôm nay theo lịch Việt Nam. */
export function upcomingDates(count: number) {
  // Neo giữa trưa UTC để cộng ngày không bị lệch.
  const today = Date.parse(todayInVietnam() + 'T12:00:00Z');
  return Array.from({ length: count }, (_, index) => new Date(today + index * DAY_MS).toISOString().slice(0, 10));
}

/** Đổi ngày YYYY-MM-DD hoặc mốc ISO thành ngày/tháng/năm, không đổi múi giờ. */
export function formatDateOnly(value: string | null | undefined) {
  const [year, month, day] = (value ?? '').slice(0, 10).split('-');
  return year && month && day ? day + '/' + month + '/' + year : '—';
}
