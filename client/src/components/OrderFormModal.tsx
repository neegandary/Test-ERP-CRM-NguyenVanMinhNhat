import { App, Alert, Form, Input, InputNumber, Modal } from 'antd';
import { useState } from 'react';
import { api, ApiError } from '../api';
import { money } from '../format';
import type { Order, OrderInput } from '../types';

interface Props {
  order: Order | null;
  onClose: () => void;
  onSaved: () => void;
}

export function OrderFormModal({ order, onClose, onSaved }: Props) {
  const [form] = Form.useForm<OrderInput>();
  const { message } = App.useApp();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const quantity = Form.useWatch('quantity', form) ?? 0;
  const unitPrice = Form.useWatch('unitPrice', form) ?? 0;
  const total = quantity * unitPrice;

  const submit = async (input: OrderInput) => {
    setSaving(true);
    setError(null);
    try {
      // Only editable fields leave the form; never spread the entire saved order.
      const payload = {
        customerName: input.customerName.trim(),
        productName: input.productName.trim(),
        quantity: input.quantity,
        unitPrice: input.unitPrice,
      };
      if (order) await api.updateOrder(order._id, payload);
      else await api.createOrder(payload);
      void message.success(order ? 'Đã cập nhật đơn hàng.' : 'Đã tạo đơn hàng mới.');
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được đơn hàng.');
      if (reason instanceof ApiError) {
        form.setFields(
          reason.fields
            .filter(({ field }) =>
              ['customerName', 'productName', 'quantity', 'unitPrice'].includes(field),
            )
            .map(({ field, message: detail }) => ({
              name: field as keyof OrderInput,
              errors: [detail],
            })),
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={order ? 'Chỉnh sửa đơn hàng' : 'Tạo đơn hàng mới'}
      okText={order ? 'Lưu thay đổi' : 'Tạo đơn hàng'}
      cancelText="Đóng"
      confirmLoading={saving}
      onOk={() => form.submit()}
      onCancel={onClose}
      closable={!saving}
      mask={{ closable: !saving }}
      keyboard={!saving}
      cancelButtonProps={{ disabled: saving }}
      width={560}
    >
      <p className="modal-description">
        {order
          ? 'Bạn có thể cập nhật thông tin khi đơn còn ở trạng thái Mới.'
          : 'Đơn hàng sau khi tạo sẽ ở trạng thái Mới.'}
      </p>
      {error && <Alert title={error} type="error" showIcon className="form-error" />}
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={submit}
        initialValues={order ?? { quantity: 1 }}
        disabled={saving}
      >
        <Form.Item
          name="customerName"
          label="Khách hàng"
          rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên khách hàng.' }]}
        >
          <Input placeholder="Ví dụ: Công ty Minh An" maxLength={120} autoFocus />
        </Form.Item>
        <Form.Item
          name="productName"
          label="Mặt hàng"
          rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên mặt hàng.' }]}
        >
          <Input placeholder="Ví dụ: Giấy in A4" maxLength={200} />
        </Form.Item>
        <div className="form-grid">
          <Form.Item
            name="quantity"
            label="Số lượng"
            rules={[
              { required: true, message: 'Vui lòng nhập số lượng.' },
              {
                type: 'integer',
                min: 1,
                max: Number.MAX_SAFE_INTEGER,
                message: 'Nhập số nguyên dương trong giới hạn an toàn.',
              },
            ]}
          >
            <InputNumber
              min={1}
              max={Number.MAX_SAFE_INTEGER}
              precision={0}
              className="full-width"
            />
          </Form.Item>
          <Form.Item
            name="unitPrice"
            label="Đơn giá (VND)"
            rules={[
              { required: true, message: 'Vui lòng nhập đơn giá.' },
              {
                type: 'integer',
                min: 1,
                max: Number.MAX_SAFE_INTEGER,
                message: 'Nhập số nguyên dương trong giới hạn an toàn.',
              },
            ]}
          >
            <InputNumber
              min={1}
              max={Number.MAX_SAFE_INTEGER}
              precision={0}
              className="full-width"
              placeholder="0"
            />
          </Form.Item>
        </div>
        <div className="amount-preview">
          <div>
            <span>Thành tiền dự kiến</span>
            <small>Số lượng × đơn giá</small>
          </div>
          <strong>
            {Number.isSafeInteger(total) && total >= 0 ? money(total) : 'Vượt giới hạn'}
          </strong>
        </div>
      </Form>
    </Modal>
  );
}
