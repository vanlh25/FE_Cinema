import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';
import {
  ALLOWED_POSTER_MIMES,
  MAX_MOVIE_ACTORS,
  MAX_POSTER_SIZE_BYTES,
  type AdminMovieFormValues,
  type AdminMovieJsonPayload,
  type AdminMovieRecord,
} from '../types/adminMovies.types';

/**
 * Kiểm tra tệp ảnh poster phía client khớp với ràng buộc Multer & Cloudinary ở Backend.
 *
 * @param file Tệp ảnh người dùng vừa chọn
 * @returns Thông báo lỗi tiếng Việt hoặc null nếu tệp hợp lệ
 */
export function validatePosterFile(file: File): string | null {
  // Kiểm tra định dạng MIME cho phép (JPEG, PNG, WEBP hoặc GIF).
  if (!ALLOWED_POSTER_MIMES.has(file.type)) {
    return 'Poster chỉ hỗ trợ định dạng JPEG, PNG, WEBP hoặc GIF.';
  }
  // Kiểm tra kích thước tối đa 5 MB để tránh lỗi 413/Multer limit khi tải lên.
  if (file.size > MAX_POSTER_SIZE_BYTES) {
    return 'Dung lượng tệp poster không được vượt quá 5 MB.';
  }
  return null;
}

/** Tách chuỗi diễn viên nhập bằng dấu phẩy thành mảng sạch không trùng lặp vô nghĩa. */
export function parseActorsText(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, MAX_MOVIE_ACTORS);
}

/** Kiểm tra chuỗi URL có dùng giao thức web an toàn http:// hoặc https:// hay không. */
export function isValidWebUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

/** Chuyển giá trị ngày từ Backend (ISO hoặc YYYY-MM-DD) sang định dạng cho input[type="date"]. */
export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return '';
  return value.slice(0, 10);
}

/** Tạo dữ liệu biểu mẫu mặc định từ bản ghi phim khi mở chế độ sửa (hoặc form rỗng khi thêm mới). */
export function toMovieFormValues(movie?: AdminMovieRecord | null): AdminMovieFormValues {
  if (!movie) {
    return {
      name: '',
      genre: '',
      duration: '120',
      status: 'COMING_SOON',
      releaseDate: '',
      screeningEndDate: '',
      ageLimit: '',
      language: '',
      director: '',
      actorsText: '',
      posterUrl: '',
      trailerUrl: '',
      description: '',
    };
  }
  return {
    name: movie.title,
    genre: movie.genre,
    duration: String(movie.durationMinutes),
    status: movie.status,
    releaseDate: toDateInputValue(movie.releaseDate),
    screeningEndDate: toDateInputValue(movie.screeningEndDate),
    ageLimit: movie.ageLimit !== null && movie.ageLimit !== undefined ? String(movie.ageLimit) : '',
    language: movie.language ?? '',
    director: movie.director ?? '',
    actorsText: movie.cast ?? '',
    posterUrl: movie.posterUrl ?? '',
    trailerUrl: movie.trailerUrl ?? '',
    description: movie.description ?? '',
  };
}

/**
 * Đóng gói dữ liệu form thành FormData khi có tệp poster mới để gửi multipart/form-data.
 */
export function buildMovieFormData(
  values: AdminMovieFormValues,
  posterFile: File,
  isEdit: boolean,
): FormData {
  const formData = new FormData();
  // Đính kèm tệp ảnh vào đúng field 'poster' mà FileInterceptor('poster') lắng nghe.
  formData.append('poster', posterFile);
  formData.append('name', values.name.trim());
  formData.append('genre', values.genre.trim());
  formData.append('duration', String(Number(values.duration)));
  formData.append('status', values.status);

  // Chỉ gửi trường văn bản tùy chọn nếu có giá trị (hoặc đang sửa để cho phép xóa trắng).
  const description = values.description.trim();
  const director = values.director.trim();
  const language = values.language.trim();
  const trailerUrl = values.trailerUrl.trim();
  if (isEdit || description) formData.append('description', description);
  if (isEdit || director) formData.append('director', director);
  if (isEdit || language) formData.append('language', language);
  if (isEdit || trailerUrl) formData.append('trailerUrl', trailerUrl);

  // Trường ngày và số nguyên không được gửi chuỗi rỗng trong FormData để tránh lỗi @IsDate/@IsInt.
  const releaseDate = values.releaseDate.trim();
  const screeningEndDate = values.screeningEndDate.trim();
  const ageLimit = values.ageLimit.trim();
  if (releaseDate) formData.append('releaseDate', releaseDate);
  if (screeningEndDate) formData.append('screeningEndDate', screeningEndDate);
  if (ageLimit) formData.append('ageLimit', String(Number(ageLimit)));

  // Đánh chỉ số actors[i] để multer append-field luôn parse thành mảng kể cả khi chỉ có 1 diễn viên.
  const actors = parseActorsText(values.actorsText);
  actors.forEach((actor, index) => {
    formData.append(`actors[${index}]`, actor);
  });

  return formData;
}

/**
 * Đóng gói dữ liệu form thành JSON sạch khi không upload tệp poster mới.
 */
export function buildMovieJsonPayload(
  values: AdminMovieFormValues,
  isEdit: boolean,
): AdminMovieJsonPayload {
  const actors = parseActorsText(values.actorsText);
  const payload: AdminMovieJsonPayload = {
    name: values.name.trim(),
    genre: values.genre.trim(),
    duration: Number(values.duration),
    status: values.status,
  };

  const description = values.description.trim();
  const director = values.director.trim();
  const language = values.language.trim();
  const trailerUrl = values.trailerUrl.trim();
  const posterUrl = values.posterUrl.trim();
  const releaseDate = values.releaseDate.trim();
  const screeningEndDate = values.screeningEndDate.trim();
  const ageLimit = values.ageLimit.trim();

  if (isEdit) {
    payload.description = description;
    payload.director = director;
    payload.language = language;
    payload.trailerUrl = trailerUrl;
    payload.actors = actors;
    payload.releaseDate = releaseDate || null;
    payload.screeningEndDate = screeningEndDate || null;
    payload.ageLimit = ageLimit ? Number(ageLimit) : null;
    // Chỉ gửi posterUrl nếu người dùng nhập URL mới; bỏ qua khi rỗng để BE giữ nguyên poster cũ.
    if (posterUrl) payload.posterUrl = posterUrl;
  } else {
    if (description) payload.description = description;
    if (director) payload.director = director;
    if (language) payload.language = language;
    if (trailerUrl) payload.trailerUrl = trailerUrl;
    if (posterUrl) payload.posterUrl = posterUrl;
    if (releaseDate) payload.releaseDate = releaseDate;
    if (screeningEndDate) payload.screeningEndDate = screeningEndDate;
    if (ageLimit) payload.ageLimit = Number(ageLimit);
    if (actors.length > 0) payload.actors = actors;
  }

  return payload;
}

/** Lấy chi tiết 1 phim đầy đủ (gồm screeningEndDate) trước khi mở form chỉnh sửa. */
export async function fetchAdminMovieDetail(
  movieId: number,
  signal?: AbortSignal,
): Promise<AdminMovieRecord> {
  const response = await httpClient.get<IApiResponse<AdminMovieRecord>>(
    `/movies/get-movie/${movieId}`,
    { signal },
  );
  return unwrapApiData(response.data);
}

/** Tạo phim mới kèm tải tệp poster lên Cloudinary (nếu có) hoặc URL ảnh. */
export async function createAdminMovie(
  values: AdminMovieFormValues,
  posterFile: File | null,
): Promise<AdminMovieRecord> {
  const body = posterFile
    ? buildMovieFormData(values, posterFile, false)
    : buildMovieJsonPayload(values, false);
  const response = await httpClient.post<IApiResponse<AdminMovieRecord>>(
    '/movies/create-movie',
    body,
  );
  return unwrapApiData(response.data);
}

/** Cập nhật thông tin phim; giữ nguyên poster hiện tại nếu không chọn tệp hoặc URL mới. */
export async function updateAdminMovie(
  movieId: number,
  values: AdminMovieFormValues,
  posterFile: File | null,
  isConfirmed: boolean,
): Promise<AdminMovieRecord> {
  // Có ảnh thì gửi dạng form, không có thì gửi JSON; cả hai đều kèm cờ xác nhận.
  const form = posterFile ? buildMovieFormData(values, posterFile, true) : null;
  form?.append('isConfirmed', String(isConfirmed));
  const body = form ?? { ...buildMovieJsonPayload(values, true), isConfirmed };
  const response = await httpClient.put<IApiResponse<AdminMovieRecord>>(
    `/movies/update-movie/${movieId}`,
    body,
  );
  return unwrapApiData(response.data);
}

/** Chuyển nhanh trạng thái phim sang Đã ngừng chiếu khi phim đang gắn suất chiếu không thể xóa cứng. */
export async function hideAdminMovie(movieId: number, isConfirmed: boolean): Promise<AdminMovieRecord> {
  const response = await httpClient.put<IApiResponse<AdminMovieRecord>>(
    `/movies/update-movie/${movieId}`,
    { status: 'STOPPED', isConfirmed },
  );
  return unwrapApiData(response.data);
}

/** Xóa vĩnh viễn phim (chỉ ADMIN và chỉ thành công khi phim chưa gắn suất chiếu hay khuyến mãi). */
export async function deleteAdminMovie(movieId: number): Promise<void> {
  await httpClient.delete<IApiResponse<null>>(`/movies/delete-movie/${movieId}`);
}
