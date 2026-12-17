import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { AppApiError, type IApiResponse } from '../types/api.types';
import { normalizeApiError, unwrapApiData } from './httpClient';

// Bộ Unit Test cho bộ chuẩn hóa lỗi và bóc tách dữ liệu chuẩn ApiResponse của BE_Cinema
describe('httpClient helpers', () => {
  // Kiểm tra chuẩn hóa lỗi có cấu trúc chuẩn { success: false, error: { code, message } } từ BE_Cinema
  it('chuyển đổi chính xác phản hồi lỗi chuẩn từ BE_Cinema sang AppApiError', () => {
    // Tạo đối tượng AxiosError mô phỏng phản hồi 409 Conflict từ BookingService
    const axiosError = new AxiosError(
      'Conflict',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 409,
        statusText: 'Conflict',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          error: {
            code: 'SEAT_ALREADY_HELD',
            message: 'Ghế D5 đang được người khác giữ tạm thời.',
          },
        },
      },
    );

    // Chạy hàm chuẩn hóa lỗi
    const normalized = normalizeApiError(axiosError);

    // Xác minh kết quả là AppApiError đúng status, code và message tiếng Việt
    expect(normalized).toBeInstanceOf(AppApiError);
    expect(normalized.status).toBe(409);
    expect(normalized.code).toBe('SEAT_ALREADY_HELD');
    expect(normalized.message).toBe('Ghế D5 đang được người khác giữ tạm thời.');
  });

  // Kiểm tra trường hợp lỗi mạng không có phản hồi từ máy chủ
  it('trả về mã NETWORK_ERROR và thông điệp dễ hiểu khi mất kết nối mạng', () => {
    // Tạo AxiosError không chứa response
    const networkError = new AxiosError('Network Error', 'ERR_NETWORK');
    // Chạy hàm chuẩn hóa
    const normalized = normalizeApiError(networkError);
    // Xác nhận mã lỗi và trạng thái HTTP bằng 0
    expect(normalized.status).toBe(0);
    expect(normalized.code).toBe('NETWORK_ERROR');
  });

  // Kiểm tra hàm unwrapApiData lấy đúng dữ liệu hoặc ném lỗi khi thiếu data
  it('bóc tách đúng trường data khi phản hồi thành công và ném AppApiError khi thiếu data', () => {
    // Phản hồi hợp lệ có đủ success và data
    const validResponse: IApiResponse<{ id: number }> = {
      success: true,
      data: { id: 42 },
    };
    // Khẳng định trả về đúng đối tượng dữ liệu
    expect(unwrapApiData(validResponse)).toEqual({ id: 42 });

    // Phản hồi lỗi thiếu data
    const invalidResponse: IApiResponse<{ id: number }> = {
      success: false,
      message: 'Dữ liệu trống',
    };
    // Khẳng định hàm ném ra AppApiError
    expect(() => unwrapApiData(invalidResponse)).toThrow(AppApiError);
  });
});
