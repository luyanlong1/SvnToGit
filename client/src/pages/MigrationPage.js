import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Upload, Card, message, Typography, Table, Tag, Space, Modal } from 'antd';
import { UploadOutlined, SwapOutlined, DeleteOutlined, InfoCircleOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title, Paragraph } = Typography;
const { TextArea } = Input;

const MigrationPage = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [authorMappingFileList, setAuthorMappingFileList] = useState([]);
  const [migrationList, setMigrationList] = useState([]);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentMigration, setCurrentMigration] = useState(null);

  // 获取迁移任务列表
  const fetchMigrations = async () => {
    try {
      setFetchLoading(true);
      const res = await axios.get('/api/migration');
      setMigrationList(res.data || []);
    } catch (err) {
      console.error('获取迁移任务列表失败', err);
      message.error('获取迁移任务列表失败: ' + (err.response?.data?.message || err.message));
    } finally {
      setFetchLoading(false);
    }
  };

  // 组件加载时获取任务列表
  useEffect(() => {
    fetchMigrations();

    // 设置定时刷新，每10秒刷新一次
    const intervalId = setInterval(() => {
      fetchMigrations();
    }, 10000);

    // 组件卸载时清除定时器
    return () => clearInterval(intervalId);
  }, []);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const formData = new FormData();
      
      // 如果有上传SVN地址文件
      if (fileList.length > 0) {
        formData.append('file', fileList[0]);
      }
      
      // 如果有上传作者映射文件
      if (authorMappingFileList.length > 0) {
        formData.append('authorMappingFile', authorMappingFileList[0]);
      }
      
      // 如果有手动输入的SVN地址
      if (values.svnUrls) {
        formData.append('svnUrls', values.svnUrls);
      }

      const res = await axios.post('/api/migration/start', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      message.success('迁移任务已提交');
      setMigrationList(prev => [...prev, ...res.data.migrations]);
    } catch (err) {
      console.error('提交迁移任务失败', err);
      message.error('提交迁移任务失败: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'SVN地址',
      dataIndex: 'svnUrl',
      key: 'svnUrl',
      ellipsis: true,
    },
    {
      title: 'Git仓库',
      dataIndex: 'gitRepo',
      key: 'gitRepo',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        let color = 'blue';
        if (status === 'completed') {
          color = 'green';
        } else if (status === 'failed') {
          color = 'red';
        } else if (status === 'in_progress') {
          color = 'orange';
        }
        return <Tag color={color}>{status.toUpperCase()}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button 
            type="link" 
            icon={<InfoCircleOutlined />} 
            onClick={() => showDetail(record)}
          >
            详情
          </Button>
          <Button 
            type="link" 
            icon={<DeleteOutlined />} 
            onClick={() => handleDelete(record.id)}
            disabled={record.status === 'in_progress'}
          >
            删除
          </Button>
        </Space>
      ),
    },
  ];

  const handleDelete = async (id) => {
    try {
      await axios.delete(`/api/migration/${id}`);
      setMigrationList(prev => prev.filter(item => item.id !== id));
      message.success('删除成功');
    } catch (err) {
      console.error('删除失败', err);
      message.error('删除失败: ' + (err.response?.data?.message || err.message));
    }
  };

  // 显示迁移任务详情
  const showDetail = async (record) => {
    try {
      const res = await axios.get(`/api/migration/${record.id}`);
      setCurrentMigration(res.data);
      setDetailVisible(true);
    } catch (err) {
      console.error('获取详情失败', err);
      message.error('获取详情失败: ' + (err.response?.data?.message || err.message));
    }
  };

  const uploadProps = {
    beforeUpload: (file) => {
      if (file.type !== 'text/plain') {
        message.error('只能上传TXT文件!');
        return Upload.LIST_IGNORE;
      }
      setFileList([file]);
      return false;
    },
    fileList,
    onRemove: () => {
      setFileList([]);
    },
  };

  const authorMappingUploadProps = {
    beforeUpload: (file) => {
      if (file.type !== 'text/plain') {
        message.error('只能上传TXT文件!');
        return Upload.LIST_IGNORE;
      }
      setAuthorMappingFileList([file]);
      return false;
    },
    fileList: authorMappingFileList,
    onRemove: () => {
      setAuthorMappingFileList([]);
    },
  };

  return (
    <div>
      <Title level={2}>SVN到Git迁移</Title>
      <Paragraph>
        您可以输入SVN地址或上传包含SVN地址的TXT文件进行批量迁移。每行一个SVN地址。
      </Paragraph>

      <Card title="迁移配置" style={{ marginTop: 20 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
        >
          <Form.Item
            label="SVN地址"
            name="svnUrls"
            rules={[
              {
                validator: (_, value) => {
                  if (!value && fileList.length === 0) {
                    return Promise.reject('请输入SVN地址或上传TXT文件');
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <TextArea 
              rows={4} 
              placeholder="请输入SVN地址，每行一个。例如：\nhttps://svn.example.com/repo1\nhttps://svn.example.com/repo2" 
            />
          </Form.Item>

          <Form.Item label="或上传SVN地址文件">
            <Upload {...uploadProps}>
              <Button icon={<UploadOutlined />}>选择文件</Button>
            </Upload>
          </Form.Item>

          <Form.Item label="作者映射文件（可选）">
            <Upload {...authorMappingUploadProps}>
              <Button icon={<UploadOutlined />}>选择作者映射文件</Button>
            </Upload>
            <div style={{ marginTop: 8, color: '#888' }}>
              每行一个映射，格式为：SVN用户名 = Git用户名 &lt;邮箱&gt;
            </div>
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<SwapOutlined />}
            >
              开始迁移
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card 
        title="迁移任务列表" 
        style={{ marginTop: 20 }}
        extra={
          <Button 
            onClick={fetchMigrations} 
            loading={fetchLoading}
            icon={<SwapOutlined />}
          >
            刷新
          </Button>
        }
      >
        <Table 
          columns={columns} 
          dataSource={migrationList} 
          rowKey="id" 
          pagination={{ pageSize: 10 }}
          loading={fetchLoading}
        />
      </Card>

      {/* 迁移任务详情模态框 */}
      <Modal
        title="迁移任务详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>
            关闭
          </Button>
        ]}
        width={700}
      >
        {currentMigration && (
          <div>
            <p><strong>SVN地址:</strong> {currentMigration.svnUrl}</p>
            <p><strong>Git仓库:</strong> {currentMigration.gitRepo}</p>
            <p>
              <strong>状态:</strong> 
              <Tag 
                color={
                  currentMigration.status === 'completed' ? 'green' : 
                  currentMigration.status === 'failed' ? 'red' : 
                  currentMigration.status === 'in_progress' ? 'orange' : 'blue'
                }
              >
                {currentMigration.status.toUpperCase()}
              </Tag>
            </p>
            <p><strong>创建时间:</strong> {new Date(currentMigration.createdAt).toLocaleString()}</p>
            <p><strong>更新时间:</strong> {new Date(currentMigration.updatedAt).toLocaleString()}</p>
            
            <Card title="迁移日志" style={{ marginTop: 16 }}>
              <pre style={{ maxHeight: '300px', overflow: 'auto' }}>
                {currentMigration.message || '无日志信息'}
              </pre>
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MigrationPage;