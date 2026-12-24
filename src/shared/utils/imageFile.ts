// Khớp giới hạn nhận ảnh của máy chủ.
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Trả lời báo lỗi khi ảnh sai loại hoặc quá nặng, null khi dùng được. */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Ảnh chỉ hỗ trợ định dạng JPEG, PNG, WEBP hoặc GIF.';
  if (file.size > MAX_IMAGE_SIZE_BYTES) return 'Ảnh không được vượt quá 5 MB.';
  return null;
}
