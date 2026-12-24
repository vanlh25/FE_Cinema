import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import { REFUND_REASON_LABELS, type RefundReason } from '../../booking/services/refund';
import type { AdminRefund, CompleteRefundValues, RefundListResult, RefundQuery } from '../types/adminRefunds.types';

// Số khoản mỗi trang
const PAGE_SIZE = 10;

/** Nhận biết lý do hợp lệ, vì địa chỉ trang có thể bị sửa tay. */
function isRefundReason(value: string): value is RefundReason {
  return value in REFUND_REASON_LABELS;
}

/** Đọc bộ lọc từ địa chỉ trang; mặc định hiện khoản chờ hoàn vì đó là việc cần làm. */
export function parseRefundQuery(params: URLSearchParams): RefundQuery {
  const status = params.get('status');
  const reason = params.get('reason') ?? '';
  const page = Number(params.get('page'));
  return {
    status: status === 'REFUNDED' || status === 'ALL' ? status : 'PENDING',
    reason: isRefundReason(reason) ? reason : '',
    search: (params.get('search') ?? '').trim().slice(0, 100),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

/** Ghi bộ lọc lên địa chỉ trang, bỏ các giá trị mặc định cho gọn. */
export function serializeRefundQuery(query: RefundQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.status !== 'PENDING') params.set('status', query.status);
  if (query.reason) params.set('reason', query.reason);
  if (query.search) params.set('search', query.search);
  if (query.page > 1) params.set('page', String(query.page));
  return params;
}

/** Tải danh sách khoản hoàn theo bộ lọc. */
export async function fetchRefunds(query: RefundQuery, signal: AbortSignal): Promise<RefundListResult> {
  const { data } = await httpClient.get<IApiResponse<AdminRefund[]>>('/refunds', {
    // Giá trị undefined không được gửi lên máy chủ
    params: {
      page: query.page,
      pageSize: PAGE_SIZE,
      status: query.status === 'ALL' ? undefined : query.status,
      reason: query.reason || undefined,
      search: query.search || undefined,
    },
    signal,
  });
  const refunds = unwrapApiData(data);
  // Thiếu phân trang thì không biết còn bao nhiêu khoản, coi là lỗi
  if (!data.pagination) throw new AppApiError('Không nhận được thông tin phân trang.', 502, 'MISSING_PAGINATION');
  return { refunds, pagination: data.pagination };
}

/** Ghi nhận đã chuyển tiền cho khách. */
export async function completeRefund(refundId: number, values: CompleteRefundValues): Promise<void> {
  await httpClient.post<IApiResponse<null>>(`/refunds/${refundId}/complete`, {
    refundCode: values.refundCode,
    // Bỏ ghi chú trống thay vì lưu chuỗi rỗng
    note: values.note || undefined,
  });
}
