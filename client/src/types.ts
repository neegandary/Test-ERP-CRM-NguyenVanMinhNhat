export type OrderStatus = 'NEW' | 'DELIVERED' | 'CANCELLED';

export interface OrderInput {
  customerName: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order extends OrderInput {
  _id: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OrderList {
  data: Order[];
  pagination: { page: number; pageSize: number; total: number };
}

export interface RevenueRow {
  date: string;
  orderCount: number;
  totalAmount: number;
}

export interface RevenueReport {
  data: RevenueRow[];
  summary: { orderCount: number; totalAmount: number };
  timezone: string;
}
