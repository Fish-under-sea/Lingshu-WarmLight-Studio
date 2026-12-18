# 参与贡献

欢迎提 issue 和 PR。参与即表示同意遵守[行为准则](./CODE_OF_CONDUCT.md)。动手前请先读 [v3 规格书](./docs/specs/v3-Lingshu-WarmLight-Studio-Spec.md)，它是需求的唯一事实来源。

## 本地开发

```bash
pnpm install
pnpm dev                 # web 5173 + proxy 8787
pnpm android:apk         # 构建安卓 APK（需 JDK 21 与 Android SDK，见 README）
```

## 硬性规则

1. **净室实现**：不得复制、翻译或改写任何 GPL / AGPL 项目的代码、样式、提示词或素材。视觉上只能做高层次的风格参考。
2. **依赖白名单**：新依赖必须是宽松许可证（MIT、Apache-2.0、BSD、ISC 等），`pnpm verify:license` 会扫描全部依赖。
3. **两套文案同步**：界面文字写在 `apps/web/src/copy/standard.ts` 与 `elder.ts`，两者共用 `CopyDict` 类型，缺一个 key 就编译不过。长辈版要用大白话。
4. **长辈模式不能退化**：改动界面时，在长辈模式下检查字号、按钮尺寸（≥ 56px）、对比度和语音入口。
5. **Key 只留在本机**：任何代码、日志、错误信息、导出文件都不能包含 API Key；代理只做逐次透传，不落盘。
6. **反幻觉**：演示数据必须带「内置示例」标记，不得伪造真实生成结果或服务商能力。

## 提交与 PR

- 每个提交只做一件事，提交信息使用 `type(scope): 中文描述`，例如 `fix(web): 海报导出在深色模式下背景缺失`。
  - type：`feat` / `fix` / `refactor` / `style` / `docs` / `build` / `chore`
  - scope：`shared` / `proxy` / `web` / `ui` / `pages` / `android` / `scripts` / `docs`
- 提交 PR 前在本地跑通：

  ```bash
  pnpm verify:license && pnpm -r typecheck && pnpm -r build && pnpm verify:contrast
  ```

- CI 会自动执行以上门禁，并构建一份安卓 debug APK。

## 安全问题

请按 [SECURITY.md](./SECURITY.md) 私下报告，不要公开发 issue。
