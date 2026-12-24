import {
  CalendarOutlined,
  CheckCircleOutlined,
  ReloadOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { Alert, Button, DatePicker, Empty, Skeleton, Space, Table, Tooltip } from 'antd';
import type { TableColumnsType } from 'antd';
import type { Dayjs } from 'dayjs';
import { useCallback, useState } from 'react';
import { api } from '../api';
import { calendarDate, integer, money } from '../format';
import type { RevenueRow } from '../types';
import { useResource } from '../useResource';

const columns: TableColumnsType<RevenueRow> = [
  { title: 'Ngày tạo đơn', dataIndex: 'date', render: calendarDate },
  { title: 'Số đơn đã giao', dataIndex: 'orderCount', align: 'right', render: integer },
  {
    title: 'Tổng thành tiền',
    dataIndex: 'totalAmount',
    align: 'right',
    render: (value: number) => <strong className="table-amount">{money(value)}</strong>,
  },
];

export function ReportsPage() {
  const [range, setRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const from = range?.[0]?.format('YYYY-MM-DD');
  const to = range?.[1]?.format('YYYY-MM-DD');
  const load = useCallback((signal: AbortSignal) => api.revenue({ from, to }, signal), [from, to]);
  const { data, error, loading, reload } = useResource(load);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">HIỆU QUẢ BÁN HÀNG</span>
          <h1>Báo cáo doanh thu</h1>
          <p>Doanh thu từ đơn đã giao, thống kê theo ngày tạo đơn.</p>
        </div>
        <Tooltip title="Tải lại báo cáo">
          <Button icon={<ReloadOutlined spin={loading} />} onClick={reload}>
            Làm mới
          </Button>
        </Tooltip>
      </div>
      {error && (
        <Alert
          type="error"
          title={error}
          showIcon
          action={<Button onClick={reload}>Thử lại</Button>}
          className="page-alert"
        />
      )}
      <div className="report-summary" aria-label="Tổng quan báo cáo">
        {[
          {
            title: 'Tổng doanh thu',
            value: data ? money(data.summary.totalAmount) : '—',
            icon: <RiseOutlined />,
            className: 'revenue-stat',
          },
          {
            title: 'Đơn hàng đã giao',
            value: data ? integer(data.summary.orderCount) : '—',
            icon: <CheckCircleOutlined />,
            className: '',
          },
          {
            title: 'Ngày có doanh thu',
            value: data ? integer(data.data.length) : '—',
            icon: <CalendarOutlined />,
            className: '',
          },
        ].map((stat) => (
          <div className={`stat-block ${stat.className}`} key={stat.title}>
            <span className="stat-label">
              {stat.title}
              {stat.icon}
            </span>
            {loading ? <Skeleton.Input active size="small" /> : <strong>{stat.value}</strong>}
          </div>
        ))}
      </div>
      <section className="data-panel" aria-label="Doanh thu theo ngày">
        <div className="panel-toolbar">
          <div className="panel-title">Doanh thu theo ngày</div>
          <Space wrap>
            <span className="filter-label">Ngày tạo đơn</span>
            <DatePicker.RangePicker
              value={range}
              onChange={(dates) => setRange(dates)}
              format="DD/MM/YYYY"
              placeholder={['Từ ngày', 'Đến ngày']}
              aria-label="Khoảng ngày tạo đơn"
            />
          </Space>
        </div>
        <Table<RevenueRow>
          rowKey="date"
          columns={columns}
          dataSource={data?.data ?? []}
          loading={loading}
          scroll={{ x: 600 }}
          pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  error ? 'Chưa tải được báo cáo.' : 'Chưa có doanh thu trong khoảng ngày này.'
                }
              />
            ),
          }}
          summary={() =>
            data && data.data.length > 0 ? (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0}>
                  <strong>Tổng cộng trong khoảng đã chọn</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">
                  <strong>{integer(data.summary.orderCount)}</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">
                  <strong className="table-amount">{money(data.summary.totalAmount)}</strong>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            ) : null
          }
        />
      </section>
      <p className="page-footnote">
        <CalendarOutlined /> Múi giờ Việt Nam (UTC+7). Chỉ hiển thị ngày có đơn đã giao. Để trống bộ
        lọc để xem toàn bộ thời gian.
      </p>
    </>
  );
}
