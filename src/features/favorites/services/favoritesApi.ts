import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import type { AgeRating } from '../../../shared/utils/ageRating';
import { readAccountData, readAccountPage } from '../../account/services/accountApi';

// Phim trong danh sách yêu thích, đủ trường cho thẻ phim.
export interface FavoriteMovie {
  id: number;
  title: string;
  posterUrl: string | null;
  genre: string;
  ageRating: AgeRating;
  durationMinutes: number;
  releaseDate: string | null;
  status: 'NOW_SHOWING' | 'COMING_SOON' | 'STOPPED';
}

// Danh sách mã và các trang chung tiền tố để cập nhật cùng lúc.
export const favoritesKey = (userId: number | undefined) => ['customer-favorites', userId];
export const favoriteIdsKey = (userId: number | undefined) => [...favoritesKey(userId), 'ids'];
export const loadFavoriteIds = (signal: AbortSignal) => readAccountData<number[]>('/favorites/ids', signal);
export const loadFavorites = (page: number, signal: AbortSignal) => readAccountPage<FavoriteMovie>('/favorites', page, signal);

/** Thêm hoặc bỏ một phim; gửi lặp lại không gây lỗi. */
export async function setFavorite(movieId: number, isFavorite: boolean) {
  const path = '/favorites/' + movieId;
  const { data } = isFavorite
    ? await httpClient.put<IApiResponse<null>>(path)
    : await httpClient.delete<IApiResponse<null>>(path);
  return unwrapApiData(data);
}
