# Tao Tailwind X 配置与使用说明

本文列出当前配置和处理边界。安装、Vite 注册与 CSS 入口见 [README.md](./README.md)，局部生成和组件隔离见 [STYLE-GENERATION.md](./STYLE-GENERATION.md)。

## 基本配置

在 Vite 配置中使用入口的绝对路径，`uniAppXTailwind()` 必须放在 `uni()` 前面，使 Tailwind 指令先于 uni/Sass 处理：

```js
import { fileURLToPath } from 'node:url'
import { uniAppXTailwind } from 'tao-tailwindx'

const entry = fileURLToPath(new URL('./tailwind.css', import.meta.url))

uniAppXTailwind({
	entry,
	customAttributes: {
		'app-dialog': ['content-class']
	},
	colorVariables: ['--brand']
})
```

以上配置放在 uni-app x 项目根目录，`tailwind.css` 与 `App.uvue` 同级。插件返回的数组可直接放入 Vite 的 `plugins`，无需展开。Node 构建入口只在构建配置中导入。

Tailwind 入口使用 `tao-tailwindx/tailwind.css`，由 `App.uvue` 导入同一个入口。插件只替换匹配 `entry` 的导入，保留其他导入和手写样式。公共 CSS、脚本及 SFC 按当前平台执行条件编译，未启用分支不参与依赖收集。入口中的相对路径导入支持普通写法和分层写法，例如 `@import './colors.css' layer(theme);`。

## 配置项

| 参数                        | 默认值                               | 用途                                                                |
| --------------------------- | ------------------------------------ | ------------------------------------------------------------------- |
| `entry`                     | 未配置                               | Tailwind CSS 入口绝对路径，App 样式和组件 `@apply` 共用             |
| `reference`                 | 未配置                               | 未提供 `entry` 时使用的入口路径                                     |
| `componentLocalStyles`      | `true`                               | 按 SFC 及其已扫描脚本依赖生成局部工具类；`false` 使用全局工具类模式 |
| `customAttributes`          | `{}`                                 | 按标签名声明额外承载 class 的属性                                   |
| `strict`                    | `true`                               | 过滤不符合 class 选择器规则的复杂选择器                             |
| `allowEscapedSelectors`     | Web 为 `true`，其他为 `false`        | 是否允许 CSS 转义类选择器                                           |
| `allowDarkVariantSelectors` | Web、小程序为 `true`，其他为 `false` | 是否保留 Tailwind 官方 `dark:` 变体选择器                           |
| `colorVariables`            | `[]`                                 | 显式选择非 Web 端需要生成 RGB 通道的自定义颜色变量                  |
| `themeValues`               | 未配置                               | 从指定 CSS 文件导出主题变量数据                                     |
| `include`                   | 匹配 `.css`、`.pcss`、`.postcss`     | CSS 清洗器处理的额外文件匹配规则                                    |
| `exclude`                   | 匹配 `node_modules`、`unpackage`     | CSS 清洗器排除的文件匹配规则                                        |
| `utsRenameRetry`            | `false`                              | 为 uts2js 缓存改名启用重试处理                                      |
| `tailwind`                  | `{}`                                 | 透传给 `@tailwindcss/postcss` 的选项；`optimize` 始终为 `false`     |
| `debug`                     | `false`                              | 输出构建、归属和热更新诊断信息                                      |

`include`、`exclude` 和 `colorVariables` 接收字符串或正则表达式的数组。颜色变量字符串按完整名称匹配，正则用于批量选择。

`strict: false` 只放宽选择器过滤，不恢复被删除的声明或 at-rule；允许选择器通过也不代表目标平台支持它。

## 自定义 class 属性

默认转换 `class` 和 `hover-class`。其他承载 class 的属性需显式声明：

```js
customAttributes: {
	'*': [/Class$/],
	'app-dialog': ['content-class', 'pt']
}
```

`*` 匹配所有标签；每个标签对应属性名字符串或正则表达式的数组。静态值、动态绑定和对象成员中的 class 字符串均会转换。

只配置真正承载 class 的字段；对象会递归处理字符串，不应包含需要保持原样的普通文案。插件在绑定处转换，不修改脚本变量、比较条件或传入对象；动态 `v-bind` 仅处理匹配的样式字段，`v-bind="$attrs"` 保留原写法。

该配置只控制类名转换，不授权样式穿透。跨组件定制仍需遵守组件隔离及 `externalClasses` 契约。

## Class 安全名称

仅含 `[a-zA-Z0-9_-]` 的普通 class 保持原样，特殊字符转换为可读名称：

```text
p-0!            → p-0-important
dark:text-white → dark-text-white
text-[#fff]     → text-fff
-mt-[1px]       → -mt-1px
mt-[-1px]       → mt-neg-1px
w-[1.5px]       → w-1dot5px
w-[50%]         → w-50-percent
```

末尾 `!` 转为 `-important`，百分号转为 `-percent`，小数点用 `dot`，任意值的数字负号用 `neg-`，其他符号简化为 `-`。CSS 选择器与绑定结果使用同一规则，保留声明的 `!important`。

源码始终使用原始 Tailwind 类名，转换函数由插件按需注入，无需业务代码手动导入。不要只修改模板或 CSS 的一侧。

可读名称可能发生碰撞，例如 `p-0!` 与自定义 `p-0-important`。同一次编译发现不同原名映射到同一名称时会报错，需要调整源类名；关闭局部生成不会关闭碰撞检查。

运行时转换不会生成新的 CSS。`'p-' + size` 等拼接应改为扫描范围内的完整类名映射，或通过公共 `@source inline(...)` 显式收录。

## 颜色变量与透明度

非 Web 端会转换 Tailwind 的 `color-mix()`、oklab 等颜色表达式。自定义颜色变量需要 RGB 通道时，通过 `colorVariables` 显式选择：

```js
colorVariables: ['--brand', /^--accent-/]
```

例如 `--brand: #2563eb` 会补充 `--brand-rgb: 37,99,235`，透明度表达式可转换为 `rgba(var(--brand-rgb),0.5)`，原变量保留。Web 不注入这些通道。

- 所选变量在每个作用域都必须使用可转换的不透明 hex、rgb 或 oklch 色值；别名或半透明覆盖会报错。
- 可在未选中的 `--color-*` 映射里引用所选颜色变量；符合条件的别名生成对应通道，保持皮肤切换语义。
- 例如在 `@theme` 中定义 `--color-brand: var(--brand)` 并选中 `--brand` 后，`@apply bg-brand/50` 也会使用 RGB 通道。直接使用半透明色时，`bg-[#ff000080]/50` 的最终透明度约为 25%。
- 已选变量的断点和暗色变体（如 `sm:bg-brand/75`、`dark:bg-brand/25`）同样保留透明度。静态命名色可以直接写成 `bg-[red]/50`，非 Web 端生成 `rgba(255,0,0,0.5)`。`currentColor` 等动态值不能静态换算。
- 小程序支持用百分比变量调整颜色不透明度。例如设置 `--opacity: 30%` 后，`bg-blue-500/(--opacity)` 和 `@apply text-blue-500/(--opacity)` 都会随变量变化。支持嵌套回退和计算，例如 `bg-blue-500/[var(--alpha,var(--opacity,30%))]`、`bg-brand/[calc(var(--opacity)*0.5)]`。
- 小程序优先使用已配置的 RGB 通道。若入口中用 `.skin { --color-brand: #ffaa00; }` 直接覆盖上面的别名，模板和 `@apply` 都会读取当前的 `--color-brand`。这类混合写法和 `bg-current/50` 需要渲染引擎支持 `color-mix()`。要避免这一依赖，可改为在各个皮肤中引用已配置通道的变量。
- `-rgb` 后缀用于通道变量，不应作为原始颜色变量再次选择。已有通道保持原样。
- 根、组件、媒体和皮肤作用域按原声明处理，保留顺序与 `!important`，不使用其他作用域的颜色覆盖当前值。

## 主题变量数据导出

需要在脚本或绘制 API 中读取主题值时，配置 `themeValues`：

```js
themeValues: {
	input: ['/absolute/path/theme.css', '/absolute/path/skins.css'],
	output: '/absolute/path/generated/theme-values.ts'
}
```

`input` 接收单个路径或路径数组，输入和输出均使用绝对路径。输出不能覆盖输入文件，在不区分大小写的目录中也不能仅靠大小写区分输入和输出。生成的 TypeScript 模块导出 `Map<string, string>`，键为 `模式:选择器:变量名`：

```ts
export const themeValues: Map<string, string> = new Map<string, string>([
	['light::root:--brand', '#2563eb'],
	['dark:.palette-green:--brand', '#3dd5b1']
])
```

使用 `themeValues.get('light::root:--brand')` 读取 `:root` 下的变量。键取自源文件，即使旧版编译时回退到 `page` 也不会改变。将源文件中的变量从 `page` 迁到 `:root` 时，读取该变量的键也要从 `light:page:--brand` 改为 `light::root:--brand`。

- 只读取列出的原始 CSS，不展开 `@import`，不读取清洗后的值，也不解析别名、颜色或 CSS 级联。
- 顶层变量归 `light`；直接的 `@media (prefers-color-scheme: light/dark)` 归对应模式，保留原选择器。
- 后面的输入文件覆盖前面文件中相同模式、选择器和变量的值。
- 包含变量的复杂媒体查询、`@supports`、嵌套规则、空变量值或缺失文件会报错，不覆盖已有产物。深色变量应写成 `@media (prefers-color-scheme: dark) { :root { --brand: #eee; } }`，不要将 `@media` 嵌入 `:root`。
- 配置解析时首次生成，输入变更时刷新；只在内容变化时写入，并创建输出父目录。

Node 构建工具也可从 `tao-tailwindx` 导入 `parseThemeValues(css)`，使用同一解析规则取得变量表。

## `@apply`

页面或组件样式可直接使用入口中定义的工具类和主题：

```scss
.button {
	@apply flex-row items-center text-brand;
}
```

插件自动建立入口引用，按与模板相同的平台条件读取入口和本地 CSS 导入。`@apply` 展开后保留声明顺序、重要号和动画依赖。支持对应媒体查询的平台可以单独使用 `@apply sm:p-8` 或 `@apply dark:p-7`，无需添加基础工具类。注释与字符串中的 `@apply` 不参与处理，其他 SCSS 内容保持原文。

包含 Sass 变量或插值的动态表达式必须先由 Sass 求值，不能依赖 Tailwind 扫描推导；插件顺序仍须保持在 uni 插件之前。

## 平台处理与限制

| 项目            | Web                               | App / 小程序                                                                                      |
| --------------- | --------------------------------- | ------------------------------------------------------------------------------------------------- |
| 入口的 `:root`  | 5.41+ Vapor 保留，其余转为 `page` | 5.41+ 保留，旧版转为 `page`                                                                       |
| 媒体查询        | 保留                              | 小程序保留，App 保留明暗配色查询，App Vapor 5.41+ 还保留视口、分辨率和输入设备查询                |
| 原生声明与变量  | 保留浏览器原生形式                | 清理 `content`、`resize` 和 `display: block/table`，适配颜色与部分计算值。见下文 `@property` 限制 |
| `display: grid` | 保留                              | 微信和支付宝小程序、App Vapor 5.41+ 保留，其他情况继续过滤                                        |
| 动画            | 保留                              | 保留关键帧与动画声明，按目标 SDK 和节点支持范围验收                                               |

`@layer` 会展开，明显非法的 `#...` 占位值会删除；合法任意值继续处理。Tailwind 优化全端关闭，避免改写已适配的声明形式。

### App 组合工具类与换肤

App Vapor 5.41+ 可以在同一个静态类名字符串或同一条 `@apply` 中组合主题色阴影、内外环和线性渐变。插件会把颜色直接写入组合属性，避免 App 多层引用变量时丢色。运行时分别拼接的类名无法保证生成对应的组合规则。

```css
@theme {
	--color-linked: var(--brand);
}
:root {
	--brand: #2563eb;
	--alpha: 30%;
	--tint: 40%;
	--pair: 4px 10px;
}
.skin {
	--color-linked: #ffaa00;
	--alpha: 60%;
	--tint: 80%;
	--pair: 0 12px;
}
```

在入口 CSS 中加入以上声明，并配置 `colorVariables: ['--brand']`。给父节点增删 `skin`，可以对照以下效果。

- `shadow-lg/(--alpha) shadow-linked/(--tint)` 的第一层阴影从蓝色 12% 变为橙色 48%。单独使用 `inset-shadow-sm/(--alpha)` 时，默认内阴影的不透明度从 30% 变为 60%。
- `bg-linear-to-r from-linked/50 to-teal-500` 的起始色随皮肤切换，默认色标位置为 0% 和 100%。三色渐变可以加 `via-purple-500`，默认位于 50%。
- `px-(--pair)` 的左右内边距从 4px、10px 变为 0、12px。App 使用物理方向，不随书写方向互换。

百分比和双值间距从入口及其本地导入的 CSS 静态计算。百分比变量在各处均需写成百分比，双值间距支持 0、px、rpx 和百分比。两个参与乘法的变量请在同一条皮肤规则中声明，缺少的一项按根作用域取值。单独通过行内样式或脚本改写原变量不会同步更新派生值。

App 的盒子阴影仅保留一层，不能同时显示阴影和外环。未指定内外环颜色时使用黑色。HarmonyOS 示例不使用内阴影和扩散半径。独立的 `translate`、`scale` 和 `outline` 属性受目标 SDK 限制，位移和缩放示例使用 `[transform:translateX(24px)]` 等写法。

### 小程序组合工具类

微信和支付宝小程序的公共样式只注册 Tailwind 标为 `inherits: false` 且被入口样式、工具类或扫描到的静态 `@apply` 读写的 `--tw-*` 变量。插件不向每个带类名的节点写入重置值。主题变量仍可继承。

- 微信在公共 WXSS 中保留顶层 `@property`。
- 支付宝独立编译器 `mini-pkg-builder` 0.108.16 的 Web 和 concurrent 模式拒绝顶层 `@property`，因此公共 ACSS 用 `@media not (device-width: 0px)` 包裹注册。该编译器的原生 ZRender 模式会移除 CSS 变量及注册描述符，完整效果需在目标渲染器验证。
- App 和其他小程序仍过滤 `@property`。

小程序端会把 Tailwind 生成的初始值补到缺少回退值的 `var()` 中。例如单独使用 `translate-x-3` 时，另一轴默认为 `0`，再加 `translate-y-2` 仍能覆盖。局部工具类、全局模式和 `@apply` 的处理一致，手写 CSS 不参与这项转换。

**回退值无法阻止继承。** 例如父节点使用 `border border-dashed`，子节点只用 `border`。支持并保留 `@property` 时子节点为实线。若注册被移除或忽略，子节点可能继承 `dashed`，此时 `var(--tw-border-style, solid)` 不会使用 `solid`。可在子节点显式加 `border-solid`。独立变换属性、渐变和滤镜也需目标渲染引擎支持。

- `bg-linear-to-r from-blue-500 to-teal-500` 默认从 0% 渐变到 100%，可用 `from-10%`、`to-90%` 调整色标。
- `shadow-lg shadow-blue-500/50 ring-2 ring-blue-500` 保留多层阴影、颜色和外环。`shadow-lg/50` 把默认阴影的不透明度设为 50%，搭配 `shadow-[red]`、`shadow-[#f00]` 或 `shadow-[hsl(0_100%_50%)]` 都会得到 50% 不透明度的红色阴影。搭配 `shadow-blue-500/50` 后不透明度为 25%。
- 阴影尺寸可以使用 `shadow-lg/(--opacity)`。将百分比变量写在阴影颜色上时，例如 `shadow-lg/50 shadow-blue-500/(--opacity)`，两层不透明度相乘需要渲染引擎支持 `color-mix()`。使用主题变量颜色时，按上文配置 `colorVariables`。
- `backdrop-blur-sm backdrop-brightness-125` 同时保留模糊与亮度。App 仍按单层阴影和当前规则内的背景滤镜处理。
- 微信和支付宝小程序对 `px`、`py`、`mx`、`my` 的双值和变量保留逻辑属性。例如 `--pair: 4px 10px` 配合 `px-(--pair)`，从左到右时左右内边距分别为 4px 和 10px，从右到左时互换。支付宝会先输出物理方向属性，供不支持逻辑属性的渲染器使用。该回退支持静态双值和单值变量，无法拆分运行时双值变量或随书写方向互换。App 沿用物理方向属性。
- 默认 `dark:` 跟随系统配色。使用 `@custom-variant dark (&:where(.dark, .dark *));` 时，小程序将模板和 `@apply` 的深色条件展开为 `.目标类.dark` 和 `.dark .目标类`。这样可通过微信 WXSS 编译，但会比 Web 的 `:where()` 多一个类的优先级。组件隔离仍然生效。`strict` 默认开启时，App 和小程序的 `@apply` 会过滤不支持的嵌套选择器，如 `hover:`，保留同一条指令中的基础样式。

### Grid 网格布局

按 [DCloud 的 Grid 支持范围](https://doc.dcloud.net.cn/uni-app-x/css/display.html)，App 需要 Vapor 和 5.41+ 编译器。插件从 SDK 读取 `UNI_APP_X_DOM2` 和 `UNI_COMPILER_VERSION`，工具类和 `@apply` 均可使用。示例沿用上文的 `--spacing: 1px`。

```vue
<view class="grid grid-cols-3 gap-8">
	<view class="col-span-2"><text>占两列</text></view>
	<view class="justify-self-end"><text>靠右</text></view>
</view>
```

- App Vapor 5.41+ 把 `justify-self-start`、`justify-self-end` 的 `flex-start`、`flex-end` 转成 `start`、`end`。负网格线和负排序（如 `-col-start-2`、`-order-1`）在非 Web 端展开为静态整数。Web 保留 Tailwind 原始输出。
- App 用 `grid-cols-*`、`grid-rows-*` 分别指定轨道，用 `col-*`、`row-*` 定位。避免 `grid-template-areas`、`grid-area`、`subgrid`、`min-content`、`repeat(auto-fit, …)`、`repeat(auto-fill, …)` 和轨道值 `none`。App 不支持 `inline-grid`。
- 微信、支付宝小程序的 `grid` 和 `@apply grid` 均保留 `display: grid`，无需手写同名样式。小程序的布局能力取决于渲染引擎，微信 Skyline 需单独验证。
- 其他小程序、旧版或版本未知的 App、非 Vapor App 仍过滤 `display: grid`。其他网格声明不会自动转为 Flex。跨端项目可用 `#if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)` 包裹网格示例与对应的 class 数据。

### 响应式断点

```vue
<view class="w-1/2 sm:w-1/3 md:w-1/4"></view>
```

App Vapor 5.41+ 按页面可用视口宽度匹配。以上示例默认占一半，达到 640px 后占三分之一，达到 768px 后占四分之一。`@apply w-1/2 sm:w-1/3 md:w-1/4` 也会生成对应的媒体查询。

- App 的宽高查询只支持 `px`，零可省略单位。插件仅在 App Vapor 5.41+ 将 Tailwind 生成的 `rem` 宽度断点及 `container` 对应的最大宽度按 `1rem = 16px` 换算。自定义断点建议统一使用 `px`。Web 和小程序保留原查询。
- 小程序会将 `container` 和 `@apply` 生成的 `@media` 移到选择器外，并保留前后声明顺序。开发构建无需开启压缩。
- App Vapor 5.41+ 还可查询方向、宽高比、分辨率和指针能力。查询条件不支持 `var()`、`env()` 和 `calc()`。`hover:` 等伪类选择器仍受 `strict` 限制。旧版、版本未知和非 Vapor App 仅保留明暗配色查询。
- App 的 `:root` 变量只能随明暗配色切换。按视口覆盖变量请用 `page`。详见 [DCloud 媒体查询说明](https://doc.dcloud.net.cn/uni-app-x/css/common/at-rules.html#media)。

### 全局变量与页面覆盖

插件根据 `UNI_COMPILER_VERSION` 判断编译器版本。5.41 起，App Vapor、Web Vapor 和小程序保留 Tailwind 主题及入口导入样式中的 `:root`。旧版或无法识别版本时，插件先将 `:root` 转为 `page`，再交给框架编译。

Web VDOM 继续转为 `page`。在 5.41 中，Web VDOM 会为 `:root` 添加 App 作用域，但 HTML 根元素没有对应的作用域标记，导致主题变量无法生效。

最终选择器由目标 SDK 决定。5.41 的 Web Vapor 将全局变量作用到 HTML 根元素，App Vapor 提取应用级默认变量，微信和支付宝小程序将 `:root` 映射为 `page`。5.39 的支付宝小程序编译器则会将 `page` 中的变量移到 `:root`，因此在最终的 `app.acss` 中仍能看到 `:root`。

- 仅在 `App.uvue` 的全局样式或其导入的 CSS 中使用 `:root`。跨端使用时只放 CSS 变量，页面或组件内的 `:root` 会被框架忽略。参见[官方 `:root` 使用限制](https://doc.dcloud.net.cn/uni-app-x/css/common/selector.html#root)。
- 可在 `@media (prefers-color-scheme: dark)` 中覆盖默认变量。Web、微信和支付宝小程序需要在 `manifest.json` 对应平台配置中开启 `darkmode` 才能保留深色样式。
- 已有 `page` 规则保持不变。页面可用 `page` 覆盖同名默认变量，`height`、`background-color` 等页面样式也留在 `page`。
- 设置 `styleIsolation: 'isolated'` 的页面不能依赖 App 的 `page` 变量，包括旧版回退到 `page` 的变量。此时需在页面或组件内定义所需变量。参见 [page 选择器与 CSS 变量继承](https://doc.dcloud.net.cn/uni-app-x/css/common/style-isolation.html#page-css-variables)。

### 动画

App 的 Tailwind 静态主题动画会内联 `--animate-*` 值，不能再通过覆盖该变量调整动画。含 `var()` / `env()` 的动态主题动画保持引用，运行支持需单独验收；手写动画不参与该内联。

### 计算值与单位

非 Web 端仅折叠 Tailwind 工具类和 `@apply` 生成的、可静态求值且保持属性语义的计算，手写或来源不明的 CSS 不参与该静态折叠：

```text
calc(1px * 12)                 → 12px
calc((12px + 8px) * 2)         → 40px
calc(100% - 20px)              → 保留
calc(var(--spacing) * 4)       → 保留
1rem                          → 保留原单位
```

除上文的[响应式断点](#响应式断点)适配外，不跨单位换算。残留变量、未知函数、除零或非有限结果时保留整个表达式。自定义属性中的计算保留原值，只有内联到具体属性且符合条件时才参与折叠。

`calc(infinity * 1px/rpx)` 和对应单位的 `3.40282e38` 特殊值在具体属性上转为 `9999px/rpx`；这是特殊兼容处理，自定义属性不参与。Web 保留原计算，仅在 SCSS 编译前保护 Sass 无法解析的 infinity 写法。

保留单位或表达式不代表目标端可用。插件不补齐 `rem` 等单位支持，也不能让全部 Web CSS 在 App 可用；属性、节点和组件隔离限制需按目标 SDK 编译与运行验收。

### Windows 缓存改名

遇到 `[plugin:uts] EPERM` 等 uts2js 滚动缓存改名错误时，可显式设置 `utsRenameRetry: true`。

该选项修改当前进程的 `fs.renameSync`，只针对匹配 `.uts2js` 的目标路径和可重试错误。使用共享重试预算；耗尽后放弃本次 `cache_` 到 `cache` 的滚动改名，后续构建可能重建该缓存。开启 `debug` 可查看放弃提示，默认不安装补丁。

维护者的检查命令和 SDK 配置见源码仓库中的 `PUBLISHING.md`，发布版本的实测记录见 [CHANGELOG.md](./CHANGELOG.md)。
