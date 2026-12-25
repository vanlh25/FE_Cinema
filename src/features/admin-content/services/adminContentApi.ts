import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';

// Ảnh lớn gửi qua mạng chậm cần nhiều thời gian hơn lời gọi thường.
const UPLOAD_TIMEOUT_MS = 60_000;

export interface AdminBanner {
  id: number;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
}

export interface AdminNewsPost {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverUrl: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

// Hai loại nội dung có cùng cách lưu và xóa.
export type ContentKind = 'banners' | 'news';
export const contentKey = (kind: ContentKind) => ['admin-content', kind];

/** Tải ảnh lên trước, trả về địa chỉ để lưu cùng biểu mẫu. */
async function uploadContentImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('image', file);
  const { data } = await httpClient.post<IApiResponse<{ url: string }>>('/content/images', form, {
    // Để trình duyệt tự đặt ranh giới của biểu mẫu nhiều phần.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return unwrapApiData(data).url;
}

/**
 * Lưu nội dung, tạo mới khi chưa có id.
 *
 * @param imageField Tên trường nhận địa chỉ ảnh
 * @param file Ảnh vừa chọn, null thì giữ ảnh cũ trong values
 */
export async function saveContent({ kind, id, values, imageField, file }: {
  kind: ContentKind;
  id: number | null;
  values: Record<string, unknown>;
  imageField: string;
  file: File | null;
}) {
  const body = file ? { ...values, [imageField]: await uploadContentImage(file) } : values;
  const { data } = id === null
    ? await httpClient.post<IApiResponse<unknown>>('/' + kind, body)
    : await httpClient.put<IApiResponse<unknown>>(`/${kind}/${id}`, body);
  return unwrapApiData(data);
}

export async function deleteContent({ kind, id }: { kind: ContentKind; id: number }) {
  const { data } = await httpClient.delete<IApiResponse<null>>(`/${kind}/${id}`);
  return unwrapApiData(data);
}
