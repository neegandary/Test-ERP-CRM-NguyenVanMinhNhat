import { z } from 'zod';
import { ORDER_STATUSES } from './order.model.js';

const positiveInteger = z
  .number({ error: 'Phải là một số.' })
  .int('Phải là số nguyên trong giới hạn an toàn.')
  .positive('Phải lớn hơn 0.');

// Reject server-owned fields (status, totalAmount, timestamps), even on direct API calls.
export const orderInputSchema = z
  .strictObject({
    customerName: z.string().trim().min(1, 'Vui lòng nhập khách hàng.').max(120),
    productName: z.string().trim().min(1, 'Vui lòng nhập mặt hàng.').max(200),
    quantity: positiveInteger,
    unitPrice: positiveInteger,
  })
  .refine((input) => Number.isSafeInteger(input.quantity * input.unitPrice), {
    message: 'Thành tiền vượt giới hạn số nguyên an toàn.',
    path: ['unitPrice'],
  });

export type OrderInput = z.infer<typeof orderInputSchema>;

export const orderIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Mã đơn hàng không hợp lệ.');

export const changeStatusSchema = z.strictObject({
  status: z.enum(['DELIVERED', 'CANCELLED'], {
    error: 'Chỉ được chuyển sang Đã giao hoặc Hủy.',
  }),
});

export const listOrdersSchema = z.strictObject({
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export const reportQuerySchema = z
  .strictObject({
    from: z.iso.date({ error: 'Ngày bắt đầu phải có định dạng YYYY-MM-DD.' }).optional(),
    to: z.iso.date({ error: 'Ngày kết thúc phải có định dạng YYYY-MM-DD.' }).optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'Ngày kết thúc phải từ ngày bắt đầu trở đi.',
    path: ['to'],
  });
