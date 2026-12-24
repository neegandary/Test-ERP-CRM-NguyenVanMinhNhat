import {
  CheckOutlined,
  CloseOutlined,
  EditOutlined,
  LockOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Empty, Select, Space, Table, Tag, Tooltip } from 'antd';
import type { TableColumnsType } from 'antd';
import { useCallback, useState } from 'react';
import { api } from '../api';
import { OrderFormModal } from '../components/OrderFormModal';
import { dateTime, integer, money, statusMeta } from '../format';
import type { Order, OrderStatus } from '../types';
import { useResource } from '../useResource';

export function OrdersPage() {
  const { message, modal } = App.useApp();
  const [status, setStatus] = useState<OrderStatus | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formState, setFormState] = useState<{ order: Order | null } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const load = useCallback(
    (signal: AbortSignal) => api.orders({ status, page, pageSize }, signal),
    [status, page, pageSize],
  );
  const { data, loading, error, reload } = useResource(load);

  const confirmStatus = (order: Order, nextStatus: 'DELIVERED' | 'CANCELLED') => {
    const delivered = nextStatus === 'DELIVERED';
    modal.confirm({
      title: delivered ? 'Xác nhận giao đơn hàng?' : 'Xác nhận hủy đơn hàng?',
      content: `Đơn của ${order.customerName} sau khi ${delivered ? 'giao' : 'hủy'} sẽ được khóa và không thể chỉnh sửa.`,
      okText: delivered ? 'Xác nhận đã giao' : 'Hủy đơn hàng',
      cancelText: 'Quay lại',
      okButtonProps: { danger: !delivered },
      onOk: async () => {
        setBusyId(order._id);
        try {
          await api.changeStatus(order._id, nextStatus);
          void message.success(delivered ? 'Đã xác nhận giao hàng.' : 'Đã hủy đơn hàng.');
          reload();
        } catch (reason) {
          void message.error(
            reason instanceof Error ? reason.message : 'Không cập nhật được trạng thái.',
          );
          reload();
          throw reason;
        } finally {
          setBusyId(null);
        }
      },
    });
  };

  const columns: TableColumnsType<Order> = [
    {
      title: 'Đơn hàng / Khách hàng',
      key: 'customer',
      width: 220,
      render: (_, order) => (
        <div className="cell-stack">
          <strong>{order.customerName}</strong>
          <Tooltip title={order._id}>
            <span className="order-code">#{order._id.slice(-8).toUpperCase()}</span>
          </Tooltip>
        </div>
      ),
    },
    { title: 'Mặt hàng', dataIndex: 'productName', width: 190 },
    { title: 'SL', dataIndex: 'quantity', align: 'right', width: 70, render: integer },
    { title: 'Đơn giá', dataIndex: 'unitPrice', align: 'right', width: 140, render: money },
    {
      title: 'Thành tiền',
      dataIndex: 'totalAmount',
      align: 'right',
      width: 150,
      render: (value: number) => <strong className="table-amount">{money(value)}</strong>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      width: 110,
      render: (value: OrderStatus) => (
        <Tag color={statusMeta[value].color}>{statusMeta[value].label}</Tag>
      ),
    },
    { title: 'Ngày tạo', dataIndex: 'createdAt', width: 155, render: dateTime },
    {
      title: 'Thao tác',
      key: 'actions',
      fixed: 'right',
      width: 138,
      render: (_, order) =>
        order.status === 'NEW' ? (
          <Space size={2}>
            <Tooltip title="Sửa đơn hàng">
              <Button
                type="text"
                icon={<EditOutlined />}
                aria-label={`Sửa đơn của ${order.customerName}`}
                onClick={() => setFormState({ order })}
                disabled={busyId === order._id}
              />
            </Tooltip>
            <Tooltip title="Đánh dấu đã giao">
              <Button
                type="text"
                className="deliver-action"
                icon={<CheckOutlined />}
                aria-label={`Giao đơn của ${order.customerName}`}
                onClick={() => confirmStatus(order, 'DELIVERED')}
                disabled={busyId === order._id}
              />
            </Tooltip>
            <Tooltip title="Hủy đơn hàng">
              <Button
                type="text"
                danger
                icon={<CloseOutlined />}
                aria-label={`Hủy đơn của ${order.customerName}`}
                onClick={() => confirmStatus(order, 'CANCELLED')}
                disabled={busyId === order._id}
              />
            </Tooltip>
          </Space>
        ) : (
          <span className="locked-state">
            <LockOutlined /> Đã khóa
          </span>
        ),
    },
  ];

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">QUẢN LÝ BÁN HÀNG</span>
          <h1>Đơn hàng</h1>
          <p>Theo dõi đơn từ lúc tạo đến khi hoàn tất.</p>
        </div>
        <Button
          type="primary"
          aria-label="Tạo đơn hàng"
          icon={<PlusOutlined />}
          onClick={() => setFormState({ order: null })}
        >
          Tạo đơn hàng
        </Button>
      </div>
      {error && (
        <Alert
          type="error"
          showIcon
          title={error}
          action={<Button onClick={reload}>Thử lại</Button>}
          className="page-alert"
        />
      )}
      <section className="data-panel" aria-label="Danh sách đơn hàng">
        <div className="panel-toolbar">
          <div className="panel-title">
            Danh sách đơn hàng <span className="count-badge">{data?.pagination.total ?? '—'}</span>
          </div>
          <Space wrap>
            <Select
              aria-label="Lọc trạng thái"
              value={status ?? 'ALL'}
              className="status-filter"
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                ...Object.entries(statusMeta).map(([value, meta]) => ({
                  value,
                  label: meta.label,
                })),
              ]}
              onChange={(value) => {
                setStatus(value === 'ALL' ? undefined : (value as OrderStatus));
                setPage(1);
              }}
            />
            <Tooltip title="Tải lại danh sách">
              <Button
                icon={<ReloadOutlined spin={loading} />}
                aria-label="Tải lại danh sách"
                onClick={reload}
              />
            </Tooltip>
          </Space>
        </div>
        <Table<Order>
          rowKey="_id"
          columns={columns}
          dataSource={data?.data ?? []}
          loading={loading}
          scroll={{ x: 1273 }}
          pagination={{
            current: page,
            pageSize,
            total: data?.pagination.total ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (total) => `${integer(total)} đơn hàng`,
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  error
                    ? 'Chưa tải được danh sách đơn hàng.'
                    : status
                      ? 'Không có đơn hàng ở trạng thái này.'
                      : 'Chưa có đơn hàng. Tạo đơn đầu tiên để bắt đầu.'
                }
              />
            ),
          }}
        />
      </section>
      <div className="page-footnote">
        <LockOutlined /> Đơn đã giao hoặc hủy được khóa để giữ nguyên thông tin.
      </div>
      {formState && (
        <OrderFormModal
          order={formState.order}
          onClose={() => setFormState(null)}
          onSaved={() => {
            if (!formState.order) {
              setStatus(undefined);
              setPage(1);
            }
            setFormState(null);
            reload();
          }}
        />
      )}
    </>
  );
}
