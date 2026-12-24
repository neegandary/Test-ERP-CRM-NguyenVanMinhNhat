import type { Request, Response } from 'express';
import * as service from './order.service.js';
import {
  changeStatusSchema,
  listOrdersSchema,
  orderIdSchema,
  orderInputSchema,
  reportQuerySchema,
} from './order.validation.js';

export async function listOrders(req: Request, res: Response) {
  res.json(await service.listOrders(listOrdersSchema.parse(req.query)));
}

export async function getOrder(req: Request, res: Response) {
  res.json({ data: await service.getOrder(orderIdSchema.parse(req.params.id)) });
}

export async function createOrder(req: Request, res: Response) {
  const order = await service.createOrder(orderInputSchema.parse(req.body));
  res.status(201).json({ data: order });
}

export async function updateOrder(req: Request, res: Response) {
  const id = orderIdSchema.parse(req.params.id);
  const input = orderInputSchema.parse(req.body);
  res.json({ data: await service.updateOrder(id, input) });
}

export async function changeStatus(req: Request, res: Response) {
  const id = orderIdSchema.parse(req.params.id);
  const { status } = changeStatusSchema.parse(req.body);
  res.json({ data: await service.changeOrderStatus(id, status) });
}

export async function getDailyRevenue(req: Request, res: Response) {
  res.json(await service.getDailyRevenue(reportQuerySchema.parse(req.query)));
}
