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
