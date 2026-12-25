// Đoạn đánh dấu ảnh do Cloudinary lưu; các tham số thu nhỏ được chèn ngay sau đó.
const CLOUDINARY_UPLOAD_PATH = '/image/upload/';

/**
 * Xin Cloudinary bản ảnh nhỏ vừa khung hiển thị, đúng định dạng trình duyệt hỗ trợ.
 *
 * @param url Địa chỉ ảnh gốc; ảnh ở nơi khác được giữ nguyên.
 * @param width Bề rộng tối đa cần dùng, nên gấp đôi khung để vẫn nét trên màn hình điện thoại.
 */
export function resizeImage(url: string, width: number): string {
  // Chỉ Cloudinary hiểu cách ghi tham số này.
  return url.includes('res.cloudinary.com')
    ? url.replace(CLOUDINARY_UPLOAD_PATH, `${CLOUDINARY_UPLOAD_PATH}f_auto,q_auto,c_limit,w_${width}/`)
    : url;
}
