import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import '../src/config.js';
import { Order } from '../src/orders/order.model.js';

const input = {
  customerName: 'Công ty Minh An',
  productName: 'Giấy in A4',
  quantity: 3,
  unitPrice: 85000,
};

beforeAll(async () => {
  const uri = process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27018/orderdesk_test';
  const dbName = new URL(uri).pathname.slice(1);
  if (!dbName.endsWith('_test')) {
    throw new Error(
      'MONGODB_TEST_URI must name a database ending with _test. Tests delete orders!',
    );
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Order.init();
});

beforeEach(async () => {
  await Order.deleteMany({});
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) await Order.deleteMany({});
  await mongoose.disconnect();
});

async function createOrder(overrides = {}) {
  const response = await request(app)
    .post('/api/orders')
    .send({ ...input, ...overrides })
    .expect(201);
  return response.body.data;
}

describe('Order creation and validation', () => {
  it('calculates total on the server and always starts NEW with server timestamps', async () => {
    const order = await createOrder({ customerName: '  Minh An  ' });
    expect(order).toMatchObject({ customerName: 'Minh An', totalAmount: 255000, status: 'NEW' });
    expect(new Date(order.createdAt).getTime()).not.toBeNaN();
    const stored = await Order.findById(order._id).lean();
    expect(stored?.totalAmount).toBe(255000);
  });

  it.each([
    ['zero quantity', { quantity: 0 }],
    ['negative quantity', { quantity: -1 }],
    ['fractional quantity', { quantity: 1.5 }],
    ['string quantity', { quantity: '3' }],
    ['null quantity', { quantity: null }],
    ['zero price', { unitPrice: 0 }],
    ['negative price', { unitPrice: -5 }],
    ['fractional price', { unitPrice: 1.5 }],
    ['string price', { unitPrice: '85000' }],
    ['unsafe integer', { quantity: Number.MAX_SAFE_INTEGER + 1 }],
    ['unsafe product', { quantity: Number.MAX_SAFE_INTEGER, unitPrice: 2 }],
    ['blank customer', { customerName: '   ' }],
    ['blank product', { productName: '' }],
    ['oversized customer name', { customerName: 'a'.repeat(121) }],
  ])('rejects %s', async (_label, overrides) => {
    const response = await request(app)
      .post('/api/orders')
      .send({ ...input, ...overrides })
      .expect(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(await Order.countDocuments()).toBe(0);
  });

  it.each(['totalAmount', 'status', 'createdAt', 'updatedAt', '_id'])(
    'rejects client-owned %s injection',
    async (field) => {
      await request(app)
        .post('/api/orders')
        .send({ ...input, [field]: 'injected' })
        .expect(400);
      expect(await Order.countDocuments()).toBe(0);
    },
  );

  it('requires all four input fields', async () => {
    await request(app).post('/api/orders').send({ customerName: 'Minh An' }).expect(400);
  });

  it('rejects invalid JSON through the common error response', async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Content-Type', 'application/json')
      .send('{ broken')
      .expect(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});

describe('Editing and status transitions', () => {
  it('edits a NEW order and recalculates the amount without changing its creation time', async () => {
    const order = await createOrder();
    const response = await request(app)
      .put(`/api/orders/${order._id}`)
      .send({ ...input, quantity: 5, unitPrice: 90000 })
      .expect(200);
    expect(response.body.data).toMatchObject({
      totalAmount: 450000,
      status: 'NEW',
      createdAt: order.createdAt,
    });
  });

  it('requires a complete edit and rejects server-owned fields on update', async () => {
    const order = await createOrder();
    await request(app).put(`/api/orders/${order._id}`).send({ quantity: 2 }).expect(400);
    await request(app)
      .put(`/api/orders/${order._id}`)
      .send({ ...input, status: 'DELIVERED' })
      .expect(400);
    await request(app)
      .put(`/api/orders/${order._id}`)
      .send({ ...input, totalAmount: 1 })
      .expect(400);
    await request(app)
      .put(`/api/orders/${order._id}`)
      .send({ ...input, quantity: 0 })
      .expect(400);
  });

  it.each(['DELIVERED', 'CANCELLED'])(
    'locks %s orders against every edit and transition',
    async (status) => {
      const order = await createOrder();
      const response = await request(app)
        .patch(`/api/orders/${order._id}/status`)
        .send({ status })
        .expect(200);
      expect(response.body.data.status).toBe(status);
      const snapshot = await Order.findById(order._id).lean();
      const edit = await request(app)
        .put(`/api/orders/${order._id}`)
        .send({ ...input, quantity: 7 })
        .expect(409);
      expect(edit.body.error.code).toBe('ORDER_LOCKED');
      for (const nextStatus of ['DELIVERED', 'CANCELLED']) {
        await request(app)
          .patch(`/api/orders/${order._id}/status`)
          .send({ status: nextStatus })
          .expect(409);
      }
      const stored = await Order.findById(order._id).lean();
      expect(stored).toEqual(snapshot);
    },
  );

  it.each(['NEW', 'SHIPPING', '', null])('rejects invalid target status %s', async (status) => {
    const order = await createOrder();
    await request(app).patch(`/api/orders/${order._id}/status`).send({ status }).expect(400);
    expect((await Order.findById(order._id))?.status).toBe('NEW');
  });

  it('rejects extra editable fields in the status endpoint', async () => {
    const order = await createOrder();
    await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .send({ status: 'DELIVERED', quantity: 100 })
      .expect(400);
  });

  it('allows exactly one of two simultaneous finalizations', async () => {
    const order = await createOrder();
    const results = await Promise.all([
      request(app).patch(`/api/orders/${order._id}/status`).send({ status: 'DELIVERED' }),
      request(app).patch(`/api/orders/${order._id}/status`).send({ status: 'CANCELLED' }),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    const winner = results.find((result) => result.status === 200)!;
    expect((await Order.findById(order._id))?.status).toBe(winner.body.data.status);
  });

  it('keeps amount consistent when editing and finalizing simultaneously', async () => {
    const order = await createOrder();
    const [edit, delivery] = await Promise.all([
      request(app)
        .put(`/api/orders/${order._id}`)
        .send({ ...input, quantity: 8, unitPrice: 100000 }),
      request(app).patch(`/api/orders/${order._id}/status`).send({ status: 'DELIVERED' }),
    ]);
    expect(delivery.status).toBe(200);
    expect([200, 409]).toContain(edit.status);
    const stored = await Order.findById(order._id).lean();
    expect(stored?.status).toBe('DELIVERED');
    expect(stored?.totalAmount).toBe(stored!.quantity * stored!.unitPrice);
    expect(stored?.totalAmount).toBe(edit.status === 200 ? 800000 : 255000);
  });

  it('distinguishes malformed IDs from missing orders', async () => {
    await request(app).get('/api/orders/not-an-id').expect(400);
    const id = new mongoose.Types.ObjectId().toString();
    await request(app).get(`/api/orders/${id}`).expect(404);
    await request(app).put(`/api/orders/${id}`).send(input).expect(404);
    await request(app).patch(`/api/orders/${id}/status`).send({ status: 'DELIVERED' }).expect(404);
  });
});

describe('Order listing', () => {
  it('paginates with deterministic sorting and filters by status', async () => {
    const first = await createOrder();
    await createOrder({ customerName: 'Khách thứ hai' });
    await request(app)
      .patch(`/api/orders/${first._id}/status`)
      .send({ status: 'DELIVERED' })
      .expect(200);
    const page = await request(app).get('/api/orders?page=1&pageSize=1').expect(200);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.pagination).toEqual({ page: 1, pageSize: 1, total: 2 });
    const filtered = await request(app).get('/api/orders?status=DELIVERED').expect(200);
    expect(filtered.body.data.map((order: { _id: string }) => order._id)).toEqual([first._id]);
    expect(filtered.body.pagination.total).toBe(1);
  });

  it.each(['page=0', 'pageSize=101', 'status=UNKNOWN', 'page=abc'])(
    'rejects invalid list query %s',
    async (query) => {
      await request(app).get(`/api/orders?${query}`).expect(400);
    },
  );
});

describe('Daily revenue', () => {
  async function fixture(status: string, createdAt: string, quantity: number, unitPrice: number) {
    await Order.collection.insertOne({
      ...input,
      quantity,
      unitPrice,
      totalAmount: quantity * unitPrice,
      status,
      createdAt: new Date(createdAt),
      updatedAt: new Date('2026-12-22T08:00:00Z'),
    });
  }

  it('counts only delivered orders by creation day in Vietnam, not update/delivery day', async () => {
    await fixture('DELIVERED', '2026-12-20T16:59:59.999Z', 2, 100000);
    await fixture('DELIVERED', '2026-12-20T17:00:00.000Z', 3, 100000);
    await fixture('DELIVERED', '2026-12-21T04:00:00.000Z', 1, 50000);
    await fixture('NEW', '2026-12-21T04:00:00.000Z', 10, 100000);
    await fixture('CANCELLED', '2026-12-21T04:00:00.000Z', 10, 100000);
    const response = await request(app).get('/api/reports/daily-revenue').expect(200);
    expect(response.body).toEqual({
      data: [
        { date: '2026-12-21', orderCount: 2, totalAmount: 350000 },
        { date: '2026-12-20', orderCount: 1, totalAmount: 200000 },
      ],
      summary: { orderCount: 3, totalAmount: 550000 },
      timezone: 'Asia/Ho_Chi_Minh',
    });
  });

  it('includes both date bounds using Vietnam midnight boundaries', async () => {
    await fixture('DELIVERED', '2026-12-20T16:59:59.999Z', 1, 100);
    await fixture('DELIVERED', '2026-12-20T17:00:00.000Z', 1, 200);
    await fixture('DELIVERED', '2026-12-21T16:59:59.999Z', 1, 300);
    await fixture('DELIVERED', '2026-12-21T17:00:00.000Z', 1, 400);
    const response = await request(app)
      .get('/api/reports/daily-revenue?from=2026-12-21&to=2026-12-21')
      .expect(200);
    expect(response.body.data).toEqual([{ date: '2026-12-21', orderCount: 2, totalAmount: 500 }]);
  });

  it('supports one-sided date filters', async () => {
    await fixture('DELIVERED', '2026-12-20T05:00:00Z', 1, 100);
    await fixture('DELIVERED', '2026-12-21T05:00:00Z', 1, 200);
    const from = await request(app).get('/api/reports/daily-revenue?from=2026-12-21').expect(200);
    expect(from.body.summary).toEqual({ orderCount: 1, totalAmount: 200 });
    const to = await request(app).get('/api/reports/daily-revenue?to=2026-12-20').expect(200);
    expect(to.body.summary).toEqual({ orderCount: 1, totalAmount: 100 });
  });

  it('rejects an unsafe revenue sum even when each individual order amount is safe', async () => {
    await fixture('DELIVERED', '2026-12-20T05:00:00Z', 1, Number.MAX_SAFE_INTEGER);
    await fixture('DELIVERED', '2026-12-21T05:00:00Z', 1, Number.MAX_SAFE_INTEGER);
    const response = await request(app).get('/api/reports/daily-revenue').expect(422);
    expect(response.body.error.code).toBe('REPORT_AMOUNT_TOO_LARGE');
  });

  it('returns empty rows and zero summary when there are no delivered orders', async () => {
    await createOrder();
    const response = await request(app).get('/api/reports/daily-revenue').expect(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.summary).toEqual({ orderCount: 0, totalAmount: 0 });
  });

  it.each(['from=2026-02-30', 'from=yesterday', 'from=2026-12-22&to=2026-12-20', 'to=2026-13-01'])(
    'rejects invalid report query %s',
    async (query) => {
      await request(app).get(`/api/reports/daily-revenue?${query}`).expect(400);
    },
  );
});
