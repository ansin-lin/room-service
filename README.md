# room-service（静态站：扫码填表 -> 生成PDF -> 发公司邮箱）

## 1. 你需要准备：EmailJS（无需后端）

- 注册 EmailJS
- 创建 Email Service（绑定你可用的发件邮箱）service_fy2qdce
- 创建 Template
- 在 Template 的 Attachments 里添加 **Variable Attachment**
  - Filename: {{filename}}
  - Content-Type: application/pdf
  - Parameter name: pdf_content

## 2. 修改配置

打开 `assets/app.js`，填入三项：

- EMAILJS_PUBLIC_KEY
- EMAILJS_SERVICE_ID
- EMAILJS_TEMPLATE_ID

## 3. 本地测试

直接双击打开 HTML 也能跑（但某些浏览器跨域限制可能影响 CDN 资源加载）。
更推荐用一个本地静态服务器：

- VS Code Live Server
- 或 `python -m http.server 8080`

## 4. 部署

GitHub Pages / Vercel / Netlify 都行。

## 5. 二维码

每个房间一个：

- https://你的站点/?room=403
