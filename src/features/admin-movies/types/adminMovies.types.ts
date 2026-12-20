import type { MovieDetail, MovieStatus } from '../../movies/types/movies.types';

// Giới hạn dung lượng tệp poster 5 MB khớp tuyệt đối với posterUploadOptions ở BE_Cinema.
export const MAX_POSTER_SIZE_BYTES = 5 * 1024 * 1024;
// Danh sách định dạng ảnh được Multer và CloudinaryService ở BE_Cinema chấp nhận.
export const ALLOWED_POSTER_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
// Số lượng diễn viên tối đa khớp với MAX_MOVIE_ACTORS ở CreateMovieRequestDto.
export const MAX_MOVIE_ACTORS = 30;

// Dữ liệu chi tiết phim đầy đủ từ GET /movies/get-movie/:id dùng khi mở form sửa.
export interface AdminMovieRecord extends MovieDetail {
  // Ngày kết thúc chiếu có thể null nếu phim chưa giới hạn ngày kết thúc.
  screeningEndDate: string | null;
}

// Dữ liệu biểu mẫu nhập/sửa phim trong AdminMovieFormModal (khớp Zod + React Hook Form).
export interface AdminMovieFormValues {
  // Tên phim (tối đa 200 ký tự).
  name: string;
  // Thể loại phim (tối đa 150 ký tự).
  genre: string;
  // Thời lượng chiếu tính bằng phút (>= 1).
  duration: string;
  // Trạng thái phát hành của phim.
  status: MovieStatus;
  // Ngày khởi chiếu định dạng YYYY-MM-DD (tùy chọn).
  releaseDate: string;
  // Ngày kết thúc chiếu định dạng YYYY-MM-DD (tùy chọn).
  screeningEndDate: string;
  // Giới hạn độ tuổi (>= 0, tùy chọn).
  ageLimit: string;
  // Ngôn ngữ phim (tối đa 100 ký tự, tùy chọn).
  language: string;
  // Tên đạo diễn (tối đa 150 ký tự, tùy chọn).
  director: string;
  // Chuỗi tên diễn viên ngăn cách bằng dấu phẩy.
  actorsText: string;
  // Đường dẫn ảnh poster ngoài (tối đa 500 ký tự, tùy chọn khi không upload tệp).
  posterUrl: string;
  // Đường dẫn trailer YouTube hoặc video web (tối đa 500 ký tự, tùy chọn).
  trailerUrl: string;
  // Mô tả nội dung tóm tắt của phim.
  description: string;
}

// Payload JSON gửi lên BE khi Admin không chọn tệp ảnh upload mới.
export interface AdminMovieJsonPayload {
  name: string;
  genre: string;
  duration: number;
  status: MovieStatus;
  description?: string;
  director?: string;
  language?: string;
  trailerUrl?: string;
  posterUrl?: string;
  releaseDate?: string | null;
  screeningEndDate?: string | null;
  ageLimit?: number | null;
  actors?: string[];
}
