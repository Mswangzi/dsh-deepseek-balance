# DeepSeek 余额

一个显示在 DeepSeek Harness 窗口右下角的 DSH 插件：实时查看 DeepSeek 余额、赠金、今日和本月用量，并且可以一键隐藏所有金额。

## 截图

以下截图来自实际运行的插件，使用金额隐藏模式拍摄，避免公开真实账户数据。

![窗口右下角的 DeepSeek 余额与用量小条](assets/corner.png)

![DeepSeek 余额与用量明细面板](assets/details.png)

## 安装

将本仓库 `https://github.com/Mswangzi/dsh-deepseek-balance` 作为插件来源安装；在插件市场收录后，也可以直接在市场中搜索「DeepSeek 余额」或仓库名安装。

## 功能

- **余额**：读取当前 DSH 已登录的 DeepSeek 账号，显示可用余额（充值余额 + 赠金）；点击小条后，明细里会分别列出充值余额、赠金余额和可用余额。
- **使用情况**：显示今日与本周期的消费、Token 用量和调用次数，以及官方口径的累计消费。月份按北京时间（UTC+8）划分。
- **自动刷新**：页面可见时每 60 秒自动刷新一次；重新切回窗口或页面时，如果距上次刷新已超过 60 秒会立即补刷。也可以点击明细面板右上角的刷新按钮立即刷新。
- **隐藏金额**：点击小条右侧的眼睛按钮，会同时遮住小条和明细里的余额、消费金额（Token 数与调用次数仍然可见）；再点一次即可恢复显示。隐藏状态保存在本机浏览器中，刷新页面或重启后仍然生效。
- **数值配色**：余额、今日、本月三个数值分别使用蓝、绿、紫强调色（取 DSH 主题 token），标签保持次级文字颜色；隐藏金额后统一显示为中性灰。明细面板里的充值余额、本月消费和今日消费沿用对应颜色。
- **明细面板**：点击右下角的小条，打开明细面板，查看充值余额、赠金、今日/本月用量、累计消费、上次更新时间，并可打开平台用量明细或充值页面。
- **窄窗口适配**：窗口变窄时依次收起“本月”“今日”信息；极窄时自动隐藏整个小条，避免遮挡底部状态栏的其他内容。

## 数据来源

| 数据 | 来源 |
| --- | --- |
| 充值余额、赠金、累计消费 | 当前 DSH DeepSeek 账号的 `GET https://platform.deepseek.com/api/v0/users/get_user_summary` |
| 本月 / 今日 Token 用量与调用次数 | `GET https://platform.deepseek.com/api/v0/usage/amount?month=M&year=Y` |
| 本月 / 今日消费 | `GET https://platform.deepseek.com/api/v0/usage/cost?month=M&year=Y` |
| 仅配置 API Key 时的余额回退 | `GET https://api.deepseek.com/user/balance` |

- 使用 DSH 账号登录时，Host 半区通过 `ctx.deepseekAccount.getPlatformSession()` 读取当前账号会话，在 Host 进程内直接请求官方平台；账号令牌只留在 Host，不会发送到浏览器，也不会保存到插件自己的文件里。
- 私有平台用量接口不可用时，余额仍会正常显示，用量区域会提示暂时无法读取。
- 如果当前没有登录 DSH 的 DeepSeek 账号但配置了 `DEEPSEEK_API_KEY`，插件会退回官方 API Key 余额接口，仅显示余额；用量统计需要登录账号。

## 使用

1. 安装并启用本插件后，DSH 窗口右下角会出现一个「余额」小条，位置在底部状态栏右侧的空白区，不会遮挡对话正文或设置内容。
2. 小条默认依次显示余额、今日消费和本月消费，中间以细竖线分隔，最右侧是眼睛按钮。
3. 点击小条任意文字打开明细；点击眼睛按钮只切换金额的显示/隐藏，不打开面板。
4. 明细面板中按 `Esc`、点击面板外的空白处或右上角的关闭按钮可关闭面板。
5. 平台用量明细和充值链接会在新窗口打开；如果浏览器没有登录 platform.deepseek.com，需要先登录平台。

## 隐私与安全

- 浏览器只请求本机同源路由 `GET /dsh-deepseek-balance/status`；该路由需要 DSH 的正常访问权限，且只读。
- 路由只返回整理后的余额、消费、Token 数、调用次数、官方链接和分类后的错误码；不返回账号令牌、API Key、原始上游响应或账号身份信息。
- 插件不收集、不上传任何数据；唯一的网络请求是 Host 向 DeepSeek 官方域发起的余额与用量查询。
- 隐藏金额只是界面遮罩，不是加密；本机有权限访问 DSH 文件或会话的人仍可能查看本机数据。

## 兼容性

- 面向 DSH `0.3.0-rc.4` 编写，声明 `engines.dsh: ^0.3.0-rc.4`。
- 在 DSH Web 与 Windows 桌面端显示，小条固定在窗口右下角，不依赖 Windows 标题栏标记。
- 只使用 `shell.overlay` 插槽、`ctx.locale` 与浏览器标准 API，不依赖额外 npm 包，也不修改 DSH 的其他界面。

## 已知限制

- `platform.deepseek.com/api/v0/usage/*` 是平台网页使用的私有接口，不是公开 API；如果 DeepSeek 调整接口，用量区域可能暂时不可用，但余额和累计消费不受影响。
- 余额与用量数据由 DeepSeek 平台返回，存在平台侧统计延迟；插件的 60 秒刷新只决定本地多久重新读取一次。
- 明细中的平台外部链接在浏览器打开，不会自动使用 DSH 内嵌的平台页面；如果浏览器未登录平台，需要先登录。
- 插件支持人民币与美元钱包，但同一时间只展示一个主币种；多币种账户优先展示有余额的人民币，其次美元。

## 开发与验证

```powershell
npm test --prefix G:\DSH\plugins\deepseek-balance
node --check G:\DSH\plugins\deepseek-balance\client.js
node --check G:\DSH\plugins\deepseek-balance\index.js
```

测试覆盖平台响应解析、钱包币种选择、Token 去重、北京时间的月份与日期边界、账号会话路径、用量接口失败降级、API Key 回退与错误分类。
