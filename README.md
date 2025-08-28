# SVN到Git迁移工具

这是一个用于将SVN仓库迁移到Git仓库的Web应用程序。它提供了简单的界面，允许用户输入SVN地址或上传包含SVN地址的文本文件，然后自动将这些SVN仓库迁移到指定的Git组织中,且保存了svn提交记录。

## 功能特点

1. 支持输入SVN地址或上传txt文本来批量迁移
2. 迁移到Git的项目统一放到svnmove组下面
3. 支持提前配置或输入相关的账号密码，迁移过程中不需要输入
4. 保留原来SVN仓库的提交记录
5. 运行过程中不删除本地的环境变量

## 技术栈

- 前端：React.js, Ant Design
- 后端：Node.js, Express
- 数据存储：SQLite
- SVN操作：git-svn 或 svn 命令
- Git操作：simple-git

## 项目结构

```
SvnToGit/
├── client/                 # 前端React应用
│   ├── public/             # 静态资源
│   ├── src/                # 源代码
│   │   ├── components/     # 组件
│   │   ├── pages/          # 页面
│   │   ├── services/       # API服务
│   │   └── App.js          # 主应用
│   ├── package.json        # 依赖配置
│   └── README.md           # 前端说明
├── server/                 # 后端Node.js应用
│   ├── config/             # 配置文件
│   ├── controllers/        # 控制器
│   ├── models/             # 数据模型
│   ├── routes/             # 路由
│   ├── services/           # 服务
│   ├── utils/              # 工具函数
│   ├── app.js              # 应用入口
│   ├── package.json        # 依赖配置
│   └── README.md           # 后端说明
├── .gitignore              # Git忽略文件
├── package.json            # 项目依赖
└── README.md               # 项目说明
```

## 安装与使用

### 前提条件

- Node.js (v14+)
- npm 或 yarn
- SVN命令行工具
- Git命令行工具

### 安装步骤

1. 克隆仓库
```bash
git clone [仓库地址]
cd SvnToGit
```

2. 安装依赖
```bash
# 安装项目依赖
npm install

# 安装前端依赖
cd client
npm install
cd ..

# 安装后端依赖
cd server
npm install
cd ..
```

3. 启动应用
```bash
# 开发模式启动
npm run dev
```

4. 访问应用
```
前端: http://localhost:3000
后端API: http://localhost:5000
```

## 使用说明

1. 配置页面：设置SVN和Git的账号密码
2. 迁移页面：输入SVN地址或上传包含SVN地址的txt文件
3. 可选择上传svn账号和git账号映射文件txt,每一行为一个映射信息，格式要求：SVN用户名 = Git用户名 <邮箱>
4. 点击迁移按钮开始迁移过程
5. 查看迁移日志和结果
6. 若需要保留svn记录，则需要上传映射文件，自动使用git svn clone 命令迁移，比较慢
