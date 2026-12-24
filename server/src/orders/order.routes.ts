import { Router } from 'express';
import * as controller from './order.controller.js';

export const orderRouter = Router();

orderRouter.get('/', controller.listOrders);
orderRouter.post('/', controller.createOrder);
orderRouter.get('/:id', controller.getOrder);
orderRouter.put('/:id', controller.updateOrder);
orderRouter.patch('/:id/status', controller.changeStatus);
