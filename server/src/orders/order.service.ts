import { REPORT_TIMEZONE } from '../config.js';
import { AppError } from '../errors.js';
import { Order, type OrderStatus } from './order.model.js';
import type { OrderInput } from './order.validation.js';

export async function listOrders(query: { status?: OrderStatus; page: number; pageSize: number }) {
  const filter = query.status ? { status: query.status } : {};
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize)
      .lean(),
    Order.countDocuments(filter),
  ]);
  return { data: orders, pagination: { page: query.page, pageSize: query.pageSize, total } };
}

export async function getOrder(id: string) {
  const order = await Order.findById(id).lean();
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.');
  return order;
}

export async function createOrder(input: OrderInput) {
  return Order.create({
    ...input,
    totalAmount: input.quantity * input.unitPrice,
    status: 'NEW',
  });
}

async function throwUpdateError(id: string): Promise<never> {
  const exists = await Order.exists({ _id: id });
  if (!exists) throw new AppError(404, 'ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng.');
  throw new AppError(409, 'ORDER_LOCKED', 'Đơn đã giao hoặc đã hủy, không thể thay đổi.');
}

export async function updateOrder(id: string, input: OrderInput) {
  // PUT replaces all four editable fields, so totalAmount uses one consistent input.
  // Check status in the write itself: another request may have just finalized this order.
  const order = await Order.findOneAndUpdate(
    { _id: id, status: 'NEW' },
    { $set: { ...input, totalAmount: input.quantity * input.unitPrice } },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!order) return throwUpdateError(id);
  return order;
}

export async function changeOrderStatus(id: string, status: 'DELIVERED' | 'CANCELLED') {
  const order = await Order.findOneAndUpdate(
    { _id: id, status: 'NEW' },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (!order) return throwUpdateError(id);
  return order;
}

export interface RevenueRow {
  date: string;
  orderCount: number;
  totalAmount: number;
}

export async function getDailyRevenue(query: { from?: string; to?: string }) {
  const match: { status: 'DELIVERED'; createdAt?: { $gte?: Date; $lt?: Date } } = {
    status: 'DELIVERED',
  };
  if (query.from || query.to) {
    const createdAt: { $gte?: Date; $lt?: Date } = {};
    if (query.from) createdAt.$gte = new Date(`${query.from}T00:00:00+07:00`);
    if (query.to) {
      // Exclusive next midnight includes the entire end date, including milliseconds.
      createdAt.$lt = new Date(new Date(`${query.to}T00:00:00+07:00`).getTime() + 86400000);
    }
    match.createdAt = createdAt;
  }

  const rows = await Order.aggregate<RevenueRow>([
    { $match: match },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: REPORT_TIMEZONE },
        },
        orderCount: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
      },
    },
    { $project: { _id: 0, date: '$_id', orderCount: 1, totalAmount: 1 } },
    { $sort: { date: -1 } },
  ]);

  const summary = rows.reduce(
    (result, row) => ({
      orderCount: result.orderCount + row.orderCount,
      totalAmount: result.totalAmount + row.totalAmount,
    }),
    { orderCount: 0, totalAmount: 0 },
  );
  if (!Number.isSafeInteger(summary.totalAmount)) {
    throw new AppError(
      422,
      'REPORT_AMOUNT_TOO_LARGE',
      'Tổng tiền quá lớn. Hãy thu hẹp khoảng ngày.',
    );
  }
  return { data: rows, summary, timezone: REPORT_TIMEZONE };
}
