import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';

export interface AdminReview {
  id: number;
  authorName: string;
  authorEmail: string;
  movieId: number;
  movieTitle: string;
  rating: number;
  comment: string | null;
  isHidden: boolean;
  createdAt: string;
}

/** Ẩn bài xấu hoặc hiện lại; bài ẩn không tính vào điểm trung bình. */
export async function setReviewHidden({ id, isHidden }: { id: number; isHidden: boolean }) {
  const { data } = await httpClient.put<IApiResponse<null>>(`/reviews/${id}/hidden`, { isHidden });
  return unwrapApiData(data);
}
