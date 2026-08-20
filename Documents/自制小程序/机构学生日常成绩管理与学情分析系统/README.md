# EduTrack Pro - 培训机构学员成绩与学情追踪管理系统

面向教培机构定制的高效学情管理与考评分析系统。支持 **BF1~E4** 分级考评、**公校考试与机构测试独立比对**、**失分弱项归因分析**、**多维进退步排行**，并支持 **GitHub Pages 零成本免费部署** 与 **GitHub Gist 云端数据同步**。

---

## 🌟 核心特色与功能

1. **公校与机构考试严格分类隔离比对**：
   - 区分「🏢 机构内部测试」与「🏫 公立学校考试」，进退步算法严格同类比对，避免跨类别误差。
2. **多维学情洞察与弱项归因**：
   - 词汇语法、听力发音、阅读理解、逻辑思维等失分标签多选，生成班级失分热力分布与个人雷达学情画像。
3. **分级进退步与均分琅琊榜**：
   - 支持按机构/公校/全部考试池切换，实时生成总分榜、进步榜、满分星光榜与退步预警名单。
4. **GitHub Gist 专属云端数据库**：
   - 数据直接存储于用户个人 GitHub Gist 中，支持跨电脑、跨教师一键推送（Push）与一键拉取（Pull）同步。
   - 亦可随时导出/导入标准 JSON 本地备份。

---

## 🚀 部署至 GitHub Pages 指南

### 步骤 1：将代码推送到 GitHub 仓库

1. 在 GitHub 上新建一个代码仓库（Repository），例如命名为 `edutrack-pro`。
2. 在本地终端中初始化并推送到该仓库：
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit of EduTrack Pro"
   git branch -M main
   git remote add origin https://github.com/<您的GitHub用户名>/edutrack-pro.git
   git push -u origin main
   ```

### 步骤 2：开启 GitHub Pages 自动部署

1. 打开您的 GitHub 仓库页面，点击顶部的 **Settings（设置）**。
2. 在左侧菜单中找到 **Pages**。
3. 在 **Build and deployment** 下方的 **Source** 下拉菜单中选择：**`GitHub Actions`**。
4. 推送代码后，GitHub Actions 会自动运行 `.github/workflows/deploy.yml` 构建并发布。
5. 构建完成后，您将在 Pages 页面看到专属的在线访问网址（如 `https://<用户名>.github.io/edutrack-pro/`）。

---

## ☁️ GitHub Gist 云端数据同步配置

本项目采用 **GitHub Gist REST API** 作为轻量、安全、永久免费的云端数据库，无需搭建后端服务器或付费数据库。

### 1. 获取 GitHub Personal Access Token (PAT)
1. 登录 GitHub，访问：[https://github.com/settings/tokens/new?scopes=gist&description=EduTrack-Scores-Database](https://github.com/settings/tokens/new?scopes=gist&description=EduTrack-Scores-Database)
2. 在 **Note** 填写名称（如 `EduTrack-Scores`），在 **Scopes** 中确保勾选 **`gist`** 权限。
3. 点击页面最下方 **Generate token**，复制生成的以 `ghp_` 开头的 Token 密钥。

### 2. 绑定并在系统中使用
1. 打开部署好的网页，点击右上角 **「绑定 Gist 云端」** 或进入 **「系统设置 -> GitHub Gist 云同步」**。
2. 粘贴刚刚复制的 **GitHub Token**。
3. 点击 **「自动创建新 Gist」** 按钮，系统将自动在您的 GitHub 账户中创建一个私有 Secret Gist 并初始化数据结构。
4. **日常使用**：
   - **推送到 Gist**：每次录入或修改学生名单与成绩后，点击「一键推送到 Gist」，数据即刻同步至云端。
   - **从 Gist 拉取**：在其他电脑或换设备时，输入相同 Token 和 Gist ID，点击「一键从 Gist 拉取数据」即可完整恢复最新学情档案。

---

## 💻 本地开发与构建

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 生产环境打包
npm run build
```

---

## 🔒 数据安全与隐私说明
- GitHub Token 和 Gist ID 仅保存在您本地浏览器的 `localStorage` 中。
- 所有 Gist 读写请求均在浏览器前端通过 HTTPS 直接与 GitHub 官方 API (`https://api.github.com/gists`) 通信，无任何第三方中转。
