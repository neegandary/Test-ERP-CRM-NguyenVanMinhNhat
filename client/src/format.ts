import type { OrderStatus } from './types';

export const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);

export const integer = (value: number) => new Intl.NumberFormat('vi-VN').format(value);

export const dateTime = (value: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));

export const calendarDate = (value: string) => value.split('-').reverse().join('/');

export const statusMeta: Record<OrderStatus, { label: string; color: string }> = {
  NEW: { label: 'Mới', color: 'blue' },
  DELIVERED: { label: 'Đã giao', color: 'green' },
  CANCELLED: { label: 'Hủy', color: 'default' },
};
