# 运行与维护

## Docker 生产环境

2026-11-27 已部署到 `http://43.143.85.207:8082/`。生产通过 GitHub `main` 分支构建镜像、SSH 直传和 Compose 管理网页及 worker，不使用本地开发启动方式。参数、验证记录、配置更新及回滚说明见 [生产部署](production-deployment.md)。数据库迁移由操作人员审阅后使用独立运维凭据执行，运行账号不拥有 DDL 权限。

## 进程和迁移

- 依赖安装沿用 `pnpm install`，新增依赖使用 `pnpm add`；已加入 `@earendil-works/pi-ai`、`@earendil-works/pi-agent-core` 1.6.x，已接入右侧统一对话、服务端工具和流式事件。两包要求 Node.js >=22.19.0，本地当前 Node.js 24.18.0。`lucide-react` 已升级至 1.x，满足 `@lobehub/icons` 的 peer 版本要求；pnpm 和现存 npm 锁文件同步更新。
- `pnpm-workspace.yaml` 显式允许 `protobufjs` 的版本检查安装脚本，禁用 `@google/genai` 的空操作安装脚本；不全局跳过 peer 校验或放开所有依赖脚本。

- 本地：`pnpm dev:all` 同时启动 Next.js 和工作进程；也可分别运行 `pnpm dev`、`pnpm worker`。
- 生产：先执行 `pnpm db:migrate` 和 `pnpm build`，再由进程管理器分别启动 `pnpm start` 和 `pnpm worker`，确保工作进程自动重启。
- 认证表由 Better Auth 生成，SQL 保存为 `db/migrations/000-auth.generated.sql`；业务表使用 `001-canvas.sql`，执行记录存 `ac_migrations`。迁移命令可重复运行，不删除业务数据。
- 业务表以 `ac_` 为前缀。认证用户 ID 使用 UUID，业务表所有者外键采用相同类型。
- 工作进程通过数据库咨询锁避免重复启动，并通过任务租约防止重复领取。测试持有同一锁时不能启动真实工作进程。

## 配置和账号

- 账号开放自主注册，成功后自动登录，无需邮件验证即可创作。SMTP 只用于找回密码，未配置时单独提示该功能不可用，不阻止注册、登录或生成。
- 不提供默认管理员或固定密码。集成测试临时账号仅用于自动验证并会清理。
- `BETTER_AUTH_SECRET` 已在本地 `.env` 安全生成，不写入代码和日志；生产需另设高熵密钥。
- S3 沿用 `S3_ACCESS_KEY`、`S3_SECRET_KEY`、`S3_BUCKET`、`S3_ENDPOINT`、`S3_REGION`。数据库 CA 从 `DB_CA_CERT` 路径读取并启用证书校验。

## 任务异常

- HTTPS 页面不应重定向到 HTTP 图片存储。资源 content 接口在完成原有会话/公开资源权限校验后，对 HTTP 签名地址由服务端流式读取并返回，使用 private, no-store；HTTPS 存储仍使用签名重定向。原图、预览和下载沿用同一规则，签名地址不直接暴露为 HTTP 浏览器子资源。

- 工作进程离线时，任务保留在 PostgreSQL，启动后恢复。页面中的离线提示不代表任务失败。
- `failed` 表示已知失败，可以显式重新生成；它会创建新的供应商任务，可能重新计费。
- `submission_unknown` 表示提交可能已被受理但未取得可靠回执，不自动重试。维护人员应先在 ToAPIs 控制台核对：找到任务则将其 `provider_id` 写回、状态设为 `queued` 并清空租约；确认未受理才改为 `failed`。核对前不要直接再次发送。
- `saving` 表示供应商结果已返回，正在转存 S3。保存失败只重试下载与转存，不重新生成。
- 首版内部只发送单张生成请求；客户端不能通过修改参数绕过限制。每个项目最多一个进行中任务，每个用户最多两个进行中项目，并有写入、上传和生成频率限制；这些不是收费或长期额度策略。
- 如日志提示图片来源主机未授权，核实供应商真实图片 CDN 后将准确主机加入 `TOAPIS_IMAGE_HOSTS`，不要配置任意通配来源。
- 2026-12-06 核对实际任务：历史成功结果来自 `files.toapis.cn`，新结果来自 `files.toapis.xyz`。默认下载白名单已补充 `files.toapis.xyz`；旧镜像可通过 `TOAPIS_IMAGE_HOSTS=files.toapis.xyz` 放行并重新创建 worker，使处于 saving 的原任务继续转存，不重新生成。当前本地与生产共用数据库，生产 worker 会处理本地提交的任务；不要同时启动第二个 worker，也不要对该数据库运行会清理业务数据的测试。
- 生成超过 15 分钟可视为耗时较长，不直接当成失败或重复提交。轮询网络失败会退避重试，供应商明确失败才进入失败状态。

## 自动测试与实际验证范围

游客临时体验可对已有公开案例执行只读浏览器验证：`node --import tsx tests/public-experience.ts <projectId>`（默认 localhost:3000，可通过 TEST_BASE_URL 指定站点）。覆盖拖动、等比例缩放、面板鼠标与键盘调整、重置及刷新恢复，断言没有 API 写请求且公开项目数据不变，并检查手机布局；不创建测试账号、项目或付费任务。

该浏览器验证同时覆盖公开提示词展开/收起/复制及实际参考图读取。参考图授权可运行 `node --env-file=.env --conditions=react-server --import tsx tests/public-reference-access.ts`，使用只读 CTE 夹具执行真实权限查询，验证同项目引用可读，跨项目/跨所有者、无关图片、Markdown、已删除项目及移除结果后的引用访问被拒绝；不修改业务数据。

错误原因映射与 worker 失败落库可独立验证：`node --conditions=react-server --import tsx --test tests/provider-errors.ts`。该测试模拟供应商及数据库，不读取真实凭据，不发起付费请求，覆盖内容审核、账户额度、认证、模型权限、限流、参数错误、未知原因兜底及受理未知保护。

`pnpm test:integration` 需要已启动网页服务、可用数据库和 S3，以及本机 Chrome。先停止工作进程；测试会创建、删除临时账号、项目和 S3 对象。供应商创建、查询及图片返回在测试进程内模拟，真实 ToAPIs 生成不会被调用。

覆盖登录、未登录拒绝、跨用户隔离、来源校验、真实 S3 上传/签名读取、任务幂等、并发、结果转存、画布版本冲突、模型切换、参考图复用、面板宽度、刷新和移动端。未知受理状态不会被再次自动提交。

`pnpm test:registration` 另外覆盖真实浏览器注册后自动登录、新建空项目、上传和移除参考图、空画布选图提示、非法项目 ID 的 404 界面、退出与再次登录。该测试无需停止工作进程，因为不提交生成请求。

该浏览器测试也验证失败占位的按钮、Delete / Backspace 删除、删除失败保留节点、刷新后不恢复、保留生成记录、输入框按键隔离及节点状态和跨用户权限限制。任务与节点均使用测试账号下的临时数据，不调用真实生图。

图片放大预览覆盖画布按钮、双击和对话结果入口、缩放、原始尺寸、适应窗口、拖动查看、Esc 与按钮关闭，以及手机宽度下的布局；复用测试上传图片，不发起生图请求。

画布图片四角缩放验证四个角分别放大/缩小、保持比例、跨轮询周期拖动不回弹、尺寸与位置保存后刷新恢复，以及非法尺寸参数拒绝。

本次已通过 ToAPIs `/v1/models` 只读检查，账号可见 GPT Image2 与 Nano Banana 2.1；这不等于已验证付费生成质量、耗时或费用。正式生成仍需在实际使用中确认，不伪造成已完成的端到端供应商验证。

## 仍需上线配置

- 实际生产域名；找回密码需要的 SMTP 可按需配置。
- 用户生成额度、收费策略及公开上线安排。
- 长期运行的 Node.js 网页服务与工作进程、数据库备份和 S3 生命周期策略。

## Pi Agent 验收

执行方式与真实供应商验证范围见 [agent-acceptance.md](agent-acceptance.md)。Agent 任务固定 GPT Image 2.5 Sunburst，普通模式保持原模型；运行迁移 002-agent.sql、003-task-attachments.sql 后重启 worker。常规 Chrome 套件仅请求真实 DeepSeek 分析，不调用付费生图。
