import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse, type IPaginationMeta } from '../../../core/types/api.types';

// Số đánh giá mỗi trang ở trang phim.
const PAGE_SIZE = 5;
// Khớp giới hạn của máy chủ.
export const MAX_COMMENT_LENGTH = 1000;

export interface ReviewItem {
  id: number;
  authorName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface MovieReviews {
  // null khi phim chưa có đánh giá.
  ratingAverage: number | null;
  ratingCount: number;
  // Số bài theo từng mức, 5 sao đứng đầu.
  distribution: Array<{ rating: number; count: number }>;
  items: ReviewItem[];
}

export interface MyReview {
  // Chỉ khách đã xem phim tại rạp mới được đánh giá.
  canReview: boolean;
  review: { id: number; rating: number; comment: string | null; isHidden: boolean } | null;
}

// Mọi dữ liệu đánh giá của một phim chung tiền tố để làm mới cùng lúc.
export const reviewsKey = (movieId: number) => ['movie-reviews', movieId];

export async function loadMovieReviews(movieId: number, page: number, signal: AbortSignal): Promise<MovieReviews & { pagination: IPaginationMeta }> {
  const { data } = await httpClient.get<IApiResponse<MovieReviews>>('/reviews/movies/' + movieId, { params: { page, pageSize: PAGE_SIZE }, signal });
  const reviews = unwrapApiData(data);
  if (!data.pagination) throw new AppApiError('Không nhận được thông tin phân trang.', 502, 'MISSING_PAGINATION');
  return { ...reviews, pagination: data.pagination };
}

export async function loadMyReview(movieId: number, signal: AbortSignal): Promise<MyReview> {
  const { data } = await httpClient.get<IApiResponse<MyReview>>(`/reviews/movies/${movieId}/mine`, { signal });
  return unwrapApiData(data);
}

/** Gửi mới hoặc sửa bài cũ của chính khách. */
export async function saveMyReview(movieId: number, review: { rating: number; comment: string }) {
  const { data } = await httpClient.put<IApiResponse<null>>(`/reviews/movies/${movieId}/mine`, review);
  return unwrapApiData(data);
}

export async function deleteMyReview(movieId: number) {
  const { data } = await httpClient.delete<IApiResponse<null>>(`/reviews/movies/${movieId}/mine`);
  return unwrapApiData(data);
}
