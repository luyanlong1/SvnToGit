const asyncHandler = require('express-async-handler');
const db = require('../config/db');

// @desc    获取配置信息
// @route   GET /api/config
// @access  Public
const getConfig = asyncHandler(async (req, res) => {
  db.get('SELECT * FROM config ORDER BY id DESC LIMIT 1', (err, row) => {
    if (err) {
      console.error(err.message);
      res.status(500).json({ message: '获取配置失败' });
      return;
    }
    res.json(row || {});
  });
});

// @desc    保存配置信息
// @route   POST /api/config
// @access  Public
const saveConfig = asyncHandler(async (req, res) => {
  const { svnUsername, svnPassword, gitUsername, gitPassword, gitOrg, gitServer } = req.body;

  if (!svnUsername || !svnPassword || !gitUsername || !gitPassword || !gitServer) {
    res.status(400).json({ message: '请提供所有必要的配置信息' });
    return;
  }

  const sql = `INSERT INTO config (svnUsername, svnPassword, gitUsername, gitPassword, gitOrg, gitServer) 
               VALUES (?, ?, ?, ?, ?, ?)`;
  
  db.run(sql, [svnUsername, svnPassword, gitUsername, gitPassword, gitOrg || 'svnmove', gitServer], function(err) {
    if (err) {
      console.error(err.message);
      res.status(500).json({ message: '保存配置失败' });
      return;
    }
    
    res.status(201).json({
      id: this.lastID,
      svnUsername,
      gitUsername,
      gitOrg: gitOrg || 'svnmove',
      gitServer,
      message: '配置保存成功'
    });
  });
});

module.exports = {
  getConfig,
  saveConfig,
};