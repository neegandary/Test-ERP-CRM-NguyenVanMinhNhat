import mongoose from 'mongoose';
import { config } from './config.js';
import { Order } from './orders/order.model.js';
import { createOrder, changeOrderStatus } from './orders/order.service.js';

// Append demo orders only to an empty database. Never delete the reviewer's existing data.
try {
  await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  if (await Order.exists({})) {
    console.log('Database đã có đơn hàng. Bỏ qua dữ liệu mẫu.');
  } else {
    const examples = [
      {
        customerName: 'Công ty Minh An',
        productName: 'Giấy in A4 Double A',
        quantity: 12,
        unitPrice: 85000,
        daysAgo: 0,
        status: 'NEW',
      },
      {
        customerName: 'Nhà sách Bình Minh',
        productName: 'Sổ tay bìa da A5',
        quantity: 30,
        unitPrice: 65000,
        daysAgo: 0,
        status: 'DELIVERED',
      },
      {
        customerName: 'Văn phòng Kiến Việt',
        productName: 'Bút bi Thiên Long',
        quantity: 100,
        unitPrice: 5000,
        daysAgo: 0,
        status: 'NEW',
      },
      {
        customerName: 'Công ty Thiên Phúc',
        productName: 'Bìa hồ sơ A4',
        quantity: 50,
        unitPrice: 12000,
        daysAgo: 1,
        status: 'DELIVERED',
      },
      {
        customerName: 'Studio Mộc',
        productName: 'Giấy mỹ thuật',
        quantity: 20,
        unitPrice: 45000,
        daysAgo: 1,
        status: 'DELIVERED',
      },
      {
        customerName: 'Cửa hàng An Nhiên',
        productName: 'Túi giấy kraft',
        quantity: 200,
        unitPrice: 3500,
        daysAgo: 1,
        status: 'CANCELLED',
      },
      {
        customerName: 'Trường Mầm non Hoa Mai',
        productName: 'Bộ bút màu 24 màu',
        quantity: 40,
        unitPrice: 78000,
        daysAgo: 2,
        status: 'DELIVERED',
      },
      {
        customerName: 'Công ty Nam Sơn',
        productName: 'Kẹp tài liệu',
        quantity: 60,
        unitPrice: 18000,
        daysAgo: 2,
        status: 'NEW',
      },
      {
        customerName: 'Văn phòng Đại Phát',
        productName: 'Giấy note 5 màu',
        quantity: 25,
        unitPrice: 22000,
        daysAgo: 3,
        status: 'DELIVERED',
      },
      {
        customerName: 'Tiệm cà phê Góc Nhỏ',
        productName: 'Sổ ghi đơn',
        quantity: 15,
        unitPrice: 28000,
        daysAgo: 4,
        status: 'DELIVERED',
      },
      {
        customerName: 'Công ty Hưng Thịnh',
        productName: 'Phong bì A5',
        quantity: 300,
        unitPrice: 1500,
        daysAgo: 4,
        status: 'CANCELLED',
      },
      {
        customerName: 'Cửa hàng Thanh Trúc',
        productName: 'Băng keo trong',
        quantity: 24,
        unitPrice: 16000,
        daysAgo: 5,
        status: 'DELIVERED',
      },
    ] as const;

    for (const example of examples) {
      const { daysAgo, status, ...input } = example;
      const order = await createOrder(input);
      // Fixtures have historical creation dates; the public API never accepts createdAt.
      const createdAt = new Date(Date.now() - daysAgo * 86400000);
      await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt } });
      if (status !== 'NEW') await changeOrderStatus(order._id.toString(), status);
    }
    console.log('Đã thêm 12 đơn mẫu. Có đủ trạng thái và nhiều ngày doanh thu.');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
