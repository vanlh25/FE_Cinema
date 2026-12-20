import { describe, expect, it, vi } from 'vitest';
import { httpClient } from '../../../core/api/httpClient';
import { fetchShowtimeMovieOptions } from './adminShowtimesService';

// Thay client HTTP bằng hàm giả để không gọi server thật.
vi.mock('../../../core/api/httpClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../core/api/httpClient')>()),
  httpClient: { get: vi.fn() },
}));

// Tạo phản hồi giả cho một trang danh sách phim.
const buildPage = (id: number, name: string) => ({
  data: {
    success: true,
    message: 'ok',
    data: [{ id, name, durationMinutes: 100, status: 'NOW_SHOWING', screeningEndDate: null }],
    pagination: { page: 1, pageSize: 100, totalItems: 2, totalPages: 2 },
  },
});

describe('fetchShowtimeMovieOptions', () => {
  it('reads every page and uses the movie name as the option title', async () => {
    // Trang một chứa phim mới, trang hai chứa phim đang chiếu được tạo trước đó.
    vi.mocked(httpClient.get)
      .mockResolvedValueOnce(buildPage(276, 'Rear Window'))
      .mockResolvedValueOnce(buildPage(1, 'Sunrise on the Reaping'));

    // Gọi hàm cần kiểm thử.
    const options = await fetchShowtimeMovieOptions(new AbortController().signal);

    // Cả hai trang đều được đọc và tên phim không bị rỗng.
    expect(options.map((option) => option.title)).toEqual(['Rear Window', 'Sunrise on the Reaping']);
    expect(httpClient.get).toHaveBeenCalledTimes(2);
  });
});
