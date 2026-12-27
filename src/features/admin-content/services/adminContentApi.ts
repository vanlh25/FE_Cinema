import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { MovieListItem, MovieStatus } from '../../movies/types/movies.types';

// Ảnh lớn gửi qua mạng chậm cần nhiều thời gian hơn lời gọi thường.
const UPLOAD_TIMEOUT_MS = 60_000;
const BANNER_MOVIES_PAGE_SIZE = 100;

export interface AdminBannerMovie {
  id: number;
  title: string;
  posterUrl: string | null;
  status: MovieStatus;
  genre: string;
  durationMinutes: number;
}

export interface AdminBanner {
  id: number;
  movieId: number | null;
  movie?: AdminBannerMovie | null;
  title: string;
  imageUrl: string | null;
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

/** Đọc toàn bộ phim đang chiếu và sắp chiếu để quản lý chọn gắn lên banner trang chủ. */
export async function fetchBannerMovies(signal: AbortSignal): Promise<AdminBannerMovie[]> {
  const movies = new Map<number, AdminBannerMovie>();
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page += 1) {
    const { data } = await httpClient.get<IApiResponse<MovieListItem[]>>('/movies/get-all-movies', {
      params: { page, pageSize: BANNER_MOVIES_PAGE_SIZE, isPublic: 'true', sortBy: 'title', sortOrder: 'ASC' },
      signal,
    });
    for (const item of unwrapApiData(data)) {
      movies.set(item.id, {
        id: item.id,
        title: item.name,
        posterUrl: item.posterUrl ?? item.imageUrl ?? null,
        status: item.status,
        genre: item.genre,
        durationMinutes: item.durationMinutes,
      });
    }
    totalPages = data.pagination?.totalPages ?? page;
  }
  return [...movies.values()];
}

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
