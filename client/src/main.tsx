import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App as AntApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import 'antd/dist/reset.css';
import App from './App';
import './styles.css';

dayjs.locale('vi');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: '#21634f',
          colorInfo: '#21634f',
          colorText: '#25362f',
          colorTextSecondary: '#718078',
          colorBorder: '#dce3de',
          colorBgLayout: '#f5f7f5',
          borderRadius: 7,
          controlHeight: 38,
          fontFamily: '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        },
        components: {
          Table: {
            headerBg: '#f8faf8',
            headerColor: '#758078',
            headerSplitColor: 'transparent',
            cellPaddingBlock: 19,
          },
          Button: { primaryShadow: 'none', fontWeight: 500 },
          Modal: { titleFontSize: 20 },
        },
      }}
    >
      <AntApp>
        <App />
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
);
