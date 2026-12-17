// Bộ định dạng tiền tệ Việt Nam dùng chuẩn Intl API (ví dụ: 185.000 ₫)
const vndCurrencyFormatter = new Intl.NumberFormat('vi-VN', {
  // Định dạng kiểu tiền tệ có ký hiệu đơn vị
  style: 'currency',
  // Đơn vị tiền tệ Việt Nam Đồng
  currency: 'VND',
  // Không hiển thị phần thập phân đối với tiền VND
  maximumFractionDigits: 0,
});

// Bộ định dạng ngày giờ đầy đủ theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
const vietnamDateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  // Cố định múi giờ Việt Nam tránh lệch giờ trên máy người dùng
  timeZone: 'Asia/Ho_Chi_Minh',
  // Ngày 2 chữ số (dd)
  day: '2-digit',
  // Tháng 2 chữ số (mm)
  month: '2-digit',
  // Năm 4 chữ số (yyyy)
  year: 'numeric',
  // Giờ 24h 2 chữ số (HH)
  hour: '2-digit',
  // Phút 2 chữ số (mm)
  minute: '2-digit',
  // Tắt định dạng 12h AM/PM
  hour12: false,
});

// Bộ định dạng giờ chiếu ngắn gọn dạng HH:mm theo giờ Việt Nam
const vietnamTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  // Cố định múi giờ Việt Nam
  timeZone: 'Asia/Ho_Chi_Minh',
  // Giờ 2 chữ số
  hour: '2-digit',
  // Phút 2 chữ số
  minute: '2-digit',
  // Định dạng 24 giờ
  hour12: false,
});

/**
 * Ghép các chuỗi class CSS có điều kiện thành 1 chuỗi gọn gàng (loại bỏ giá trị rỗng/falsy).
 *
 * @param classNames Danh sách chuỗi class hoặc biểu thức điều kiện boolean
 * @returns Chuỗi className hợp lệ để gắn vào thuộc tính className của JSX
 */
export function cn(
  ...classNames: Array<string | false | null | undefined>
): string {
  // Lọc bỏ các phần tử rỗng hoặc falsy rồi nối bằng đúng 1 dấu cách
  return classNames.filter(Boolean).join(' ');
}

/**
 * Định dạng số tiền sang chuẩn tiền tệ VND (ví dụ: 110000 -> "110.000 ₫").
 *
 * @param amount Số tiền dạng số nguyên dương hoặc 0
 * @returns Chuỗi tiền tệ VND đã định dạng chuẩn tiếng Việt
 */
export function formatCurrencyVnd(amount: number): string {
  // Tránh hiển thị NaN nếu dữ liệu đầu vào bất thường
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  // Sử dụng bộ định dạng Intl chuẩn đã khởi tạo sẵn ngoài hàm để tối ưu hiệu năng
  return vndCurrencyFormatter.format(safeAmount);
}

/**
 * Định dạng mốc thời gian sang chuỗi ngày giờ chuẩn Việt Nam (dd/MM/yyyy HH:mm).
 *
 * @param value Đối tượng Date, chuỗi ISO hoặc timestamp mili-giây
 * @returns Chuỗi ngày giờ tiếng Việt hoặc '—' nếu giá trị không hợp lệ
 */
export function formatVietnamDateTime(value: Date | string | number): string {
  // Chuyển đầu vào thành đối tượng Date chuẩn
  const parsedDate = value instanceof Date ? value : new Date(value);
  // Trả về ký tự gạch ngang an toàn khi ngày không hợp lệ
  if (Number.isNaN(parsedDate.getTime())) {
    return '—';
  }
  // Trả về chuỗi đã định dạng đúng múi giờ Asia/Ho_Chi_Minh
  return vietnamDateTimeFormatter.format(parsedDate);
}

/**
 * Trích xuất khung giờ chiếu dạng HH:mm theo giờ Việt Nam.
 *
 * @param value Đối tượng Date, chuỗi ISO hoặc timestamp mili-giây
 * @returns Chuỗi giờ chiếu (ví dụ: "19:30") hoặc '--:--' nếu không hợp lệ
 */
export function formatVietnamTime(value: Date | string | number): string {
  // Chuyển giá trị đầu vào thành đối tượng Date
  const parsedDate = value instanceof Date ? value : new Date(value);
  // Trả về chuỗi chờ nếu đầu vào lỗi
  if (Number.isNaN(parsedDate.getTime())) {
    return '--:--';
  }
  // Trả về khung giờ 24h chuẩn Việt Nam
  return vietnamTimeFormatter.format(parsedDate);
}

/**
 * Chuyển tổng số giây còn lại thành chuỗi đếm ngược MM:SS (ví dụ: 595 -> "09:55").
 *
 * @param totalSeconds Số giây còn lại (âm sẽ tự kẹp về 0)
 * @returns Chuỗi thời gian MM:SS dùng kèm font-mono tabular-nums
 */
export function formatCountdown(totalSeconds: number): string {
  // Chặn số âm để đồng hồ không bao giờ hiển thị dấu trừ
  const clampedSeconds = Math.max(0, Math.floor(totalSeconds));
  // Tính phần phút nguyên
  const minutes = Math.floor(clampedSeconds / 60);
  // Tính phần giây dư
  const seconds = clampedSeconds % 60;
  // Đệm số 0 phía trước để luôn cố định 2 chữ số cho phút và giây
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
