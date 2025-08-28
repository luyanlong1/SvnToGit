import React from 'react';
import { Typography, Card, Steps, Button } from 'antd';
import { Link } from 'react-router-dom';

const { Title, Paragraph } = Typography;
const { Step } = Steps;

const HomePage = () => {
  return (
    <div>
      <Typography>
        <Title level={2}>SVN到Git迁移工具</Title>
        <Paragraph>
          这是一个用于将SVN仓库迁移到Git仓库的工具，支持批量迁移，并保留原始提交记录。
        </Paragraph>
      </Typography>

      <Card title="使用步骤" style={{ marginTop: 20 }}>
        <Steps direction="vertical" current={0}>
          <Step title="配置账号" description="配置SVN和Git的账号信息，确保迁移过程中不需要重复输入。" />
          <Step title="输入SVN地址" description="输入SVN仓库地址或上传包含多个SVN地址的文本文件。" />
          <Step title="开始迁移" description="点击开始迁移按钮，系统将自动完成迁移过程。" />
          <Step title="查看结果" description="迁移完成后，可以查看迁移结果和日志。" />
        </Steps>
      </Card>

      <div style={{ marginTop: 20, textAlign: 'center' }}>
        <Link to="/config">
          <Button type="primary" size="large">
            开始使用
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default HomePage;