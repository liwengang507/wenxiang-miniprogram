# 问象

原生微信小程序，采用深靛夜色、月相、暖铜线条与分层卡片视觉。流程为选题、说明处境与目标、静心、六次取爻、解读与三轮同题追问。

在微信开发者工具中导入本目录，使用根目录 project.config.json。小程序源码位于 miniprogram，云函数位于 cloudfunctions/conversation。

## 云开发

环境配置在 miniprogram/config.js。云控制台建立 wx_users、wx_sessions、wx_events 集合；客户端不直接读写这些集合，由云函数取得身份并操作。一次问题集中在 wx_sessions 中查看，步骤在 wx_events 中查看。tools/问答整理.html 可在本地导入导出记录。

上传 conversation 云函数并云端安装依赖，在云函数环境变量中配置 MOONSHOT_API_KEY。执行时限需覆盖模型等待与保存时间。密钥不得填写到前端。当前实现使用 Kimi K3，通过服务端恢复原问题、已成功问答及卦象后继续追问。第三轮成功之后停止后续模型请求。专家及商城尚未接入交易或客服。

## 检查

使用 Node 运行 tests/intake-check.cjs、tests/reading-style-check.cjs、tests/cloud-check.cjs、tests/product-followup.cjs、tests/summary-check.cjs、tests/hexagram-audit.cjs。tests/layout-preview.cjs 依赖 Playwright，用于浏览器排版检查，不代替微信编译或真机检查。

当前代码中的模型依据为本变卦、动爻和原典，不应宣称已经实现设计文档全部纳甲历法规则。真实云端调用、手机性能与回答质量仍需联调与盲评。质量不能只按字数判断。

## 参考调研

- https://github.com/joshua76y/liuyao-miniprogram ：离线六爻及仪式参考，未核清复用许可证，未引入代码。
- https://github.com/H1d3rOne/xuan-deduct ：MIT，多术数、uni-app 与 Java/MySQL，未整套迁移。
- https://github.com/shetengteng/tt-qimen ：MIT，国风 Web 主题与交互参考；其浏览器直连模型架构未采用。

本轮未复制以上项目代码或图片。

## 界面预览

全新夜观天象主题：深靛背景、月相、暖铜色、列表式主题入口与分组表单。以下为当前WXML/WXSS生成的浏览器排版预览，解读使用示例，轮盘为静态展示，微信真机效果另行验证。

![首页](docs/ui/home.png)

![解读](docs/ui/reading.png)

设计参考：[TDesign小程序](https://github.com/Tencent/tdesign-miniprogram)、[WeUI](https://github.com/Tencent/weui-wxss)。参考控件与表单组织，未引入其代码或图片。
