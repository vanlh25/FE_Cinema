import { z } from 'zod';
import { isValidWebUrl, parseActorsText } from '../services/adminMoviesService';
import { MAX_MOVIE_ACTORS } from './adminMovies.types';

// Quy tắc kiểm tra hợp lệ biểu mẫu phim khớp chặt chẽ với CreateMovieRequestDto & UpdateMovieRequestDto.
export const movieFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tên phim.')
      .max(200, 'Tên phim tối đa 200 ký tự.'),
    genre: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập thể loại phim.')
      .max(150, 'Thể loại tối đa 150 ký tự.'),
    duration: z
      .string()
      .trim()
      .refine(
        (val) => /^\d+$/.test(val) && Number(val) >= 1,
        'Thời lượng phải là số nguyên lớn hơn 0.',
      ),
    status: z.enum(['NOW_SHOWING', 'COMING_SOON', 'STOPPED']),
    releaseDate: z.string().trim(),
    screeningEndDate: z.string().trim(),
    ageLimit: z
      .string()
      .trim()
      .refine(
        (val) => val === '' || (/^\d+$/.test(val) && Number(val) >= 0),
        'Giới hạn độ tuổi phải là số nguyên không âm.',
      ),
    language: z.string().trim().max(100, 'Ngôn ngữ tối đa 100 ký tự.'),
    director: z.string().trim().max(150, 'Tên đạo diễn tối đa 150 ký tự.'),
    actorsText: z
      .string()
      .trim()
      .refine(
        (val) => parseActorsText(val).length <= MAX_MOVIE_ACTORS,
        `Danh sách diễn viên tối đa ${MAX_MOVIE_ACTORS} người.`,
      ),
    posterUrl: z
      .string()
      .trim()
      .max(500, 'Đường dẫn poster tối đa 500 ký tự.')
      .refine(isValidWebUrl, 'Đường dẫn poster phải bắt đầu bằng http:// hoặc https://.'),
    trailerUrl: z
      .string()
      .trim()
      .max(500, 'Đường dẫn trailer tối đa 500 ký tự.')
      .refine(isValidWebUrl, 'Đường dẫn trailer phải bắt đầu bằng http:// hoặc https://.'),
    description: z.string(),
  })
  .refine(
    (values) =>
      !values.releaseDate ||
      !values.screeningEndDate ||
      values.screeningEndDate >= values.releaseDate,
    {
      path: ['screeningEndDate'],
      message: 'Ngày kết thúc chiếu phải bằng hoặc sau ngày khởi chiếu.',
    },
  );
