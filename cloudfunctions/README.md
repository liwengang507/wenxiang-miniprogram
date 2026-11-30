# 问象：Kimi K3 与用户步骤留存部署

更新：2026-10-23。环境 ID 已填入 `miniprogram/config.js`：`YOUR_CLOUD_ENV_ID`。

## 1. 数据库：先创建三个集合

在云控制台左侧点「数据库」，点「集合名称」右侧的 +，依次创建：

| 集合名称（原样输入） | 用途 |
| --- | --- |
| wx_users | 每个参与问卦的微信用户、最近活动时间 |
| wx_sessions | 一次问卦一条完整档案：question、answer、followups、openid、status |
| wx_events | 完整步骤、提问、每爻数值、解读和追问、调用失败与模型用量 |

每个集合的「数据权限」选择「仅管理员可读写」。如果是自定义规则，填写：

```json
{"read": false, "write": false}
```

不用手工点击「添加记录」，也不用预先创建字段。小程序操作后由云函数写入。
普通前端不直接读写数据库；用户身份使用云调用上下文中的 OPENID，不采用前端传来的用户 ID。

## 2. 上传云函数

回到微信开发者工具的代码文件列表，确认根目录 project.config.json 的 cloudfunctionRoot 是 cloudfunctions/。
选择已创建的 cloud1 环境，右键 `cloudfunctions/conversation` →「上传并部署：云端安装依赖」。
等待成功，刷新云控制台「云函数」列表，应出现 `conversation`。
不需要在控制台另外新建名为 Kimi-K3 的函数；函数名称与模型名称是两回事。

如果必须用控制台新建：名称填 conversation，选择 Node.js 运行环境，入口 index.main；随后仍需上传项目中 conversation 目录的全部文件。
此目录现在依赖 wx-server-sdk 3.0.1，用于获取用户身份和写数据库，不能只上传 index.js。
超时设置为 60 秒，内存为 256 MB；运行时选择支持 Node.js 18 或更新的可用版本。

## 3. 云函数环境变量

打开 conversation 的配置/环境变量，新增一条：

| 名称 | 值 |
| --- | --- |
| MOONSHOT_API_KEY | 自己在 Kimi 开放平台创建的 API Key |

保存配置。API Key 只放此处，不放数据库、不放 miniprogram/config.js，也不用发到聊天。
模型在云函数源码中固定为 `kimi-k3`，reasoning_effort 为 low。
当前请求地址为 `https://api.moonshot.cn/v1/chat/completions`，需使用与国内端点对应的开放平台 Key。
若使用国际站 Key，需要先将服务端地址调整为该账号对应端点，不能把国际站 Key 与国内地址混用。

调用链：小程序提交 prompt/parameters → conversation → Kimi API；步骤记录也走 conversation，但 kind 为 event 时只写数据库，不调用模型、不消耗模型 token。

## 4. 重新编译与验收

1. 重新编译小程序并生成新的预览二维码。
2. 提交一个测试问题，依次完成静心、起转、暂停、继续、六次定爻、解卦及一次追问。
3. 数据库 wx_users 应出现用户记录；wx_sessions 中出现该次问卦；wx_events 出现逐步记录。
4. 在 wx_events 中按同一个 openid、sessionId 筛选，按 clientTime 查看客户端步骤；receivedAt 是云端入库时间。模型端事件没有 clientTime，按 receivedAt 查看。
5. 换另一个微信账号测试，应出现不同 openid，记录不会互相覆盖。
6. 断网定爻时应显示待同步；恢复网络后点击「重试同步」，或重新进入小程序。同步成功后待同步提示消失。

控制台查询可增加非唯一复合索引：wx_events 的 openid 升序、sessionId 升序、receivedAt 升序，方便按用户/会话查询时间线。

## 留存范围与边界

保存：正式提交的问题、静心引导、进入轮盘、起转、暂停、转速、手动细调/拖动结束、每次定爻（数值 6/7/8/9、索引从 0 起）、最终卦象数值、解卦与追问内容、失败提示、离开页面、另起一问。
模型请求和结果由服务端额外记录，成功调用保存 usage（若模型返回）与模型名称；不保存 API Key。
不记录每个动画帧，也不采集未提交的逐字输入。步骤数量越多，云函数调用和数据库读写成本越高。

未上传的客户端记录保留在设备本地队列，成功后移除；退出、后台和网络中断不能保证即时上传。用户清除小程序数据前尚未上传的记录可能丢失，不能宣称任何情况下都零丢失。
服务端在原始请求记录保存失败时不调用模型；仅问答汇总失败时，保留原始记录并继续调用模型，前端显示汇总待同步。模型响应写入失败时仍将回答交给前端，并通过前端回答步骤补传正文。
本轮提供的是后台记录留存，没有新增用户历史列表或跨设备恢复会话页面。
当前没有自动删除云端记录；正式运营时需确定保留期限，并在小程序隐私说明中解释保存内容、用途及删除渠道。

## 验证状态

已通过本地流程、画布生命周期、云函数替身、离线队列和用户隔离测试；WXML/WXSS 编译通过。
尚未替你操作云控制台创建集合或部署函数，没有使用真实 API Key 进行模型和云数据库联调。

参考：
- https://platform.kimi.ai/docs/guide/kimi-k3-quickstart
- https://docs.cloudbase.net/recipes/add-cloud-function-wechat-miniprogram
- https://docs.cloudbase.net/rule/rule-example

## 2026-10-23 问答汇总更新
日常收集问题改看 wx_sessions：每次问卦一条，主问题、解卦、追问集中保存，不再只保留最后一步摘要。上传 conversation 完整目录（含 summary.js）后生效。
旧数据不会自动批量迁移；用 tools/问答整理.html 导入 wx_events 的完整 JSON 导出文件，可按用户筛选并导出一行一次问卦的 CSV。详见 tools/问答收集说明.md。

## 2026-10-23 新会话保存失败修复

根因：wx-server-sdk 3.0.1 的 doc.get 默认对不存在的文档抛错。新增汇总逻辑此前按“缺失时返回空值”处理，导致新会话无法创建。
修复：cloud.database({throwOnNotFound:false})；原始步骤先保存，问答汇总独立处理。汇总失败不会阻止已有原始记录的模型请求；步骤队列保留待重试。
已用实际 SDK DocumentReference 源码复现默认抛错和修复后返回 null，并通过新会话、问答汇总及模型替身测试。
部署：右键 cloudfunctions/conversation，上传并部署（云端安装依赖）；重新编译小程序，然后重试同步和解读。无需删除任何集合、记录或更换 Key。
若仍失败，页面将显示失败集合和错误码；云函数日志用 [wenxiang-store] 标记具体写入错误。未进行真实云端或模型调用验证。

## 分步问事背景
parameters.context 传递主题、昵称、城市、当前处境和事情背景。服务端提取已支持字段，主问题和背景分开呈现给模型；wx_sessions.context 保存同一份背景。背景只在用户确认问题后提交。需要上传新的 messages.js、index.js、summary.js。


## 2026-10-26 分主题风格与断语
topic-guidance.js 按 context.topic 选择解读角度。messages.js 约定三段标题；前端 reading-format.js 解析后分区显示。部署时务必包含新文件并重新编译前端；旧回复保留原文。


### 2026-10-26：追问与资料更新
- 前端每次问事支持20次成功追问，发送原问题、六爻、选填背景和完整历史消息（含模型返回的 reasoning_content）。失败保留草稿，不消耗次数。轮数增加会提高累计 token 用量。
- 云函数区分 MODEL_BUSY（429频率限制，返回 retryAfter）与 MODEL_QUOTA（上游明确报告额度不足）；安全诊断日志为 `[wenxiang-model]`，不记录密钥。
- 新资料与问答继续汇总在同一 openid/sessionId 的 wx_sessions 中；无需增加数据库集合。整理工具CSV动态展开所有追问列。
- 部署本目录 conversation 后重新编译前端。修改本地提示词并不会自动更新线上云函数。
