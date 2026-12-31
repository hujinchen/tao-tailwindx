# Tao Tailwind X CSS 用法示例

示例按 [uni-app x 官方 CSS 目录](https://doc.dcloud.net.cn/uni-app-x/css/align-content.html)与 [Tailwind CSS 官方文档](https://tailwindcss.com/docs/styling-with-utility-classes)对照整理，包含 130 项属性入口、1060 个 Tailwind 写法（Web），分为弹性布局、网格布局、布局与层级、尺寸与间距、背景与效果、边框与圆角、文字排版、变换与动效、Web 扩展九类。

## 运行

此工程通过随工程附带的 npm tarball 安装插件。解压后执行 `pnpm install`，再用 HBuilder V（HV）或 HBuilderX（HX）打开工程运行。正式发布后也可以执行 `pnpm add -D tao-tailwindx`。

使用目标 IDE 配套的 uni-app x 编译器 5.31+，App 启用 Vapor。要查看完整的 App 网格与间距预览，请使用 5.41+。

源码仓库中先执行 `pnpm run test:package`，生成可运行的 `demo-output/tailwind-uniappx-demo/`。不要直接运行缺少 `package.json` 的模板目录。

## 对照 0.6.0 的 8 个问题

局部模式（默认）把工具类写进使用它的页面或组件。全局模式（`componentLocalStyles: false`）把工具类集中写进 `App.uvue` 的公共样式，组件隔离仍然生效。第 1 项自动对照两种配置，无需修改 `vite.config.js`。

在已安装依赖的示例工程根目录打开终端，使用 Node.js 22.13+ 运行。也可在源码仓库根目录直接执行 `node test/demo-template/reproduce.mjs`，此时检查的是当前源码。

```sh
node reproduce.mjs       # 依次演示全部问题
node reproduce.mjs 1     # 只看全局模式，数字可换成 1 到 8
```

每项先打印预期行为，再打印实际结果。下表最后一列是已发布的 0.6.0 的表现。使用未发布的本地修复包时，包版本号可能相同，请对照实际输出。脚本只在独立临时目录里写入用例，结束后清理。**第 4 项切勿改用自己的主题文件测试。**

| 编号 | 操作与观察点                                                             | 0.6.0 的异常表现                                        |
| ---- | ------------------------------------------------------------------------ | ------------------------------------------------------- |
| 1    | 对比 Android 的页面和 App 样式，模板把两条网格工具类放在 `#ifdef WEB` 内 | 仅全局模式产生 `inline-grid` 和 `subgrid`，原生编译报错 |
| 2    | App 的间距基数设为 2px，Web 设为 3px，对比模板和 `@apply` 的 `p-8`       | App 模板是 16px，`@apply` 却是 24px                     |
| 3    | Page 只写自定义类 `w-50-percent`，再新增使用 `w-[50%]` 的 Card           | Page 凭空多出 `width: 50%`                              |
| 4    | 在不区分大小写的文件系统里，用临时 `Probe.css` 输入，向 `probe.css` 导出 | 原 CSS 首行变成生成的 TypeScript 注释                   |
| 5    | 无 style 的页面使用 `bg-brand`，启动后新增主题色，对比热更新和重启       | 热更新的选择器缺少重启后出现的 `[data-v-…]`             |
| 6    | 比较 `@theme` 和 `@theme inline` 中颜色别名的 `@apply bg-brand/50`       | 普通 `@theme` 的 `.box` 丢失 0.5 透明度，有嵌套变量警告 |
| 7    | 比较 `bg-[#ff0000]/50` 与 `bg-[#ff000080]/50`                            | 后者保留 `color-mix()`，Android 编译报错                |
| 8    | 模板只写 `v-if="!filter"`                                                | 多出 `.-filter` 样式，Android 编译警告                  |

修复后应看到以下结果。

- 第 1、2 项中，Android 两种模式都没有 Web 专用规则，模板和 `@apply` 的间距都是 `16px`。
- 第 3、4 项分别显示“已阻止重名”和“已阻止覆盖”，原 CSS 保持不变。区分大小写的目录会跳过第 4 项。
- 第 5 项中，热更新和重启后的 `.bg-brand` 带有相同的 `[data-v-…]`。
- 第 6、7 项中，颜色别名保留 `0.5` 透明度，半透明红色叠加 `/50` 后为 `0.25098`。
- 第 8 项显示“无此规则”。第 1、6、7、8 项的 Android CSS 编译均应无警告或错误。

第 1、6、7、8 项调用 Android 原生 CSS 编译器，第 5 项启动本机 Vite 和 Vue 插件，等待真实热更新后重启。脚本优先读取 `UNIAPPX_TEST_VITE_IMPORT`，否则查找用户目录下的 HBuilder V 扩展。使用 HX 时，可将此环境变量设为对应 SDK 的 `plugins/uniapp-cli-vite/node_modules/vite/dist/node/index.js` 绝对路径。请使用 5.41 配套 SDK。找不到 SDK 时只展示按 5.41 生成的 CSS，跳过原生编译与第 5 项。以上检查不含真机运行。

## 查看与维护

- 首页支持按 CSS 属性名、中文用途、分类或完整 Tailwind 写法搜索，例如 `text-red-500`、`shadow-lg`。
- 每个属性都有独立的页面地址，例如 `/pages/css/property?name=grid-template-columns`。各属性共用一个预览页面。
- 微信和支付宝小程序的属性页按条件编译后保留的示例标注预览范围。没有示例的页面只显示原有平台说明，实际渲染效果取决于设备和渲染引擎。
- 各端点击“查看 DCloud 官方说明 ↗”后，统一通过 `/pages/webview?name=align-content` 打开对应的官方文档；独立页面保留默认导航栏用于返回。小程序加载仍受平台域名、账号类型与调试设置限制，微信端参见 [web-view 官方说明](https://developers.weixin.qq.com/miniprogram/dev/component/web-view.html)。
- 属性页支持按 class、值和说明搜索，默认展示 12 张卡片，可继续分批展示。每张卡片显示完整 Tailwind class、CSS 对照值和可观察的效果；组合工具类会列出多个声明。颜色展示 Tailwind 主题原值，App 生成时会转换为 sRGB。
- 离散关键字和圆角等级逐项演示；颜色、命名容器尺寸和字号各选两个代表值说明语法。长度、时间、数字、任意值等无限值类型使用代表值，简写使用常见组合。
- `pages/css/catalog.ts` 保存完整 class 字符串；插件可扫描这些静态候选，运行时在绑定处转换类名。不要拼接 `border-${value}` 等无法扫描的 class。
- `pages/css/property.uvue` 提供多行 Flex、尺寸参照、事件穿透、文字截断、可重新播放的动画和独立滚动时间轴等实际场景。
- 动画变量示例使用 `theme.css` 的 `@theme` 定义 `--animate-demo` 和自定义 `@keyframes demo-slide`，通过 `animate-(--animate-demo)` 在 2s 内向右移动 120px，再反向返回，循环往返。`theme.css` 由示例的 `tailwind.css` 导入，`@theme` 写在这个被导入的文件中同样有效；主题关键帧生成到全局，避免页面作用域改名。App 复用插件的静态主题展开，不能在运行时覆盖该变量；Web 和小程序保留变量引用。HX 5.34 会把普通 `animation: var(--demo-animation)` 的整段变量引用原样复制到各动画长属性，导致无法正常播放，因此固定动画使用主题配置。
- 边框预览只补齐当前方向缺少的宽度、样式或颜色。`thin`、`medium`、`thick` 只指定宽度，示例同时写出实线，例如 `[border-top-width:thin] [border-top-style:solid]`，避免默认线型为 `none` 时宽度变成 0。单边示例不叠加其他方向的边框。
- 在 `animation-iteration-count` 页面让单次动画播完，再点击“重新播放”。示例先移除动画节点，等下一次渲染再挂载，支持重复播放。
- 文字颜色同时在浅底和深底展示，便于比较可读性；阴影预览使用不透明白底。
- 组件属性遵循 uni-app x 文档；输入框不使用 `aria-label`，代码文本使用 `user-select` 支持选择和复制。
- 布局样式复用 `@apply`，主题通过 CSS 变量同时提供浅色和深色模式；不下载额外字体或图片。
- `theme.css` 在 `:root` 定义浅色与深色主题变量。编译器 5.41 起，App Vapor、Web Vapor 和小程序保留 `:root`。Web VDOM、旧版或未识别版本时插件回退到 `page`，此时 `isolated` 页面需自行定义所需变量。
- 此模板将 Tailwind `--spacing` 设置为 `1px`，所以 `p-16`、`w-112`、`top-40`、`leading-32` 分别对应 16px、112px、40px、32px。`*-px` 始终为 1px，数字工具类也支持小数。
- App 不直接支持默认主题中的 `rem`。模板通过 `@theme inline` 将命名字号、圆角显式定义为 px，按 Web 默认的 1rem = 16px 折算；通用字体族也用单个字体名定义。它们是此模板的主题配置，插件不会自动把业务项目中的 rem 改成 px。
- 命名容器尺寸仅演示 `3xs`、`2xs`：模板将它们自定义为 160px、200px，便于在手机预览中观察宽度与 min/max 约束；这两个值不是 Tailwind 的默认容器尺寸。尺寸预览框随可用宽度收缩，最大为 240px。

## Tailwind 用法覆盖

对照项目固定的 Tailwind CSS 4.3.5。命名颜色示例值来自该版本的 `tailwindcss/theme.css`，仅选取 red-500、blue-500 演示；其他颜色和 50–950 色阶可使用相同语法。目录中的类名保存为静态字符串，运行时不拼接候选。

| 用法           | 示例与覆盖范围                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 命名颜色       | `text-red-500`、`bg-blue-500`、`border-red-500` 等；每项用 red-500、blue-500 两个代表色说明颜色名与色阶的写法                              |
| 颜色修饰符     | `text-red-500/50`、`bg-red-500/[35%]`、`border-[#2563eb]/50`、颜色类型提示与单边颜色；v4 后缀 `!`                                          |
| 阴影           | `shadow-2xs` 到 `shadow-2xl`、`shadow-none`、任意值和变量；颜色、透明度、inset、ring 组合按下方边界限制                                    |
| 尺寸           | 数字、小数、`*-px`、分数、full、auto、`size-*`；`3xs`、`2xs` 两个命名容器尺寸，变量、rpx 与 calc                                           |
| 间距           | 单边、`mx/my`、`px/py`、负值、auto、变量和任意值；App 将双轴间距改写为物理方向属性                                                         |
| 边框与圆角     | 默认 `border`、数字宽度、长度类型提示；xs–4xl 圆角、单角、单侧双角、full 与变量                                                            |
| 排版           | `text-sm`、`text-lg` 两个命名字号，字重、命名字体、自定义 `font-icon`；字号 / 行高组合、行高变量与 `truncate`                              |
| 弹性布局       | 对齐、换行、伸缩系数、`flex-2`、分数基础尺寸和变量                                                                                         |
| 网格布局       | 显式与隐式轨道、放置方向与回填、跨行跨列、正负网格线、排序、网格间距别名、容器和单项对齐                                                   |
| 间距与光标     | `gap-8`、`gap-[6px_14px]`、`gap-x-8`、`gap-y-8`、`caret-red-500`、`caret-(--accent)`                                                       |
| 效果与动效     | 命名背景模糊、整体透明度、变换组合与变量、过渡与动画变量；保留现有四种内置动画与事件控制                                                   |
| 变体与渐变组合 | Web、微信和支付宝小程序演示 `md:`、`dark:`。这些平台和 App Vapor 5.41+ 均演示线性渐变方向与 from/via/to 色标。Web 另演示 `[&]:` 和渐变角度 |
| 主题与复用     | `@theme inline`、`@apply`、CSS 自定义变量、`:class` 数组与运行时状态绑定                                                                   |

## 网格、间距与输入预览

- 在首页搜索 `grid-flow-row-dense`，比较按行排列和回填空位时 3 号色块的位置。搜索 `col-span-2`、`-row-start-2` 或 `order-first`，观察蓝色 2 号的位置、跨度和顺序。
- 搜索 `grid-cols-3` 查看等分列，搜索 `grid-cols-[64px_1fr]` 比较固定列和弹性列。容器需要 `grid`，定位、排序、`justify-self-*` 加在子项上。`display`、`align-content`、`align-items`、`align-self`、`justify-content` 页也有网格预览。
- `gap`、`row-gap`、`column-gap` 使用两行 Flex 色块，双值依次表示行距和列距。网格的 `grid-row-gap` 和 `grid-column-gap` 是对应单轴间距的别名。
- 搜索 `caret-color`，点击卡片内的输入框并输入文字，比较插入光标的颜色。系统输入法或主题可能影响显示。

## 支持边界

首页显示当前编译目标的示例数量。平台条件既控制可见示例，也控制参与生成的 CSS 候选。App 动画需要 Vapor 5.31+，背景模糊需要 Vapor 5.25+；示例没有给这些对象设置 `flatten`。

官方 CSS 目录包含仅 Web 支持的属性和受限枚举，不能将全部目录视为所有端都支持。滚动驱动动画还取决于浏览器对对应 CSS 的支持。

| 当前编译目标                 | 示例数 |
| ---------------------------- | -----: |
| Web                          |   1060 |
| Android / iOS（Vapor 5.41+） |    890 |
| HarmonyOS（Vapor 5.41+）     |    874 |
| 微信小程序 / 支付宝小程序    |    889 |

**网格布局**　[App Vapor 5.41 起支持 Grid](https://doc.dcloud.net.cn/uni-app-x/css/display.html)。示例使用 `#if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)` 筛选工具类和预览。微信和支付宝小程序可查看 16 个网格属性的示例。旧版 App 和其他小程序仅保留说明入口。小程序实际布局取决于渲染引擎，微信 Skyline 需单独验证。`inline-grid`、`subgrid`、轨道值 `none`、`min-content` 与 `repeat(auto-fit, …)` 只在 Web 演示。App 5.41+ 将 `justify-self-start/end` 对应的 `flex-start/end` 转为 `start/end`，负网格线和负排序展开为整数。

**间距与光标**　官方标注 [column-gap](https://doc.dcloud.net.cn/uni-app-x/css/column-gap.html) 从 5.32、[row-gap](https://doc.dcloud.net.cn/uni-app-x/css/row-gap.html) 与 [gap](https://doc.dcloud.net.cn/uni-app-x/css/gap.html) 从 5.33、[caret-color](https://doc.dcloud.net.cn/uni-app-x/css/caret-color.html) 从 5.36 支持 App Vapor。HX 5.39 的原生编译器会对行列间距报警，并拒绝光标颜色 `auto`。因此 App 间距与光标 `auto` 预览从 5.41 开启，其他光标颜色从 5.36 开启。微信和支付宝小程序展示三组间距，暂不展示光标颜色。

**盒子阴影**　示例列出 Tailwind 原始值。以 `shadow-md` 为例，Web 显示两层，App 编译时只保留第一层 `0 4px 6px -1px rgba(0,0,0,0.1)`。单独使用 `ring` 时，App 只引用当前规则声明的阴影层，未完整支持多层组合。

根据[盒子阴影官方说明](https://doc.dcloud.net.cn/uni-app-x/css/box-shadow.html)，HarmonyOS 不支持 inset 与扩散半径，因此 `shadow-sm` 到 `shadow-2xl` 不参与该端生成。Android 和 iOS 的 Vapor 5.41+、微信和支付宝小程序、Web 都可预览 `shadow-lg/50`、`shadow-lg shadow-blue-500/50`、`inset-shadow-*`、`ring-*` 和 `inset-ring-*`。同时给尺寸和颜色加透明度时两者相乘，例如 `shadow-lg/50 shadow-blue-500/50` 的透明度为 25%。外阴影与外环同时显示的示例只在 Web 和两个小程序中提供。

**指定过渡属性**　以 `transition-opacity` 为例，App 编译工具类和 `@apply` 时会读取 `@theme` 中的静态默认值。使用 Tailwind 默认主题时，生成的时长和缓动曲线如下。

```css
transition-duration: var(--tw-duration, 150ms);
transition-timing-function: var(--tw-ease, cubic-bezier(0.4, 0, 0.2, 1));
```

可搭配 `duration-300 ease-linear` 改为 300ms 匀速过渡。运行时修改 `--default-transition-*` 不会改变已展开的值。依赖 `var()` 或 `env()` 的动态默认值会保留原样，HV 5.41 仍可能提示嵌套回退警告。Web 和小程序不做上述单层阴影和过渡回退转换。

App Vapor 5.41+ 支持百分比 min/max 宽高。模板中的百分比 min/max 尺寸与默认命名字间距示例仅在 Web 展示。微信和支付宝小程序可搜索 `backdrop-blur-sm backdrop-brightness-125` 检查模糊和亮度叠加。App 移除背景模糊使用 `[backdrop-filter:none]`；`backdrop-blur-none` 的空变量组合只在 Web 展示。

Tailwind 的分栏、滤镜、遮罩等不能只根据工具类名称判断为原生支持。`space-*`、`divide-*`、`hover:`、`focus:`、`group-*`、`peer-*` 等生成复杂选择器的写法还受插件默认 strict 过滤限制，本模板没有把它们当作已支持的实例。Web、微信和支付宝小程序可在文字颜色页预览 `md:text-red-500` 和 `dark:text-blue-400`。App Vapor 5.41+ 也可使用 `sm:`、`md:` 等断点，默认分别对应 640px、768px。

已有 HBuilder V 5.33 配套 SDK 的原生 CSS 检查未保留 `lines`、`text-decoration-color`、`background-clip`、`letter-spacing: normal`、`color: currentColor`、`z-index: auto` 和角度渐变的有效声明。这些示例暂限制到 Web，并在属性说明中标出官方支持范围与当前编译边界。`lines` 在 Web 中用 `line-clamp-1` 到 `line-clamp-4` 工具类生成 `-webkit-line-clamp`，展示对应的多行截断效果。该记录仅对应实测 SDK，其他 HV 或 HX SDK 版本需分别验证。

Tailwind v4 的 `rotate-*`、`scale-*`、`translate-*` 生成独立的 CSS 属性；本示例使用 `[transform:rotate(20deg)]` 等任意属性语法对应官方支持的 `transform`。`text-[length:40rpx]` 与 `border-[length:12rpx]` 使用长度类型提示，避免被识别为颜色。

Node 检查覆盖六端 class 与声明生成，配套 SDK 检查覆盖原生 CSS 编译；它们不能代替设备上的字体、动画、事件与布局验收。
