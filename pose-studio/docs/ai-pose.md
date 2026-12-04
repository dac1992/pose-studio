# AI 文字摆姿势

## 配置

顶栏齿轮 → 「API 设置」：

- **Base URL**：OpenAI 兼容接口的根地址，例如 `https://api.example.com/v1`
- **API Key**：你的 Key（可显示/隐藏）
- **模型名**：例如 `gpt-4o-mini`、`deepseek-chat`
- **测试连接**：请求 `GET {Base URL}/models`，返回可用模型列表
- **保存**：写入本机浏览器 `localStorage` 的 `pose-studio:settings`

Key 只保存在本机浏览器；请求经本地 Node 代理（`127.0.0.1:8787`）转发。Key 不会出现在前端源码、构建产物或 Git 中。公开部署时不能沿用这一模式，必须把 Key 放到服务端环境变量。

## 本地代理

Vite 开发服务器把 `/api` 代理到 `127.0.0.1:8787`。

### `POST /api/ai/test`

请求：

```json
{ "baseUrl": "https://api.example.com/v1", "apiKey": "sk-...", "model": "gpt-4o-mini" }
```

服务端请求 `GET {baseUrl}/models`，返回：

```json
{ "ok": true, "message": "连接成功，模型 gpt-4o-mini 可用", "modelAvailable": true, "models": ["gpt-4o-mini"] }
```

401 返回 401，其他上游错误返回 502。

### `POST /api/ai/pose`

请求：

```json
{ "config": { "baseUrl": "...", "apiKey": "...", "model": "..." }, "description": "他坐在地上，双手抱膝，头低着" }
```

服务端：

1. 用系统提示词（骨骼清单、坐标/轴约定、角度范围、5 条示例）调用 `POST {baseUrl}/chat/completions`
2. 提取 JSON，按 zod 校验，骨骼名通过别名表归一化，角度截断到 ±180，未知骨骼忽略
3. 首次解析失败时带错误信息重试 1 次；仍失败返回 422
4. 成功返回 `{ "ok": true, "pose": { "root": { "position": [...] }, "bones": { "mixamorig:Hips": [x,y,z] }, "gesture": "open", "fingers": { "LeftHand": "fist", "RightHand": "open" } } }`

超时 30 秒。401 返回 401，其他上游错误返回 502。

## 已知限制

- 只支持 OpenAI 兼容的 `/chat/completions`；不支持 Responses API 或自定义协议
- 模型必须能输出 JSON；不支持 JSON 模式的模型依赖文本提取，稳定性较低
- AI 结果建议继续用 IK/FK/手指手动调整
- 当前阶段只完成设置面板与服务端代理；右栏「AI 摆姿势」交互面板在 Phase 9 后续接入
- 配置仅适用于本机自用；公开部署需要服务端保存 Key

## 安全与限制

- 代理只绑定 `127.0.0.1:8787`，仅本机可用。**不要把代理暴露到公网或局域网**：任意 `baseUrl` 可指向内网/回环/云元数据地址，公开部署前必须限制 baseUrl（拒绝私网/回环/链路本地）并设置 `redirect: "manual"`。
- 公开部署时必须把 Key 放到服务端环境变量或密钥服务，不能继续从浏览器请求体透传。
- `GET {baseUrl}/models` 不是所有 OpenAI 兼容服务都支持；不支持时「测试连接」会失败，但 `/chat/completions` 仍可能可用。
- 代理单次请求总预算 30 秒（首次 25 秒 + 重试剩余时间），前端 35 秒超时。
- 默认请求 JSON 模式（`response_format: json_object`），上游 4xx 拒绝时自动回退为文本模式并提取 JSON。
- 手势使用 `gesture`（全局）和 `fingers`（按左右手）表达，取值：张开、握拳、半握、点赞、指人、V字。
- 测试：`npm run test:ai-proxy`、`npm run test:prompt-geometry`。

## OpenCode Go

- Base URL：`https://opencode.ai/inference/go/openai/v1`
- 模型：`kimi-k3`，完整列表 `GET https://opencode.ai/inference/go/v1/models`
- Key：Console 的 API Key，格式 `oc_sk_...`
- 代理会发送 `Authorization: Bearer <key>`、`User-Agent: pose-studio/0.1`、稳定会话头 `x-opencode-session: ses_...`
- Go 的模型列表在 `https://opencode.ai/inference/go/v1/models`，不在 OpenAI 基路径下；「测试连接」在 `/models` 不可用时会自动用一次 chat 请求验证
- Go 面向 coding agent 流量；如果 Console 判定 pose 请求不属于支持范围，改用支持 OpenAI 兼容接口的普通 API Key，或通过本机 `opencode run` 调用 Go 模型
