# Tao Tailwind X 发布流程

使用 Node.js 22.13+，在项目根目录执行。源码直接发布，无需 build。命令中的 `<版本>` 和安装包路径需替换为实际值。

## 1. 更新版本号和更新日志

- 查询已发布版本：`npm view tao-tailwindx version --registry=https://registry.npmjs.org/`。
- 手动修改 `package.json.version`；例如兼容的 bug 修复从 `0.5.0` 升至 `0.5.1`。
- 将 `CHANGELOG.md` 的“未发布”改为新版本和实际发布日期，例如 `## 0.5.1（2026-12-12）`，核对本次变更说明。

已发布版本不能覆盖。Git 提交和标签自行处理；不要直接运行默认会创建提交及标签的 `npm version patch`。

## 2. 运行检查

先配置同一套 HV/HX 配套 SDK 的环境变量，以下路径相对于 SDK 的 `plugins/` 目录：

| 环境变量                      | 目标                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| `UNIAPPX_TEST_VITE_IMPORT`    | `uniapp-cli-vite/node_modules/vite/dist/node/index.js`                                            |
| `UNIAPPX_TEST_VAPOR_COMPILER` | `uniapp-cli-vite/node_modules/@dcloudio/uni-cli-shared/lib/dom2/app/@vue/compiler-vapor-dom2`     |
| `NODE_PATH`                   | `uniapp-cli-vite/node_modules` 及其 `@dcloudio/uni-cli-shared/lib/dom2/app`，用系统路径分隔符连接 |

HV 用对应的 `code --locate-extension dcloud.hbuilderx-uniapp-sdk` 定位 SDK；HX 从安装目录定位，macOS 在应用包内查找。缺少 SDK 而跳过的测试不算验证通过。

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm run format:check
pnpm run test:package
pnpm run test:package --npm
```

最后两项分别验证 pnpm/npm 安装，输出示例工程和 `.tgz` 安装包路径。每次都会重建 `demo-output/tailwind-uniappx-demo/`；示例源码在 `test/demo-template/` 修改。

## 3. 安装本地包验收

在业务项目中安装上一步生成的包，并重启开发服务：

```bash
pnpm add -D /绝对路径/tao-tailwindx-<版本>.tgz
```

验证本次改动涉及的平台、首次编译与热更新，记录 IDE/SDK 版本和未验证范围。Node 检查不能代替实际页面与设备验收；验收后若又改动源码，重新检查并打包。

## 4. 登录并发布

回到库根目录，确认 registry 为 `https://registry.npmjs.org/`，用 `npm whoami` 检查登录状态；未登录时执行 `npm login`。

```bash
npm config get registry
npm whoami
npm publish ./demo-output/tailwind-uniappx-demo/tao-tailwindx-<版本>.tgz --access public --registry=https://registry.npmjs.org/ --dry-run
```

核对预检输出的包名、版本与文件列表，再发布同一个已验收的安装包：

```bash
npm publish ./demo-output/tailwind-uniappx-demo/tao-tailwindx-<版本>.tgz --access public --registry=https://registry.npmjs.org/
npm view tao-tailwindx@<版本> version --registry=https://registry.npmjs.org/
npm view tao-tailwindx dist-tags --json --registry=https://registry.npmjs.org/
```

确认版本存在且 `latest` 指向新版本。代理执行正式发布前须取得用户明确授权。

## 5. 业务项目切换正式版本

```bash
pnpm add -D tao-tailwindx@<版本>
```

核对 `package.json` 和锁文件不再引用本地 `.tgz`，重启开发服务复核。
