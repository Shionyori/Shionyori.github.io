---
title: Web 技术汇总与如何选择
date: 2026-12-13
updated: 2026-12-13
cover: /images/posts/Web技术汇总与如何选择/cover.png
categories: 杂谈
tags:
  - Web
  - 前端
  - 后端
  - 数据库
  - 中间件
  - 部署
  - 技术选型
---

本文用于梳理 Web 都有哪些可选的技术方案，顺便理清楚一个完整的 Web 服务的开发部署流程。

---

# 客户端

| 类别 | 方案 | 用途 |
| --- | --- | --- |
| 桌面 / 移动浏览器 | Chrome、Edge、Firefox、Safari | 标准 Web 应用的主要运行环境 |
| WebView 容器 | Android WebView、WKWebView | 将 Web 页面嵌入原生应用 |
| 桌面应用容器 | Electron、Tauri | 使用 Web 技术构建桌面应用 |

一般情况下 Web 服务都是让用户从浏览器输入网址访问，对于浏览器，作为开发者也就谈不上所谓的选择了。用户可能会使用 Chrome、Edge、Firefox 等常见的桌面浏览器，或者是使用他们相应的移动端版本。这时我们主要考虑的是网页在不同浏览器、PC/移动端的适配问题。

将 Web 融入应用程序已经是现在常见的开发模式。如果仅仅只是想把 Web 页面嵌入应用，直接使用 WebView 就行。如果是打算用 Web 写桌面应用程序，一般会用到 Electron 或者最近几年伴随 Rust 兴起的 Tauri。

# 前端

| 类别 | 代表技术 |
| --- | --- |
| 页面结构 | HTML5 |
| 样式 | CSS3、Sass、Less |
| 编程语言 | JavaScript、TypeScript |
| 前端框架 | React、Vue、Angular、Svelte |
| 元框架 | Next.js、Nuxt、SvelteKit |
| UI 组件库 | Ant Design、Element Plus、MUI、Arco Design |
| CSS 方案 | Tailwind CSS、Bootstrap、UnoCSS |
| 状态管理 | Redux Toolkit、Zustand、Pinia |
| 路由 | React Router、Vue Router |
| 构建工具 | Vite、Webpack、Rspack、esbuild |
| 包管理 | npm、pnpm、Yarn |
| 数据请求 | Fetch、Axios、TanStack Query |
| 图形可视化 | ECharts、D3.js、Three.js |

Web 前端的开发离不开基础的三件套，除了恒久不变的 HTML 以外，CSS 可以替换为它的预处理器语言 Sass / Less，JavaScript 则可以选择换成它的语法超集 TypeScript。

# 基础设施

## DNS

| 类型 | 方案 | 用途 |
| --- | --- | --- |
| DNS | Cloudflare DNS、阿里云 DNS | 域名解析 |
| CDN | Cloudflare、阿里云 CDN、腾讯云 CDN | 静态资源加速、内容分发 |

DNS 负责将域名解析到相应的 IP 地址，CDN 则通过分布式节点缓存和分发内容，降低访问延迟和减轻网站压力。

## 反向代理

| 方案 | 特点 |
| --- | --- |
| Nginx | 成熟、性能优秀、应用广泛 |
| Apache HTTP Server | 历史悠久、模块丰富 |
| Caddy | 配置简单、自动 HTTPS |
| Traefik | 适合容器化环境和动态服务发现 |

从前端发送的请求到达服务端后，一般不会直接交给后端（除非是本地测试），而是需要先经过反向代理服务器，主流的选择有 Nginx、Apache、Caddy。

反向代理位于客户端和后端服务之间，可以负责：

- 将请求转发到不同的后端服务
- 实现负载均衡
- 统一处理 HTTPS 证书
- 提供静态资源服务
- 实现请求限流和访问控制

其实没有反向代理理论上是完全可行的，前提是后端自身实现了处理相关请求的代码，但这一般也只在小规模情况下不会出问题。又或者后端服务的托管平台已经帮我们实现了这一部分，那么我们理论上也不需要再自行设置反向代理了。

# 后端

## 语言与开发框架

| 语言 | 代表框架 |
| --- | --- |
| Java | Spring Boot、Spring Cloud、Quarkus |
| Go | Gin、Fiber、Echo |
| Python | Django、Flask、FastAPI |
| Node.js | Express、NestJS、Koa |
| PHP | Laravel、Symfony |
| C# | ASP.NET Core |
| Rust | Axum、Actix Web |

## 身份认证

| 方案 | 说明 |
| --- | --- |
| Session / Cookie | 基于会话的身份认证 |
| JWT | 基于令牌的身份认证 |
| OAuth 2.0 | 授权框架 |
| OpenID Connect | 身份认证协议 |
| RBAC | 基于角色的访问控制 |
| ABAC | 基于属性的访问控制 |
| SSO 单点登录 |  |

这部分是可选的，取决于服务的具体内容。

# 数据存储

## 数据库

| 类型 | 代表产品 | 适用场景 |
| --- | --- | --- |
| 关系型数据库 | MySQL、PostgreSQL、MariaDB | 结构化业务数据 |
| 商业数据库 | Oracle、SQL Server | 企业级业务 |
| 文档数据库 | MongoDB | 灵活结构的数据 |
| KV 数据库 | Redis、DynamoDB | 键值存储 |
| 列式数据库 | ClickHouse | OLAP、分析查询 |
| 搜索引擎 | Elasticsearch、OpenSearch | 全文检索 |
| 时序数据库 | InfluxDB、TimescaleDB | 时间序列数据 |
| 图数据库 | Neo4j | 关系网络 |
| 对象存储 | S3、MinIO、OSS | 图片、视频、文件 |

数据库不必多说，大部分 Web 服务都需要记录大量用户数据，我们需要按照具体场景选择合适的数据库。一般对性能要求不是特别严格的话，MySQL / PostgreSQL 关系型数据库就够用了。

## 缓存

| 方案 | 说明 |
| --- | --- |
| Redis | 内存 KV 存储、缓存 |
| Memcached | 简单内存缓存 |
| Caffeine | Java 进程内缓存 |

# 中间件

| 类别 | 代表产品 | 用途 |
| --- | --- | --- |
| 消息队列 | Kafka、RabbitMQ、RocketMQ | 异步处理、系统解耦 |
| 服务注册发现 | Nacos、Consul、Eureka | 服务发现 |
| 配置中心 | Nacos、Apollo | 集中管理配置 |
| 分布式协调 | ZooKeeper、etcd | 分布式协调 |
| 分布式事务 | Seata、Saga | 跨服务事务 |
| 任务调度 | XXL-JOB、Quartz | 定时任务 |
| 分布式锁 | Redis、ZooKeeper | 并发协调 |
| 工作流引擎 | Flowable、Camunda | 业务流程管理 |

# 部署

传统的 Web 服务通常部署在 Linux 服务器上，通过 SSH 远程登录服务器，完成环境配置、应用部署和服务管理。除了物理服务器外，对于个人而言，最经济的选择一般是租一台云服务器，像是国内的阿里云 / 腾讯云。而且云服务平台往往不仅提供服务器，还提供数据库、对象存储、CDN、负载均衡等基础设施，这省去了一堆麻烦。

为了服务更方便迁移，我们可以使用容器化技术，将前端 / 后端程序及其运行环境打包在一起，最常见容器化选择是 Docker。在其基础上还可以进行容器编排，像是 Docker Compose 适合在开发环境或小规模生产环境中管理多个容器，如果是一个涉及微服务的大规模分布式架构往往需要使用 Kubernetes 进行编排和管理。

将代码提交到 Github 等平台后，可通过 CI/CD （例如 Github Actions）实现自动化代码检查、测试、构建和部署。
