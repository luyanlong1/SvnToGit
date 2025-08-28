import axios from 'axios';

const API_URL = '/api';

// 配置相关API
export const configAPI = {
  // 获取配置
  getConfig: () => axios.get(`${API_URL}/config`),
  
  // 保存配置
  saveConfig: (config) => axios.post(`${API_URL}/config`, config),
};

// 迁移相关API
export const migrationAPI = {
  // 开始迁移
  startMigration: (formData) => axios.post(`${API_URL}/migration/start`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
  
  // 获取迁移列表
  getMigrations: () => axios.get(`${API_URL}/migration`),
  
  // 获取迁移详情
  getMigrationDetail: (id) => axios.get(`${API_URL}/migration/${id}`),
  
  // 删除迁移记录
  deleteMigration: (id) => axios.delete(`${API_URL}/migration/${id}`),
};