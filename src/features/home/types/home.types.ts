import type { IApiResponse } from '../../../core/types/api.types';
import type { AgeRating } from '../../../shared/utils/ageRating';

// Trạng thái phim trả về từ HomeService của Backend.
export type MovieStatus = 'NOW_SHOWING' | 'COMING_SOON' | 'STOPPED';

// Định dạng suất chiếu do Backend trả về.
export type ShowtimeStatus = 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

// Kiểu giảm giá được dùng trong khối ưu đãi.
export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

// Một phim có thể thiếu ảnh hoặc một số mô tả vì các cột tương ứng nullable trong PostgreSQL.
export interface IHomeMovie {
  id: number;
  title: string;
  genre: string | null;
  durationMinutes: number | null;
  director: string | null;
  cast: string | null;
  posterUrl: string | null;
  trailerUrl: string | null;
  releaseDate: string | null;
  description: string | null;
  language: string | null;
  ageRating: AgeRating;
  status: MovieStatus;
}

// Suất chiếu dùng để suy ra tên rạp trong mục điểm đến xem phim.
export interface IHomeShowtime {
  id: number;
  publicStartTime: string;
  format: string;
  status: ShowtimeStatus;
  movie: { id: number; title: string } | null;
  room: {
    id: number;
    name: string;
    cinema: { id: number; name: string } | null;
  } | null;
}

// Ưu đãi đang còn hiệu lực trên trang chủ.
export interface IHomePromotion {
  id: number;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  movie: { id: number; title: string } | null;
}

// Hợp đồng dữ liệu đầy đủ của endpoint GET /home.
export interface IHomePageData {
  nowShowing: IHomeMovie[];
  comingSoon: IHomeMovie[];
  stats: {
    totalCinemas: number;
    todayShowtimes: number;
    totalNowShowing: number;
    totalComingSoon: number;
  };
  upcomingShowtimes: IHomeShowtime[];
  activePromotions: IHomePromotion[];
  audiencePick: IHomeMovie | null;
  // Phim nổi bật là phim bán được nhiều vé nhất 7 ngày qua, không phải chọn tạm phim mới.
  isBestSeller: boolean;
}

// Kiểu phản hồi nguyên gói được dùng ở service để unwrap đúng ApiResponse chuẩn.
export type HomeApiResponse = IApiResponse<IHomePageData>;
