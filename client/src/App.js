import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout, Menu } from 'antd';
import { HomeOutlined, SettingOutlined, SwapOutlined } from '@ant-design/icons';
import './App.css';

// 页面组件
import HomePage from './pages/HomePage';
import MigrationPage from './pages/MigrationPage';
import ConfigPage from './pages/ConfigPage';

const { Header, Content, Footer } = Layout;

function App() {
  return (
    <Router>
      <Layout className="layout">
        <Header>
          <div className="logo" />
          <Menu
            theme="dark"
            mode="horizontal"
            defaultSelectedKeys={['1']}
            items={[
              {
                key: '1',
                icon: <HomeOutlined />,
                label: '首页',
                path: '/',
              },
              {
                key: '2',
                icon: <SwapOutlined />,
                label: '迁移',
                path: '/migration',
              },
              {
                key: '3',
                icon: <SettingOutlined />,
                label: '配置',
                path: '/config',
              },
            ].map(item => ({
              key: item.key,
              icon: item.icon,
              label: <a href={item.path}>{item.label}</a>,
            }))}
          />
        </Header>
        <Content style={{ padding: '0 50px' }}>
          <div className="site-layout-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/migration" element={<MigrationPage />} />
              <Route path="/config" element={<ConfigPage />} />
            </Routes>
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>
          SVN到Git迁移工具 ©{new Date().getFullYear()} Created with React
        </Footer>
      </Layout>
    </Router>
  );
}

export default App;