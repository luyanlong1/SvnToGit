import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, message, Typography } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Title } = Typography;

const ConfigPage = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 加载已保存的配置
    const fetchConfig = async () => {
      try {
        const res = await axios.get('/api/config');
        if (res.data) {
          form.setFieldsValue(res.data);
        }
      } catch (err) {
        console.error('加载配置失败', err);
      }
    };

    fetchConfig();
  }, [form]);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      await axios.post('/api/config', values);
      message.success('配置保存成功');
    } catch (err) {
      console.error('保存配置失败', err);
      message.error('配置保存失败: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Title level={2}>账号配置</Title>
      <Card title="SVN和Git账号配置" style={{ marginTop: 20 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          autoComplete="off"
        >
          <Form.Item
            label="SVN用户名"
            name="svnUsername"
            rules={[{ required: true, message: '请输入SVN用户名' }]}
          >
            <Input placeholder="请输入SVN用户名" />
          </Form.Item>

          <Form.Item
            label="SVN密码"
            name="svnPassword"
            rules={[{ required: true, message: '请输入SVN密码' }]}
          >
            <Input.Password placeholder="请输入SVN密码" />
          </Form.Item>

          <Form.Item
            label="Git用户名"
            name="gitUsername"
            rules={[{ required: true, message: '请输入Git用户名' }]}
          >
            <Input placeholder="请输入Git用户名" />
          </Form.Item>

          <Form.Item
            label="Git密码/Token"
            name="gitPassword"
            rules={[{ required: true, message: '请输入Git密码或Token' }]}
          >
            <Input.Password placeholder="请输入Git密码或Token" />
          </Form.Item>

          <Form.Item
            label="Git组织名称"
            name="gitOrg"
            initialValue="svnmove"
            rules={[{ required: true, message: '请输入Git组织名称' }]}
          >
            <Input placeholder="请输入Git组织名称" />
          </Form.Item>

          <Form.Item
            label="Git服务器地址"
            name="gitServer"
            rules={[{ required: true, message: '请输入Git服务器地址' }]}
          >
            <Input placeholder="例如: https://github.com 或 https://gitlab.com" />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<SaveOutlined />}
            >
              保存配置
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default ConfigPage;