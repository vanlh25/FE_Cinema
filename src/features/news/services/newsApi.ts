import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse, type IPaginationMeta } from '../../../core/types/api.types';

// Số bài mỗi trang danh sách, chia hết cho lưới 3 cột.
export const NEWS_PAGE_SIZE = 9;

// Bài trong danh sách, chưa kèm nội dung.
export interface NewsListItem {
  id: number;
  title: string;
  slug: string;
  summary: string;
  coverUrl: string | null;
  publishedAt: string;
}

// Bài đầy đủ; nội dung là chữ thuần, dòng trống ngăn các đoạn.
export interface NewsPost extends NewsListItem {
  content: string;
}

import type { AgeRating } from '../../../shared/utils/ageRating';
import type { MovieStatus } from '../../movies/types/movies.types';

export interface BannerMovie {
  id: number;
  title: string;
  description: string | null;
  posterUrl: string | null;
  status: MovieStatus;
  genre: string;
  durationMinutes: number;
  ageRating: AgeRating;
}

export interface Banner {
  id: number;
  title: string;
  imageUrl: string | null;
  linkUrl: string | null;
  movieId: number;
  movie: BannerMovie;
}

export async function loadNews(page: number, pageSize: number, signal: AbortSignal): Promise<{ items: NewsListItem[]; pagination: IPaginationMeta }> {
  const { data } = await httpClient.get<IApiResponse<NewsListItem[]>>('/news', { params: { page, pageSize }, signal });
  const items = unwrapApiData(data);
  if (!data.pagination) throw new AppApiError('Không nhận được thông tin phân trang.', 502, 'MISSING_PAGINATION');
  return { items, pagination: data.pagination };
}

export async function loadNewsPost(slug: string, signal: AbortSignal): Promise<NewsPost> {
  // Địa chỉ lấy từ thanh địa chỉ nên phải mã hóa trước khi ghép.
  const { data } = await httpClient.get<IApiResponse<NewsPost>>('/news/posts/' + encodeURIComponent(slug), { signal });
  return unwrapApiData(data);
}

/** Banner đang hiển thị ở trang chủ. */
export async function loadBanners(signal: AbortSignal): Promise<Banner[]> {
  const { data } = await httpClient.get<IApiResponse<Banner[]>>('/banners/active', { signal });
  return unwrapApiData(data);
}
