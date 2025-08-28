const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const simpleGit = require('simple-git');
const db = require('../config/db');

// 确保临时目录存在
const tempDir = path.join(__dirname, '../temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// 迁移SVN到Git
const migrate = async (id, svnUrl, gitRepo, config, authorMappingFilePath) => {
  // 更新状态为进行中
  updateMigrationStatus(id, 'in_progress', '开始迁移');
  console.log('*****************开始迁移******************');
  try {
    // 创建临时工作目录
    const workDir = path.join(tempDir, id);
    if (fs.existsSync(workDir)) {
      fs.rmSync(workDir, { recursive: true, force: true });
    }
    fs.mkdirSync(workDir, { recursive: true });
    
    // 1. 如果有作者映射文件
    if (authorMappingFilePath) {
      // 使用git-svn克隆SVN仓库，保留提交记录
      console.log('使用git-svn克隆SVN仓库，保留提交记录迁移开始:' + svnUrl);
      await cloneFromSvnWithHistory(id, svnUrl, workDir, config, authorMappingFilePath);
    } else {
      // 使用svn export快速导出SVN代码（无历史记录）
      console.log('svn export快速迁移开始:' + svnUrl);
      await exportFromSvn(id, svnUrl, workDir, config);
    }

    // 2. 初始化Git仓库并提交
    console.log('初始化Git仓库并提交开始');
    await initGitRepo(id, workDir, config);

    // 3. 推送到远程Git仓库
    console.log('推送到远程Git仓库开始');
    await pushToGitRepo(id, workDir, gitRepo, config);
    
    // 4. 清理临时目录
    fs.rmSync(workDir, { recursive: true, force: true });
    
    // 更新状态为完成
    console.log('迁移完成');
    updateMigrationStatus(id, 'completed', '迁移完成');
  } catch (error) {
    console.error(`迁移失败: ${error.message}`, error);
    updateMigrationStatus(id, 'failed', `迁移失败: ${error.message}`);
  }
};

// 使用git-svn克隆SVN仓库，保留提交记录
const cloneFromSvnWithHistory = (id, svnUrl, workDir, config, authorMappingFilePath) => {
  return new Promise(async (resolve, reject) => {
    updateMigrationStatus(id, 'in_progress', '正在从SVN克隆代码并保留提交记录...');
    console.log('正在从SVN克隆代码并保留提交记录');
    try {
      // 1. 构建git-svn命令
      let command = `git svn clone "${svnUrl}" "${workDir}" --username="${config.svnUsername}" --no-metadata`;
      
      // 防止维护的作者映射文件中没有的用户存在导致报错
      // 1. 首先获取SVN仓库中的所有用户
      updateMigrationStatus(id, 'in_progress', '正在获取SVN用户列表...');
      console.log('正在获取SVN用户列表');
      const svnUsers = await getSvnUsers(svnUrl, config);
      
      // 2. 确保所有用户都有映射
      const completeMappingPath = await ensureCompleteMapping(
        authorMappingFilePath, 
        svnUsers, 
        id
      );
      
      // 3.使用完整的映射文件
      if (completeMappingPath) {
        command += ` --authors-file="${completeMappingPath}"`;
      }

      updateMigrationStatus(id, 'in_progress', '开始执行命令：' + command.replace(config.svnPassword, '******'));
      console.log('开始执行命令：' + command.replace(config.svnPassword, '******'));
      // 4. 执行命令
      exec(command, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
        // 清理临时映射文件
        if (completeMappingPath !== authorMappingFilePath) {
          try {
            fs.unlinkSync(completeMappingPath);
          } catch (e) {
            // 忽略清理错误
          }
        }
        
        if (err) {
          console.error('Git-SVN克隆失败:', err);
          return reject(new Error(`Git-SVN克隆失败: ${err.message}`));
        }
        console.log('SVN代码克隆完成，提交记录已保留');
        updateMigrationStatus(id, 'in_progress', 'SVN代码克隆完成，提交记录已保留');
        resolve();
      });
    } catch (error) {
      reject(error);
    }
  });
};

// 使用svn export快速导出SVN代码（无历史记录）
const exportFromSvn = (id, svnUrl, workDir, config) => {
  return new Promise((resolve, reject) => {
    updateMigrationStatus(id, 'in_progress', '正在从SVN导出最新代码...');
    
    // 构建svn export命令
    let command = `svn export "${svnUrl}" "${workDir}" --force`;
    
    // 添加认证信息
    if (config.svnUsername) {
      command += ` --username "${config.svnUsername}"`;
    }
    
    if (config.svnPassword) {
      command += ` --password "${config.svnPassword}"`;
    }
    
    updateMigrationStatus(id, 'in_progress', '执行命令: ' + command.replace(config.svnPassword, '******'));
    
    // 执行命令
    exec(command, { maxBuffer: 50 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        console.error('SVN导出失败:', err);
        return reject(new Error(`SVN导出失败: ${err.message}`));
      }
      
      updateMigrationStatus(id, 'in_progress', 'SVN代码导出完成');
      resolve();
    });
  });
};

// 获取SVN仓库中的所有用户
const getSvnUsers = (svnUrl, config) => {
  return new Promise((resolve, reject) => {
    // 使用svn log命令获取所有提交者
    let command = `svn log "${svnUrl}" --quiet`;
    
    if (config.svnUsername) {
      command += ` --username "${config.svnUsername}"`;
    }
    
    if (config.svnPassword) {
      command += ` --password "${config.svnPassword}"`;
    }
    
    exec(command, { maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        console.warn('获取SVN用户失败，将继续使用原始映射:', err.message);
        // 即使失败也继续，只是可能无法处理所有用户
        return resolve([]);
      }
      
      // 从svn log输出中提取用户名
      const users = new Set();
      const lines = stdout.split('\n');
      
      for (const line of lines) {
        const match = line.match(/^\s*r\d+\s*\|\s*([^|]+)\s*\|/);
        if (match && match[1]) {
          users.add(match[1].trim());
        }
      }
      
      resolve(Array.from(users));
    });
  });
};

// 确保所有SVN用户都有映射
const ensureCompleteMapping = async (originalMappingPath, svnUsers, migrationId) => {
  // 如果没有提供原始映射文件，创建一个包含所有用户的默认映射
  if (!originalMappingPath || !fs.existsSync(originalMappingPath)) {
    const defaultPath = path.join(tempDir, `authors_default_${migrationId}`);
    let content = '';
    
    for (const user of svnUsers) {
      content += `${user} = ${user} <${user}@example.com>\n`;
    }
    
    fs.writeFileSync(defaultPath, content);
    return defaultPath;
  }
  
  // 读取原始映射文件
  const originalContent = fs.readFileSync(originalMappingPath, 'utf8');
  const userMappings = new Map();
  
  // 解析现有映射
  originalContent.split('\n').forEach(line => {
    const [svnUser, gitUser] = line.split('=').map(s => s.trim());
    if (svnUser && gitUser) {
      userMappings.set(svnUser, gitUser);
    }
  });
  
  // 检查是否有缺失的用户
  const missingUsers = svnUsers.filter(user => !userMappings.has(user));
  
  if (missingUsers.length === 0) {
    // 所有用户都有映射，直接使用原始文件
    return originalMappingPath;
  }
  
  // 创建包含所有用户的完整映射文件
  const completePath = path.join(tempDir, `authors_complete_${migrationId}`);
  let completeContent = originalContent;
  
  // 为缺失的用户添加默认映射
  for (const user of missingUsers) {
    completeContent += `\n${user} = ${user} <${user}@example.com>`;
  }
  
  fs.writeFileSync(completePath, completeContent);
  updateMigrationStatus(
    migrationId, 
    'in_progress', 
    `为 ${missingUsers.length} 个缺失用户添加了默认映射`
  );
  
  return completePath;
};

// 初始化Git仓库并提交
const initGitRepo = (id, workDir, config) => {
  return new Promise(async (resolve, reject) => {
    updateMigrationStatus(id, 'in_progress', '正在初始化Git仓库...');
    
    try {
      const git = simpleGit(workDir);
      
      // 初始化Git仓库
      await git.init();
      
      // 添加所有文件
      await git.add('.');
      
      // 提交
      const commitMessage = 'Initial commit - migrated from SVN';
      let commitOptions = {};
      
      // 如果有作者信息，设置提交者
      if (config.gitUsername) {
        commitOptions = {
          '--author': `"${config.gitUsername} <1525855146@qq.xom>"`
        };
      }
      
      await git.commit(commitMessage, commitOptions);
      
      updateMigrationStatus(id, 'in_progress', 'Git仓库初始化完成');
      resolve();
    } catch (error) {
      console.error('Git初始化失败:', error);
      reject(new Error(`Git初始化失败: ${error.message}`));
    }
  });
};

// 推送到远程Git仓库
const pushToGitRepo = async (id, workDir, gitRepo, config) => {
  updateMigrationStatus(id, 'in_progress', '正在推送到远程Git仓库...');
  
  try {
    const git = simpleGit(workDir);
    
    // 创建远程仓库URL
    const gitOrg = config.gitOrg || 'svnmove';
    const gitServer = config.gitServer.endsWith('/') ? config.gitServer.slice(0, -1) : config.gitServer;
    let remoteUrl;
    
    if (gitServer.includes('github.com')) {
      // GitHub格式
      remoteUrl = `https://${config.gitUsername}:${config.gitPassword}@github.com/${gitOrg}/${gitRepo}.git`;
    } else if (gitServer.includes('gitlab')) {
      // GitLab格式
      remoteUrl = `https://${config.gitUsername}:${config.gitPassword}@${gitServer.replace('https://', '')}/${gitOrg}/${gitRepo}.git`;
    } else {
      // 通用格式
      remoteUrl = `${gitServer}/${gitOrg}/${gitRepo}.git`;
      
      // 如果URL不包含凭证，则添加
      if (!remoteUrl.includes('@') && config.gitUsername && config.gitPassword) {
        const urlObj = new URL(remoteUrl);
        urlObj.username = config.gitUsername;
        urlObj.password = config.gitPassword;
        remoteUrl = urlObj.toString();
      }
    }
    
    // 添加远程仓库
    await git.addRemote('origin', remoteUrl);
    
    // 推送到远程仓库
    await git.push('origin', 'master', ['--force']);
    
    updateMigrationStatus(id, 'in_progress', '推送到Git仓库完成');
  } catch (error) {
    console.error('Git推送失败:', error);
    throw new Error(`Git推送失败: ${error.message}`);
  }
};

// 更新迁移状态
const updateMigrationStatus = (id, status, message) => {
  db.run(
    'UPDATE migrations SET status = ?, message = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
    [status, message, id],
    (err) => {
      if (err) {
        console.error(`更新迁移状态失败: ${err.message}`);
      }
    }
  );
};

module.exports = {
  migrate
};