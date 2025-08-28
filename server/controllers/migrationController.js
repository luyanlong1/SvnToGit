const asyncHandler = require('express-async-handler');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const migrationService = require('../services/migrationService');

// 配置文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype !== 'text/plain') {
      return cb(new Error('只允许上传TXT文件'), false);
    }
    cb(null, true);
  },
  limits: {
    fileSize: 1024 * 1024 // 限制1MB
  }
}).fields([
  { name: 'file', maxCount: 1 },
  { name: 'authorMappingFile', maxCount: 1 }
]);

// @desc    开始迁移任务
// @route   POST /api/migration/start
// @access  Public
const startMigration = asyncHandler(async (req, res) => {
  upload(req, res, async function (err) {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: `文件上传错误: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }

    try {
      // 获取SVN地址列表
      let svnUrls = [];
      
      // 从文件中获取SVN地址
      if (req.files && req.files.file && req.files.file[0]) {
        const fileContent = fs.readFileSync(req.files.file[0].path, 'utf8');
        const lines = fileContent.split('\n').filter(line => line.trim() !== '');
        svnUrls = [...svnUrls, ...lines];
      }
      
      // 从请求体中获取SVN地址
      if (req.body.svnUrls) {
        const inputUrls = req.body.svnUrls.split('\n').filter(line => line.trim() !== '');
        svnUrls = [...svnUrls, ...inputUrls];
      }
      
      if (svnUrls.length === 0) {
        return res.status(400).json({ message: '请提供至少一个SVN地址' });
      }

      // 处理作者映射文件
      let authorMappingFilePath = null;
      if (req.files && req.files.authorMappingFile && req.files.authorMappingFile[0]) {
        authorMappingFilePath = req.files.authorMappingFile[0].path;
      }

      // 获取最新的配置
      db.get('SELECT * FROM config ORDER BY id DESC LIMIT 1', async (err, config) => {
        if (err || !config) {
          return res.status(400).json({ message: '请先配置SVN和Git账号信息' });
        }

        // 创建迁移任务
        const migrations = [];
        
        for (const svnUrl of svnUrls) {
          const id = uuidv4();
          const gitRepo = path.basename(svnUrl);
          
          // 保存到数据库
          db.run(
            'INSERT INTO migrations (id, svnUrl, gitRepo, status, authorMappingFile) VALUES (?, ?, ?, ?, ?)',
            [id, svnUrl, gitRepo, 'pending', authorMappingFilePath],
            function(err) {
              if (err) {
                console.error(`保存迁移任务失败: ${err.message}`);
              } else {
                // 启动迁移进程
                migrationService.migrate(id, svnUrl, gitRepo, config, authorMappingFilePath);
                
                migrations.push({
                  id,
                  svnUrl,
                  gitRepo,
                  status: 'pending'
                });
              }
            }
          );
        }

        // 删除上传的SVN地址文件
        if (req.files && req.files.file && req.files.file[0]) {
          fs.unlinkSync(req.files.file[0].path);
        }

        // 注意：不要删除作者映射文件，因为它会在迁移过程中使用

        res.status(201).json({
          message: `已创建${migrations.length}个迁移任务`,
          migrations
        });
      });
    } catch (error) {
      console.error('迁移任务创建失败', error);
      res.status(500).json({ message: `迁移任务创建失败: ${error.message}` });
    }
  });
});

// @desc    获取所有迁移任务
// @route   GET /api/migration
// @access  Public
const getMigrations = asyncHandler(async (req, res) => {
  db.all('SELECT * FROM migrations ORDER BY createdAt DESC', (err, rows) => {
    if (err) {
      console.error(err.message);
      res.status(500).json({ message: '获取迁移任务列表失败' });
      return;
    }
    res.json(rows || []);
  });
});

// @desc    获取迁移任务详情
// @route   GET /api/migration/:id
// @access  Public
const getMigrationById = asyncHandler(async (req, res) => {
  db.get('SELECT * FROM migrations WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      console.error(err.message);
      res.status(500).json({ message: '获取迁移任务详情失败' });
      return;
    }
    
    if (!row) {
      res.status(404).json({ message: '迁移任务不存在' });
      return;
    }
    
    res.json(row);
  });
});

// @desc    删除迁移任务
// @route   DELETE /api/migration/:id
// @access  Public
const deleteMigration = asyncHandler(async (req, res) => {
  db.run('DELETE FROM migrations WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      console.error(err.message);
      res.status(500).json({ message: '删除迁移任务失败' });
      return;
    }
    
    if (this.changes === 0) {
      res.status(404).json({ message: '迁移任务不存在' });
      return;
    }
    
    res.json({ message: '迁移任务已删除' });
  });
});

module.exports = {
  startMigration,
  getMigrations,
  getMigrationById,
  deleteMigration,
};