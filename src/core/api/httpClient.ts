import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  clearAccessToken,
  getAccessToken,
  notifySessionExpired,
  setAccessToken,
} from '../auth/tokenStore';
import { appEnv } from '../config/env';
import {
  AppApiError,
  type IApiErrorResponse,
  type IApiResponse,
} from '../types/api.types';
import type { IAuthSessionPayload } from '../types/auth.types';

// Thời gian chờ tối đa 15 giây cho mỗi request HTTP gửi tới BE_Cinema
const HTTP_TIMEOUT_MS = 15_000;
// Danh sách endpoint auth không được kích hoạt tự động làm mới token khi trả 401
const AUTH_NON_REFRESHABLE_PATHS = [
  '/auth/login',
  '/auth/google',
  '/auth/register',
  '/auth/refresh',
  '/auth/send-otp',
  '/auth/forgot-password',
];

// Mở rộng kiểu cấu hình request Axios để gắn cờ tránh vòng lặp retry vô hạn
interface IRetryableRequestConfig extends InternalAxiosRequestConfig {
  // Đánh dấu request này đã từng được thử gọi lại sau khi refresh token hay chưa
  _hasRetried?: boolean;
  // Cho phép bỏ qua cơ chế tự động gọi refresh đối với các lệnh đặc biệt
  _skipAuthRefresh?: boolean;
}

// Promise dùng chung (single-flight lock) đảm bảo nhiều request 401 cùng lúc chỉ gọi 1 lần /auth/refresh
let inFlightRefreshPromise: Promise<IAuthSessionPayload | null> | null = null;

/**
 * Kiểm tra dữ liệu phản hồi có khớp đúng cấu trúc lỗi chuẩn IApiErrorResponse của BE_Cinema hay không.
 *
 * @param payload Dữ liệu body thô từ phản hồi lỗi Axios
 * @returns true nếu payload chứa đối tượng error.code và error.message hợp lệ
 */
function isBackendErrorResponse(payload: unknown): payload is IApiErrorResponse {
  // Chặn ngay nếu payload không phải object hợp lệ
  if (typeof payload !== 'object' || payload === null) {
    return false;
  }
  // Đọc thử trường success và error theo kiểu Record an toàn
  const candidate = payload as Record<string, unknown>;
  // Xác minh trường error là một object chứa message dạng chuỗi
  if (
    candidate.success !== false ||
    typeof candidate.error !== 'object' ||
    candidate.error === null
  ) {
    return false;
  }
  // Kiểm tra trường message bên trong đối tượng error
  const errorDetail = candidate.error as Record<string, unknown>;
  // Hợp lệ khi có thông điệp dạng chuỗi không rỗng
  return typeof errorDetail.message === 'string';
}

/**
 * Chuyển đổi mọi lỗi Axios / lỗi mạng / lỗi bất ngờ thành đối tượng AppApiError thống nhất.
 *
 * @param error Ngoại lệ bất kỳ ném ra trong quá trình gọi API
 * @returns Đối tượng AppApiError chứa status, code và message tiếng Việt rõ ràng
 */
export function normalizeApiError(error: unknown): AppApiError {
  // Giữ nguyên nếu lỗi đã được chuẩn hóa trước đó
  if (error instanceof AppApiError) {
    return error;
  }

  // Xử lý lỗi phát sinh từ thư viện Axios
  if (axios.isAxiosError(error)) {
    // Lấy mã trạng thái HTTP (bằng 0 nếu mất kết nối hoặc hết timeout)
    const status = error.response?.status ?? 0;
    // Lấy phần body phản hồi từ server nếu có
    const responseData: unknown = error.response?.data;

    // Ưu tiên đọc đúng mã lỗi và thông điệp chuẩn do HttpExceptionFilter của BE_Cinema trả về
    if (isBackendErrorResponse(responseData)) {
      return new AppApiError(
        responseData.error.message,
        status,
        responseData.error.code || 'API_ERROR',
      );
    }

    // Trường hợp mất mạng hoặc hết thời gian chờ kết nối tới máy chủ
    if (status === 0) {
      return new AppApiError(
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
        0,
        'NETWORK_ERROR',
      );
    }

    // Trường hợp server trả lỗi HTTP nhưng không theo cấu trúc JSON chuẩn
    return new AppApiError(
      'Yêu cầu xử lý không thành công. Vui lòng thử lại sau.',
      status,
      `HTTP_${status}`,
    );
  }

  // Trường hợp lỗi JavaScript thông thường
  if (error instanceof Error) {
    return new AppApiError(error.message, 0, 'CLIENT_ERROR');
  }

  // Dự phòng cho mọi kiểu lỗi không xác định khác
  return new AppApiError(
    'Đã xảy ra lỗi không xác định. Vui lòng thử lại.',
    0,
    'UNKNOWN_ERROR',
  );
}

/**
 * Kiểm tra đường dẫn request có nằm trong danh sách endpoint Auth không cần auto-refresh hay không.
 *
 * @param requestUrl Chuỗi URL tương đối hoặc tuyệt đối của request
 * @returns true nếu đường dẫn thuộc nhóm Auth không nên retry refresh
 */
function shouldSkipRefreshByUrl(requestUrl: string | undefined): boolean {
  // Nếu không có URL thì bỏ qua kiểm tra an toàn
  if (!requestUrl) {
    return false;
  }
  // So khớp xem URL có chứa bất kỳ endpoint Auth nào không
  return AUTH_NON_REFRESHABLE_PATHS.some((path) => requestUrl.includes(path));
}

// Khởi tạo Axios client riêng để gọi POST /auth/refresh tránh đi vòng qua interceptor của httpClient chính
const refreshHttpClient: AxiosInstance = axios.create({
  // Gắn cùng baseURL tới BE_Cinema
  baseURL: appEnv.apiBaseUrl,
  // Bắt buộc gửi kèm HttpOnly Cookie refreshToken lên server
  withCredentials: true,
  // Thiết lập timeout chuẩn 15 giây
  timeout: HTTP_TIMEOUT_MS,
});

/**
 * Gọi POST /auth/refresh theo cơ chế single-flight (gộp các yêu cầu đồng thời vào 1 request duy nhất).
 * Chỉ khi máy chủ khẳng định phiên không còn hợp lệ (401/403) mới xóa phiên và trả về null.
 *
 * @returns Payload phiên mới gồm accessToken + user, hoặc null nếu phiên đã kết thúc
 * @throws AppApiError Khi mất mạng hoặc máy chủ lỗi, lúc này chưa biết phiên còn hay hết nên phải giữ nguyên
 */
export async function requestRefreshSession(): Promise<IAuthSessionPayload | null> {
  // Nếu đã có một lệnh refresh đang chạy thì dùng chung kết quả promise đó
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  // Khởi tạo promise gọi API làm mới phiên và lưu vào biến khóa dùng chung
  inFlightRefreshPromise = (async () => {
    try {
      // Gửi yêu cầu POST /auth/refresh kèm cookie HttpOnly refreshToken
      const response =
        await refreshHttpClient.post<IApiResponse<IAuthSessionPayload>>(
          '/auth/refresh',
        );
      // Lấy dữ liệu phiên trả về bên trong ApiResponse
      const sessionData = response.data.data;

      // Xác minh phản hồi thành công và chứa đủ accessToken cùng thông tin user
      if (!response.data.success || !sessionData?.accessToken || !sessionData.user) {
        // Dọn cờ phiên trong im lặng nếu phản hồi không hợp lệ
        clearAccessToken();
        return null;
      }

      // Lưu Access Token mới vào RAM và giữ cờ gợi ý phiên
      setAccessToken(sessionData.accessToken);
      // Trả về dữ liệu phiên mới cho nơi gọi sử dụng
      return sessionData;
    } catch (error) {
      // Đọc mã lỗi theo một dạng thống nhất
      const apiError = normalizeApiError(error);
      // Mất mạng, máy chủ khởi động lại hoặc quá tải không có nghĩa là đã đăng xuất
      if (apiError.status !== 401 && apiError.status !== 403) throw apiError;
      // Phiên thật sự kết thúc: xóa token và cờ gợi ý trong im lặng
      clearAccessToken();
      return null;
    } finally {
      // Giải phóng khóa single-flight sau khi hoàn tất để các chu kỳ sau gọi mới được
      inFlightRefreshPromise = null;
    }
  })();

  // Trả về promise làm mới phiên hiện hành
  return inFlightRefreshPromise;
}

// Khởi tạo Axios instance chính dùng chung cho toàn bộ Service Layer trong ứng dụng
export const httpClient: AxiosInstance = axios.create({
  // Địa chỉ gốc Backend đọc từ cấu hình môi trường
  baseURL: appEnv.apiBaseUrl,
  // Bật gửi cookie kèm request để tương thích luồng Refresh Token HttpOnly Cookie
  withCredentials: true,
  // Thời gian chờ tối đa 15 giây cho mỗi yêu cầu
  timeout: HTTP_TIMEOUT_MS,
  // Thiết lập header mặc định trao đổi JSON
  headers: {
    'Content-Type': 'application/json',
  },
});

// Gắn Request Interceptor: tự động đính kèm Authorization Bearer token nếu đang có trong RAM
httpClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Chuẩn hóa đối tượng headers theo kiểu AxiosHeaders để tránh lỗi kiểu trong Axios v1
    const headers = AxiosHeaders.from(config.headers);
    // Nếu payload là FormData thì gỡ Content-Type mặc định để trình duyệt tự gắn boundary multipart
    if (config.data instanceof FormData) {
      headers.delete('Content-Type');
    }
    // Đọc Access Token hiện tại từ RAM
    const token = getAccessToken();
    // Nếu có token thì gắn vào header Authorization
    if (token) {
      // Đặt header chuẩn Bearer <accessToken>
      headers.set('Authorization', `Bearer ${token}`);
    }
    // Gán lại headers đã cập nhật vào config request
    config.headers = headers;
    // Trả về config đã sẵn sàng gửi lên server
    return config;
  },
  (error: unknown) => Promise.reject(normalizeApiError(error)),
);

// Gắn Response Interceptor: tự động refresh khi gặp 401 và chuẩn hóa mọi lỗi sang AppApiError
httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // Lấy cấu hình request gốc kèm cờ retry tùy chỉnh
    const originalConfig = error.config as IRetryableRequestConfig | undefined;
    // Lấy mã trạng thái HTTP từ phản hồi lỗi
    const status = error.response?.status;

    // Kiểm tra điều kiện đủ để tự động làm mới Access Token khi gặp 401
    const canAttemptRefresh =
      status === 401 &&
      Boolean(originalConfig) &&
      !originalConfig?._hasRetried &&
      !originalConfig?._skipAuthRefresh &&
      !shouldSkipRefreshByUrl(originalConfig?.url);

    // Nếu đủ điều kiện thì thử làm mới phiên bằng cookie HttpOnly rồi gọi lại request ban đầu
    if (canAttemptRefresh && originalConfig) {
      // Đánh dấu đã thử retry để tránh lặp vô hạn nếu request mới vẫn trả 401
      originalConfig._hasRetried = true;
      // Chờ kết quả làm mới phiên theo cơ chế single-flight
      let refreshedSession: IAuthSessionPayload | null;
      try {
        refreshedSession = await requestRefreshSession();
      } catch (refreshError) {
        // Chưa kết nối được máy chủ: báo lỗi mạng cho màn hình, không coi là đăng xuất
        return Promise.reject(normalizeApiError(refreshError));
      }

      // Nếu lấy được Access Token mới thì gắn lại header và chạy lại request cũ
      if (refreshedSession?.accessToken) {
        const headers = AxiosHeaders.from(originalConfig.headers);
        headers.set('Authorization', `Bearer ${refreshedSession.accessToken}`);
        originalConfig.headers = headers;
        return httpClient.request(originalConfig);
      }

      // Nếu làm mới thất bại thì thông báo cho AuthContext dọn trạng thái người dùng
      notifySessionExpired();
    }

    // Chuyển đổi mọi lỗi còn lại thành AppApiError có cấu trúc thống nhất
    return Promise.reject(normalizeApiError(error));
  },
);

/**
 * Tiện ích bóc tách trường data từ cấu trúc chuẩn IApiResponse<T> của BE_Cinema.
 *
 * @param payload Phản hồi JSON chuẩn từ Backend
 * @returns Dữ liệu kiểu T bên trong trường data
 * @throws AppApiError Nếu success là false hoặc thiếu trường data
 */
export function unwrapApiData<T>(payload: IApiResponse<T>): T {
  // Kiểm tra phản hồi thành công và trường data khác undefined
  if (!payload.success || payload.data === undefined) {
    // Ném lỗi chuẩn hóa nếu phản hồi không hợp lệ
    throw new AppApiError(
      payload.message || 'Dữ liệu phản hồi từ máy chủ không hợp lệ.',
      500,
      'INVALID_API_RESPONSE',
    );
  }
  // Trả về dữ liệu nghiệp vụ đã xác thực kiểu T
  return payload.data;
}
