import { BarChartOutlined, FileTextOutlined, ShopOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { OrdersPage } from './pages/OrdersPage';
import { ReportsPage } from './pages/ReportsPage';

export default function App() {
  const [page, setPage] = useState<'orders' | 'reports'>('orders');
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="OrderDesk trang chủ">
          <span className="brand-icon">
            <ShopOutlined />
          </span>
          OrderDesk<span className="brand-period">.</span>
        </a>
        <div className="workspace-label">KHÔNG GIAN LÀM VIỆC</div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          <button
            className={page === 'orders' ? 'active' : ''}
            aria-label="Đơn hàng"
            aria-current={page === 'orders' ? 'page' : undefined}
            onClick={() => setPage('orders')}
          >
            <FileTextOutlined />
            Đơn hàng
          </button>
          <button
            className={page === 'reports' ? 'active' : ''}
            aria-label="Báo cáo doanh thu"
            aria-current={page === 'reports' ? 'page' : undefined}
            onClick={() => setPage('reports')}
          >
            <BarChartOutlined />
            Báo cáo doanh thu
          </button>
        </nav>
        <div className="sidebar-note">
          <span>Gọn gàng mỗi đơn hàng.</span>
          <small>Rõ ràng từng con số.</small>
        </div>
        <div className="sidebar-footer">
          <span className="workspace-avatar">O</span>
          <div>
            Quản lý bán hàng<small>Đơn hàng & doanh thu</small>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>
            Bán hàng <span className="breadcrumb-divider">/</span>
            <strong>{page === 'orders' ? 'Đơn hàng' : 'Báo cáo doanh thu'}</strong>
          </span>
          <span className="currency-label">VND · Việt Nam</span>
        </header>
        <main className="page-content">{page === 'orders' ? <OrdersPage /> : <ReportsPage />}</main>
      </div>
    </div>
  );
}
