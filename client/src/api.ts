import type { Order, OrderInput, OrderList, OrderStatus, RevenueReport } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options?.headers },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Không kết nối được máy chủ. Vui lòng thử lại.', 0);
  }
  const body = await response.json();
  if (!response.ok) {
    throw new ApiError(
      body.error?.message ?? 'Có lỗi xảy ra.',
      response.status,
      body.error?.fields,
    );
  }
  return body;
}

export const api = {
  orders(query: { page: number; pageSize: number; status?: OrderStatus }, signal?: AbortSignal) {
    const params = new URLSearchParams({
      page: String(query.page),
      pageSize: String(query.pageSize),
    });
    if (query.status) params.set('status', query.status);
    return request<OrderList>(`/orders?${params}`, { signal });
  },
  createOrder(input: OrderInput) {
    return request<{ data: Order }>('/orders', { method: 'POST', body: JSON.stringify(input) });
  },
  updateOrder(id: string, input: OrderInput) {
    return request<{ data: Order }>(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },
  changeStatus(id: string, status: 'DELIVERED' | 'CANCELLED') {
    return request<{ data: Order }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
  revenue(query: { from?: string; to?: string }, signal?: AbortSignal) {
    const params = new URLSearchParams();
    if (query.from) params.set('from', query.from);
    if (query.to) params.set('to', query.to);
    return request<RevenueReport>(`/reports/daily-revenue?${params}`, { signal });
  },
};
