import { Schema, model, type InferSchemaType } from 'mongoose';

export const ORDER_STATUSES = ['NEW', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const positiveInteger = {
  type: Number,
  required: true,
  min: 1,
  max: Number.MAX_SAFE_INTEGER,
  validate: { validator: Number.isSafeInteger, message: 'Must be a safe integer' },
} as const;

const orderSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    productName: { type: String, required: true, trim: true, maxlength: 200 },
    quantity: positiveInteger,
    unitPrice: positiveInteger,
    totalAmount: positiveInteger,
    status: { type: String, enum: ORDER_STATUSES, default: 'NEW', required: true },
  },
  { timestamps: true, versionKey: false },
);

orderSchema.index({ createdAt: -1, _id: -1 });
orderSchema.index({ status: 1, createdAt: -1, _id: -1 });

export type OrderRecord = InferSchemaType<typeof orderSchema>;
export const Order = model('Order', orderSchema);
