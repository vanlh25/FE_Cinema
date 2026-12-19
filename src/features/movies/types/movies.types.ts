import type { IPaginationMeta } from '../../../core/types/api.types';

// Khớp enum Movie của server; nhãn hiển thị dùng tiếng Việt.
export const MOVIE_STATUS_LABELS = {
  NOW_SHOWING: 'Đang chiếu',
  COMING_SOON: 'Sắp chiếu',
  STOPPED: 'Đã ngừng chiếu',
};

// Kiểu trạng thái suy ra từ danh sách giá trị hợp lệ.
export type MovieStatus = keyof typeof MOVIE_STATUS_LABELS;

// Chỉ liệt kê các cột server hỗ trợ; tất cả đều sắp xếp giảm dần.
export const MOVIE_SORT_LABELS = {
  id: 'Mặc định',
  createdAt: 'Mới thêm',
  releaseDate: 'Khởi chiếu (giảm)',
  title: 'Tên phim (Z–A)',
  durationMinutes: 'Thời lượng (giảm)',
};

// Kiểu cột sắp xếp sau khi chuẩn hóa tên thay thế của API.
export type MovieSort = keyof typeof MOVIE_SORT_LABELS;

// Bộ lọc đã chuẩn hóa, dùng chung cho URL, cache và API.
export interface MovieListQuery {
  // Từ khóa đã bỏ khoảng trắng ở hai đầu.
  search: string;
  // Các giá trị thể loại cần khớp chính xác.
  genres: string[];
  // Chuỗi rỗng là mọi trạng thái, không gửi lên API.
  status: MovieStatus | '';
  // Tên cột sắp xếp đã kiểm tra.
  sortBy: MovieSort;
  // Trang hiện tại bắt đầu từ 1.
  page: number;
  // Số phim yêu cầu từ server trên một trang.
  pageSize: number;
}

// Tương tác với bộ lọc không thay đổi kích thước trang của deep link.
export type MovieFiltersUpdate = Partial<Omit<MovieListQuery, 'page' | 'pageSize'>>;

// Phần dữ liệu danh sách được dùng ở màn hình này, khớp JSON của MovieService.
export interface MovieListItem {
  // Khóa ổn định khi hiển thị các thẻ.
  id: number;
  // API danh sách trả name thay cho title của API Trang chủ.
  name: string;
  // Hai trường ảnh có thể rỗng với dữ liệu cũ.
  posterUrl: string | null;
  // Tên thay thế cho poster trong hợp đồng danh sách.
  imageUrl: string | null;
  // Một chuỗi thể loại theo đúng giá trị lưu trong cơ sở dữ liệu.
  genre: string;
  // Thời lượng theo phút.
  durationMinutes: number;
  // Mức giới hạn độ tuổi có thể chưa được nhập.
  ageLimit: number | null;
  // Trạng thái phim do server quản lý.
  status: MovieStatus;
}

// Giữ metadata cạnh danh sách, không tự suy luận tổng số trang từ trang hiện tại.
export interface MovieListResult {
  // Dữ liệu phim đã lọc và sắp xếp ở server.
  movies: MovieListItem[];
  // Tổng số phim, tổng số trang và thông tin trang hiện tại.
  pagination: IPaginationMeta;
}

// Endpoint chi tiết trả title (không phải name) và metadata có thể chưa được nhập.
export interface MovieDetail {
  // ID của bản ghi phim.
  id: number;
  // Tựa phim chính thức.
  title: string;
  // Thể loại theo dữ liệu catalog.
  genre: string;
  // Thời lượng theo phút.
  durationMinutes: number;
  // Trạng thái thực tế do server quản lý.
  status: MovieStatus;
  // Poster và trailer có thể chưa được cung cấp.
  posterUrl: string | null;
  trailerUrl: string | null;
  // Nội dung văn bản, không render HTML.
  description: string | null;
  // Thông tin người làm phim.
  director: string | null;
  cast: string | null;
  // Ngày lịch và các thuộc tính trình chiếu.
  releaseDate: string | null;
  language: string | null;
  ageLimit: number | null;
}
