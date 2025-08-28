const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// 确保数据目录存在
const dbDir = path.join(__dirname, '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// 数据库文件路径
const dbPath = path.join(dbDir, 'svntogit.sqlite');

// 创建数据库连接
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('数据库连接错误:', err.message);
  } else {
    console.log('已连接到SQLite数据库');
    initDatabase();
  }
});

// 初始化数据库表
function initDatabase() {
  // 配置表
  db.run(`CREATE TABLE IF NOT EXISTS config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    svnUsername TEXT,
    svnPassword TEXT,
    gitUsername TEXT,
    gitPassword TEXT,
    gitOrg TEXT DEFAULT 'svnmove',
    gitServer TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 迁移任务表
  db.run(`CREATE TABLE IF NOT EXISTS migrations (
    id TEXT PRIMARY KEY,
    svnUrl TEXT NOT NULL,
    gitRepo TEXT,
    status TEXT DEFAULT 'pending',
    message TEXT,
    authorMappingFile TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  // 作者映射表
  db.run(`CREATE TABLE IF NOT EXISTS author_mappings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    svnAuthor TEXT NOT NULL,
    gitAuthor TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  console.log('数据库表初始化完成');
}

module.exports = db;