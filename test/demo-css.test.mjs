import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { stripTypeScriptTypes, createRequire } from 'node:module'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import postcss from 'postcss'
import { uniAppXTailwind } from '../src/index.mjs'
import { toSafeClassName } from '../src/class-name.mjs'
import { createConditionContext, filterConditions } from '../src/conditions.mjs'

const fixture = fileURLToPath(new URL('./demo-template/', import.meta.url))
const catalogPath = fixture + 'pages/css/catalog.ts'

function useVaporCompiler(t, version) {
	const names = ['UNI_PLATFORM', 'UNI_APP_X', 'UNI_APP_X_DOM2', 'UNI_COMPILER_VERSION']
	const previous = new Map(names.map((name) => [name, process.env[name]]))
	t.after(() => {
		for (const [name, value] of previous) {
			if (value == null) delete process.env[name]
			else process.env[name] = value
		}
	})
	process.env.UNI_APP_X = 'true'
	process.env.UNI_APP_X_DOM2 = 'true'
	process.env.UNI_COMPILER_VERSION = version
}

async function readCatalog(platform) {
	const source = filterConditions(
		await readFile(catalogPath, 'utf8'),
		createConditionContext(platform),
		catalogPath
	)
	const code = stripTypeScriptTypes(source, { mode: 'strip' })
	return (await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64')))
		.cssDemos
}

test('命名颜色、容器尺寸与字号使用两个代表值，常用语法可在对应端查到', async () => {
	const theme = postcss.parse(
		await readFile(new URL('../node_modules/tailwindcss/theme.css', import.meta.url), 'utf8')
	)
	const colors = new Map()
	theme.walkDecls(/^--color-/, (decl) => colors.set(decl.prop.slice(8), decl.value))
	for (const platform of [
		'web',
		'app-android',
		'app-ios',
		'app-harmony',
		'mp-weixin',
		'mp-alipay'
	]) {
		const demos = await readCatalog(platform)
		for (const [property, prefix] of [
			['color', 'text'],
			['background-color', 'bg'],
			['border-color', 'border']
		]) {
			const samples = new Map(
				demos
					.find((demo) => demo.property === property)
					.cases.map((sample) => [sample.className, sample])
			)
			assert.deepEqual(
				[...samples.keys()].filter((name) => colors.has(name.slice(prefix.length + 1))),
				[`${prefix}-red-500`, `${prefix}-blue-500`],
				`${platform}: ${property} 只需用两个代表色演示命名颜色`
			)
			for (const name of ['red-500', 'blue-500'])
				assert.equal(
					samples.get(`${prefix}-${name}`)?.value,
					colors.get(name),
					`${platform}: ${prefix}-${name} 与当前版本的主题色值不一致`
				)
			assert.ok(samples.has(`${prefix}-red-500/50`), platform)
			assert.ok(samples.has(`${prefix}-red-500!`), platform)
		}
		for (const [property, prefix] of [
			['width', 'w'],
			['min-width', 'min-w'],
			['max-width', 'max-w']
		]) {
			const samples = demos
				.find((demo) => demo.property === property)
				.cases.filter((sample) =>
					/^(?:min-w|max-w|w)-(?:[23]xs|xs|sm|md|lg|xl|[2-7]xl)$/.test(sample.className)
				)
			assert.deepEqual(
				samples.map((sample) => [sample.className, sample.value]),
				[
					[`${prefix}-3xs`, '160px'],
					[`${prefix}-2xs`, '200px']
				],
				`${platform}: ${property} 只需用两个适合预览的命名尺寸`
			)
		}
		assert.deepEqual(
			demos
				.find((demo) => demo.property === 'font-size')
				.cases.filter((sample) =>
					/^text-(?:xs|sm|base|lg|xl|[2-9]xl)$/.test(sample.className)
				)
				.map((sample) => sample.className),
			['text-sm', 'text-lg']
		)
		const names = new Set(demos.flatMap((demo) => demo.cases.map((sample) => sample.className)))
		for (const name of [
			'shadow-2xs',
			'shadow-xs',
			'size-64',
			'size-1/2',
			'py-8 px-24',
			'my-8 mx-24',
			'rounded-xs',
			'rounded-4xl',
			'rounded-t-lg',
			'text-sm',
			'text-lg',
			'text-base/24',
			'text-base/(--demo-leading)',
			'font-sans',
			'transform-(--demo-transform)',
			'backdrop-blur-sm'
		])
			assert.ok(names.has(name), `${platform}: ${name}`)
		assert.equal(names.has('shadow-lg'), platform !== 'app-harmony', platform)
		for (const name of ['tracking-wide', 'min-w-full', '[&]:text-blue-500'])
			assert.equal(names.has(name), platform === 'web', `${platform}: ${name}`)
		for (const name of [
			'shadow-lg/50',
			'md:text-red-500',
			'dark:text-blue-400',
			'inset-shadow-sm',
			'ring-2 ring-blue-500',
			'bg-linear-to-r from-blue-500 to-teal-500',
			'backdrop-blur-sm backdrop-brightness-125'
		])
			assert.equal(
				names.has(name),
				platform === 'web' || platform.startsWith('mp-'),
				`${platform}: ${name}`
			)
	}
})

test('动画变量示例在 App 展开静态主题，其他端保留引用，并使用全局关键帧', async (t) => {
	const previous = process.env.UNI_PLATFORM
	t.after(() => {
		if (previous == null) delete process.env.UNI_PLATFORM
		else process.env.UNI_PLATFORM = previous
	})
	for (const platform of [
		'web',
		'app-android',
		'app-ios',
		'app-harmony',
		'mp-weixin',
		'mp-alipay'
	]) {
		const animation = (await readCatalog(platform)).find(
			(demo) => demo.property === 'animation'
		)
		const sample = animation.cases.find((sample) => sample.className.startsWith('animate-('))
		assert.ok(sample, platform)
		process.env.UNI_PLATFORM = platform
		const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css', utsRenameRetry: false })
		const app = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-app-style')
		const classes = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class')
		const compiled = await app.transform(
			"@import './tailwind.css';",
			fixture + 'App.uvue?vue&type=style&index=0&lang.css'
		)
		const root = postcss.parse(compiled.code)
		let animationValue
		root.walkDecls(sample.value.slice(4, -1), (decl) => {
			animationValue = decl.value
		})
		assert.equal(animationValue, 'demo-slide 2s ease-in-out infinite alternate')
		const globalFrames = new Map()
		root.walkAtRules('keyframes', (frame) => globalFrames.set(frame.params, frame))
		const frames = globalFrames.get('demo-slide')
		assert.ok(frames, '变量中的自定义动画名必须有对应的全局关键帧')
		assert.deepEqual(
			frames.nodes.map((frame) => [frame.selector, frame.first.prop, frame.first.value]),
			[
				['from', 'transform', 'translateX(0px)'],
				['to', 'transform', 'translateX(120px)']
			]
		)
		const file = fixture + 'pages/css/property.uvue'
		const source = await readFile(file, 'utf8')
		// 页面关键帧会被 Vue 改名，变量不能依赖这些局部定义。
		postcss
			.parse(source.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1])
			.walkAtRules('keyframes', (frame) => {
				assert.notEqual(frame.params, 'demo-slide')
			})
		const local = await classes.transform(source, file)
		let value
		for (const style of local.code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g))
			postcss.parse(style[1]).walkRules('.' + toSafeClassName(sample.className), (rule) => {
				value = rule.nodes.find((node) => node.prop === 'animation')?.value
			})
		assert.equal(value, platform.startsWith('app-') ? animationValue : sample.value, platform)
	}
})

async function runDemoPage(file, state, demos, platform) {
	const watches = new Map()
	const path = fixture + file
	const source = filterConditions(
		await readFile(path, 'utf8'),
		createConditionContext(platform),
		path
	)
	const script = source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1]
	return runInNewContext(
		stripTypeScriptTypes(script.replace(/^import .*$/gm, '') + '\n;(' + state + ')'),
		{
			cssDemos: demos,
			nextTick: queueMicrotask,
			computed: (callback) => ({
				get value() {
					return callback()
				}
			}),
			ref: (initial) => {
				let value = initial
				const state = {
					get value() {
						return value
					},
					set value(next) {
						value = next
						watches.get(state)?.()
					}
				}
				return state
			},
			watch: (state, callback) => watches.set(state, callback),
			onLoad() {},
			uni: {}
		}
	)
}

test('示例可按工具类搜索，搜索后重置展示数量并能找到后面的写法', async () => {
	const demos = await readCatalog('web')
	const home = await runDemoPage('pages/index.uvue', '{query, groups}', demos, 'web')
	home.query.value = ' TEXT-RED-500 '
	assert.deepEqual(
		Array.from(home.groups.value.flatMap((group) => group.items.map((demo) => demo.property))),
		['color']
	)
	home.query.value = 'shadow-lg'
	assert.equal(home.groups.value[0].items[0].property, 'box-shadow')
	home.query.value = 'grid-flow-col-dense'
	assert.equal(home.groups.value[0].title, '网格布局')
	assert.equal(home.groups.value[0].items[0].property, 'grid-auto-flow')
	const detail = await runDemoPage(
		'pages/css/property.uvue',
		'{demo, caseQuery, visibleCount, filteredCases, visibleCases}',
		demos,
		'web'
	)
	detail.demo.value = demos.find((demo) => demo.property === 'color')
	assert.equal(detail.visibleCases.value.length, 12)
	detail.visibleCount.value += 12
	assert.equal(detail.visibleCases.value.length, detail.demo.value.cases.length)
	detail.caseQuery.value = ' TEXT-(--ACCENT) '
	assert.equal(detail.visibleCount.value, 12)
	assert.equal(detail.visibleCases.value.length, 1)
	assert.equal(detail.visibleCases.value[0].className, 'text-(--accent)')
	detail.caseQuery.value = '没有这个写法'
	assert.equal(detail.filteredCases.value.length, 0)
	detail.caseQuery.value = ''
	assert.equal(detail.visibleCases.value.length, 12)
})

test('小程序重播先移除动画节点，下一轮渲染再挂载，播放结束后仍能重播', async () => {
	const file = 'pages/css/property.uvue'
	const source = await readFile(fixture + file, 'utf8')
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const preview = filterConditions(source, createConditionContext(platform), fixture + file)
		assert.match(preview, /v-if="animationVisible"\s+class="animation-subject"/)
		const { animationVisible, running, replay } = await runDemoPage(
			file,
			'{animationVisible, running, replay}',
			await readCatalog(platform),
			platform
		)
		assert.equal(running.value, false)
		for (let i = 0; i < 2; i++) {
			replay()
			assert.equal(animationVisible.value, false)
			await Promise.resolve()
			assert.equal(animationVisible.value, true)
			assert.equal(running.value, true)
		}
	}
})

test('六端均可通过官方说明入口导航，并且只加载对应属性的 DCloud 文档', async () => {
	const pagesFile = fixture + 'pages.json'
	const propertyFile = fixture + 'pages/css/property.uvue'
	const webviewFile = fixture + 'pages/webview.uvue'
	const [pagesSource, propertySource, webviewSource] = await Promise.all([
		readFile(pagesFile, 'utf8'),
		readFile(propertyFile, 'utf8'),
		readFile(webviewFile, 'utf8')
	])
	for (const platform of [
		'web',
		'app-android',
		'app-ios',
		'app-harmony',
		'mp-weixin',
		'mp-alipay'
	]) {
		const context = createConditionContext(platform)
		// 原生端移除 Web 配置后仍有尾逗号，按 pages.json 的 JSONC 规则读取。
		const routes = JSON.parse(
			filterConditions(pagesSource, context, pagesFile).replace(/,\s*([}\]])/g, '$1')
		).pages
		const route = routes.find((page) => page.path === 'pages/webview')
		const property = filterConditions(propertySource, context, propertyFile)
		const link = property.match(/:url="([^"]+)"\s+class="official-link"/)
		assert.equal(route?.style.navigationStyle, 'default', platform)
		assert.ok(link, platform)
		assert.match(property, /查看 DCloud 官方说明/)
		assert.match(webviewSource, /<web-view\b[\s\S]*?:src="url"/)
		const script = webviewSource.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1]
		let load
		const titles = []
		const notices = []
		const url = runInNewContext(
			stripTypeScriptTypes(script.replace(/^import .*$/gm, '') + '\nurl'),
			{
				ref: (value) => ({ value }),
				cssDemos: await readCatalog(platform),
				onLoad: (callback) => (load = callback),
				uni: {
					setNavigationBarTitle: ({ title }) => titles.push(title),
					showToast: ({ title }) => notices.push(title)
				}
			}
		)
		for (const name of ['https://example.com', '../index']) {
			load({ name })
			assert.equal(url.value, '', platform)
		}
		assert.equal(notices.length, 2)
		for (const name of [
			'align-content',
			'animation-fill-mode',
			'grid-column',
			'gap',
			'caret-color'
		]) {
			const destination = runInNewContext(link[1], { demo: { property: name } })
			const target = new URL(destination, 'https://demo.example')
			assert.equal(target.pathname, '/' + route.path)
			load({ name: target.searchParams.get('name') })
			assert.equal(url.value, `https://doc.dcloud.net.cn/uni-app-x/css/${name}.html`)
			assert.ok(titles.at(-1).includes(name))
		}
	}
})

test('旧版 App 不生成 Grid 或间距预览，5.39 仅保留可编译的光标颜色', async (t) => {
	useVaporCompiler(t, '5.39')
	process.env.UNI_PLATFORM = 'app-android'
	const demos = await readCatalog('app-android')
	const names = demos.flatMap((demo) => demo.cases.map((sample) => sample.className))
	assert.ok(names.includes('caret-red-500'))
	for (const name of ['grid', 'grid-cols-3', 'gap-8', '[caret-color:auto]'])
		assert.ok(!names.includes(name), name)
	const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css' })
	const classes = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class')
	const file = fixture + 'pages/css/property.uvue'
	const result = await classes.transform(await readFile(file, 'utf8'), file)
	const style = result.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1]
	postcss.parse(style).walkDecls((decl) => {
		assert.doesNotMatch(
			decl.prop,
			/^(?:grid-.+|(?:row-|column-)?gap|order|justify-self|justify-items)$/
		)
	})
})

test('App Vapor 5.41 的 @apply 保留 Grid 布局并展开负网格线和排序', async (t) => {
	useVaporCompiler(t, '5.41')
	process.env.UNI_PLATFORM = 'app-android'
	const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css' })
	const apply = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-apply-fallback')
	const result = await apply.transform(
		'.stage { @apply grid grid-cols-3 gap-8; } .item { @apply -col-start-2 -row-end-1 -order-1 justify-self-start; }',
		fixture + 'pages/css/property.uvue?vue&type=style&index=0&lang.css'
	)
	const declarations = {}
	postcss.parse(result.code).walkDecls((decl) => {
		declarations[decl.prop] = decl.value
	})
	assert.deepEqual(declarations, {
		'display': 'grid',
		'grid-template-columns': 'repeat(3, minmax(0, 1fr))',
		'gap': '8px',
		'grid-column-start': '-2',
		'grid-row-end': '-1',
		'order': '-1',
		'justify-self': 'start'
	})
})

test('App Vapor 5.41 的 @apply 将断点移到选择器外，保留前后声明顺序', async (t) => {
	useVaporCompiler(t, '5.41')
	process.env.UNI_PLATFORM = 'app-android'
	const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css' })
	const apply = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-apply-fallback')
	const result = await apply.transform(
		'.item { @apply w-1/2 sm:w-1/3 md:w-1/4; padding: 4px; } .wide { @apply sm:grid; } .custom { @apply sm:max-w-[40rem]; }',
		fixture + 'pages/css/property.uvue?vue&type=style&index=0&lang.css'
	)
	const rules = []
	postcss.parse(result.code).walkRules((rule) => {
		rules.push([rule.selector, rule.parent.params, rule.first.value])
	})
	assert.deepEqual(rules, [
		['.item', undefined, '50%'],
		['.item', '(width >= 640px)', '33.333333%'],
		['.item', '(width >= 768px)', '25%'],
		['.item', undefined, '4px'],
		['.wide', '(width >= 640px)', 'grid'],
		['.custom', '(width >= 640px)', '40rem']
	])
})

test('官方 CSS 目录中的 130 项属性均可导航，示例 class 在六端生成对应声明', async (t) => {
	useVaporCompiler(t, '5.41')
	const pagesFile = fixture + 'pages.json'
	// pages.json 保留 uni-app 条件注释，按 Web 分支预处理后核对公共路由。
	const routes = JSON.parse(
		filterConditions(
			await readFile(pagesFile, 'utf8'),
			createConditionContext('web'),
			pagesFile
		)
	).pages
	assert.ok(routes.some((page) => page.path === 'pages/css/property'))
	const file = fixture + 'pages/css/property.uvue'
	const source = await readFile(file, 'utf8')
	for (const platform of [
		'web',
		'app-android',
		'app-ios',
		'app-harmony',
		'mp-weixin',
		'mp-alipay'
	]) {
		process.env.UNI_PLATFORM = platform
		const demos = await readCatalog(platform)
		assert.equal(demos.length, 130)
		assert.equal(new Set(demos.map((demo) => demo.property)).size, 130)
		const grid = demos.filter((demo) => demo.category === '网格布局')
		assert.equal(grid.length, 16)
		for (const demo of grid) assert.ok(demo.cases.length > 0, demo.property)
		if (platform.startsWith('app-')) {
			const names = demos.flatMap((demo) => demo.cases.map((sample) => sample.className))
			assert.ok(names.includes('bg-linear-to-r from-blue-500 to-teal-500'))
			assert.ok(names.includes('bg-linear-to-r from-blue-500 via-purple-500 to-teal-500'))
			for (const name of [
				'shadow-lg/50',
				'shadow-lg shadow-blue-500/50',
				'ring-2 ring-blue-500',
				'inset-shadow-sm',
				'inset-ring-2 inset-ring-blue-500'
			])
				assert.equal(
					names.includes(name),
					platform !== 'app-harmony',
					`${platform}: ${name}`
				)
			assert.ok(!names.includes('shadow-lg ring-2 ring-blue-500'))
		}
		if (platform.startsWith('mp-')) {
			for (const demo of demos)
				assert.equal(
					demo.support.match(/小程序/g)?.length ?? 0,
					demo.cases.length ? 1 : 0,
					`${platform}: ${demo.property} 的预览说明与示例不一致`
				)
			const preview = filterConditions(source, createConditionContext(platform), file)
			assert.match(preview, /const gridPreviewClasses/)
			assert.match(preview, /v-else-if="demo.kind === 'grid'/)
			const names = demos.flatMap((demo) => demo.cases.map((sample) => sample.className))
			for (const name of ['grid', 'grid-cols-3', 'gap-8', 'gap-y-8', 'gap-x-8'])
				assert.ok(names.includes(name), name)
			for (const name of ['inline-grid', 'grid-cols-subgrid', 'grid-rows-subgrid'])
				assert.ok(!names.includes(name), name)
		}
		if (platform === 'web') assert.ok(demos.flatMap((demo) => demo.cases).length >= 350)
		const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css', utsRenameRetry: false })
		const classes = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class')
		const result = await classes.transform(source, file)
		const rules = new Map()
		for (const style of result.code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
			postcss.parse(style[1]).walkRules((rule) => {
				for (const selector of rule.selectors) rules.set(selector, rule)
			})
		}
		// 从页面读取实际基础类，检查生成的声明不覆盖当前属性，也不引入其他方向的边框。
		const borderClasses = result.code.match(/const borderPreviewClasses[^=]*=[\s\S]*?\n}/)
		assert.ok(borderClasses)
		const { borderPreviewClasses } = await import(
			'data:text/javascript;base64,' +
				Buffer.from(stripTypeScriptTypes('export ' + borderClasses[0])).toString('base64')
		)
		for (const demo of demos) {
			assert.equal(
				new Set(demo.cases.map((sample) => sample.className)).size,
				demo.cases.length,
				`${platform}: ${demo.property} 包含重复写法`
			)
			if (demo.kind.startsWith('border')) {
				const baseProperties = new Set()
				for (const name of (borderPreviewClasses[demo.property] ?? '').split(/\s+/)) {
					if (name.length === 0) continue
					const rule = rules.get('.' + toSafeClassName(name))
					assert.ok(rule, `${platform}: ${demo.property} 的基础类 ${name} 没有生成 CSS`)
					rule.walkDecls((decl) => {
						if (decl.prop.startsWith('border')) baseProperties.add(decl.prop)
					})
				}
				const prefix = demo.property.replace(/-(color|style|width)$/, '')
				// 宽度工具类自带样式声明，基础类只补颜色，不能重复覆盖工具类的默认样式。
				const expected = {
					'border': [],
					'border-width': ['color'],
					'border-color': ['width', 'style'],
					'border-style': ['width', 'color']
				}[demo.kind].map((suffix) => `${prefix}-${suffix}`)
				assert.deepEqual(
					[...baseProperties].sort(),
					expected.sort(),
					`${platform}: ${demo.property}`
				)
			}
			const cssProperty = demo.property === 'lines' ? '-webkit-line-clamp' : demo.property
			for (const sample of demo.cases) {
				const declarations = []
				for (const name of sample.className.split(/\s+/)) {
					const selector = '.' + toSafeClassName(name)
					const rule = rules.get(selector)
					assert.ok(rule, `${platform}: ${demo.property} 的 ${name} 没有生成 CSS`)
					rule.walkDecls((decl) => declarations.push(decl))
				}
				// 任意属性只声明宽度，预览需同时补同方向的实线，否则小程序计算宽度为 0。
				if (demo.kind === 'border-width') {
					const styleProperty = demo.property.replace(/-width$/, '-style')
					assert.equal(
						declarations.find((decl) => decl.prop === styleProperty)?.value,
						sample.className.startsWith('[')
							? 'solid'
							: platform === 'web'
								? 'var(--tw-border-style)'
								: 'var(--tw-border-style, solid)',
						`${platform}: ${sample.className} 的 ${styleProperty} 默认样式不正确`
					)
				}
				const expected = sample.css
					? postcss.parse(sample.css).nodes.map((decl) => decl.prop)
					: [cssProperty]
				const logicalProperties = {
					'margin-inline': ['margin-left', 'margin-right'],
					'margin-block': ['margin-top', 'margin-bottom'],
					'padding-inline': ['padding-left', 'padding-right'],
					'padding-block': ['padding-top', 'padding-bottom']
				}
				const logical =
					platform === 'web' ||
					(platform.startsWith('mp-') && sample.value.startsWith('var('))
				for (const property of expected.flatMap((name) =>
					logical ? [name] : (logicalProperties[name] ?? [name])
				))
					assert.ok(
						declarations.some((decl) => decl.prop === property),
						`${platform}: ${sample.className} 没有生成 ${property}`
					)
			}
		}
	}
})

test('插件完整转换保留条件指令原文，包括开头换行和表达式内部换行', async (t) => {
	const previous = process.env.UNI_PLATFORM
	t.after(() => {
		if (previous == null) delete process.env.UNI_PLATFORM
		else process.env.UNI_PLATFORM = previous
	})
	process.env.UNI_PLATFORM = 'app-android'
	const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css', utsRenameRetry: false })
	const classes = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class')
	for (const newline of ['\n', '\r\n']) {
		for (const expression of [
			"['paint', 'border'].includes(demo.kind)",
			`${newline} ['paint', 'border'].includes(demo.kind)${newline}`,
			`demo.kind ===${newline} 'paint'`,
			`${newline} true${newline}`
		]) {
			const first = `v-if="${expression}"`
			const second = `v-else-if="${expression}"`
			const source = `<template><view ${first} class="w-[13px]" /><view ${second} class="w-[13px]" /></template>`
			const result = await classes.transform(source, fixture + 'pages/css/property.uvue')
			assert.ok(result.code.includes(first), first)
			assert.ok(result.code.includes(second), second)
			// 确认经过了真实类名转换，避免未命中插件时的原文检查假通过。
			assert.match(result.code, /class="w-13px"/)
		}
	}
})

test('App 预览条件由配套 SDK 保留为响应式分支，不会编译为恒假', async (t) => {
	const compilerPath = process.env.UNIAPPX_TEST_VAPOR_COMPILER
	if (!compilerPath) {
		t.skip('设置 UNIAPPX_TEST_VAPOR_COMPILER 和 NODE_PATH 为 HV 或 HX 对应的配套 SDK 路径')
		return
	}
	const sdkRequire = createRequire(compilerPath)
	useVaporCompiler(
		t,
		sdkRequire('@dcloudio/vite-plugin-uni/package.json')['uni-app'].compilerVersion
	)
	process.env.UNI_PLATFORM = 'app-android'
	// 与 SDK CLI 一样初始化别名和原生标签规则，避免把 button 等框架组件误作原生节点。
	sdkRequire('@dcloudio/uni-cli-shared/dist/alias')
	const compiler = sdkRequire(compilerPath)
	const { isDom2AppNativeTag } = sdkRequire('@dcloudio/uni-shared')
	const file = fixture + 'pages/css/property.uvue'
	const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css', utsRenameRetry: false })
	const classes = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class')
	const transformed = await classes.transform(await readFile(file, 'utf8'), file)
	const template = filterConditions(
		transformed.code.match(/<template>([\s\S]*?)<\/template>/)[1],
		createConditionContext('app-android'),
		file
	)
	const warnings = []
	const result = compiler.compile(template, {
		platform: 'app-android',
		componentType: 'page',
		filename: file,
		relativeFilename: 'pages/css/property.uvue',
		className: 'PreviewRegression',
		prefixIdentifiers: true,
		inline: true,
		bindingMetadata: {
			demo: 'setup-ref',
			isGridItem: 'setup-ref',
			isFlexPreview: 'setup-ref',
			isPaintPreview: 'setup-ref'
		},
		r: (helper) => helper,
		isNativeTag: isDom2AppNativeTag,
		isUserComponent: (node) => !isDom2AppNativeTag(node.tag),
		emitSharedData() {},
		onError(error) {
			throw error
		},
		onWarn: (warning) => warnings.push(warning.message)
	})
	assert.deepEqual(warnings, [])
	assert.match(result.code, /toSharedDataBoolean\(isFlexPreview\.value\)/)
	assert.match(result.code, /toSharedDataBoolean\(isPaintPreview\.value\)/)
	if (Number.parseFloat(process.env.UNI_COMPILER_VERSION) >= 5.41)
		assert.match(result.code, /isGridItem\.value/)
	assert.doesNotMatch(result.code, /createSharedDataIf\(\(\) => false/)
})

test('演示工程的全局主题与页面 CSS 可由 HV 或 HX 配套 SDK 编译', async (t) => {
	const compilerPath = process.env.UNIAPPX_TEST_VAPOR_COMPILER
	if (!compilerPath) {
		t.skip('设置 UNIAPPX_TEST_VAPOR_COMPILER 和 NODE_PATH 为 HV 或 HX 对应的配套 SDK 路径')
		return
	}
	const sdkRequire = createRequire(compilerPath)
	const compiler = sdkRequire(compilerPath)
	const version = sdkRequire('@dcloudio/vite-plugin-uni/package.json')['uni-app'].compilerVersion
	useVaporCompiler(t, version)
	for (const platform of ['app-android', 'app-ios', 'app-harmony']) {
		process.env.UNI_PLATFORM = platform
		const plugins = uniAppXTailwind({ entry: fixture + 'tailwind.css', utsRenameRetry: false })
		const app = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-app-style')
		const globalStyle = await app.transform(
			"@import './tailwind.css';",
			fixture + 'App.uvue?vue&type=style&index=0&lang.css'
		)
		const appCss = await compiler.parseCss(globalStyle.code, {
			platform,
			componentType: 'app',
			output: 'bin',
			emitDebugJson: true
		})
		assert.deepEqual(appCss.messages, [], platform)
		const pageDecls = appCss.decoded.sections.flatMap((section) =>
			section.rules
				.filter((rule) => rule.name === 'uni-non-public-page')
				.flatMap((rule) => rule.declarations)
		)
		const brand = pageDecls.filter((decl) => decl.propertyName === '--brand')
		if (Number.parseFloat(version) >= 5.41) {
			assert.equal(appCss.appCSSVariables.light['--brand'], '#2563eb', platform)
			assert.equal(appCss.appCSSVariables.dark['--brand'], '#3b82f6', platform)
			assert.ok(appCss.appCSSVariables.light['--color-red-500'], platform)
			assert.equal(brand.length, 0, platform)
		} else {
			assert.deepEqual(
				brand.map((decl) => decl.value),
				['#2563eb', '#3b82f6'],
				platform
			)
		}
		const classes = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class')
		const apply = plugins.find((plugin) => plugin.name === 'uniappx-tailwind-apply-fallback')
		const responsive = await apply.transform(
			'.tile { @apply w-1/2 sm:w-1/3 md:w-1/4; } .stage { @apply sm:grid; }',
			fixture + 'pages/width.uvue?vue&type=style&index=0&lang.css'
		)
		const widths = await compiler.parseCss(responsive.code, {
			platform,
			output: 'bin',
			emitDebugJson: true
		})
		assert.deepEqual(widths.messages, [], platform)
		if (Number.parseFloat(version) >= 5.41) {
			const { queries, rules } = widths.decoded.media
			assert.deepEqual(
				rules
					.filter((rule) => rule.query < queries.queryRoots.length)
					.map((rule) => [
						rule.name,
						queries.nodes[queries.queryRoots[rule.query]].value,
						rule.declarations[0].propertyName
					]),
				[
					['tile', 640, 'width'],
					['tile', 768, 'width'],
					['stage', 640, 'display']
				],
				platform
			)
		} else assert.doesNotMatch(responsive.code, /@media/)
		for (const page of ['pages/index.uvue', 'pages/css/property.uvue']) {
			const file = fixture + page
			const result = await classes.transform(await readFile(file, 'utf8'), file)
			for (const style of result.code.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
				const applied = await apply.transform(
					filterConditions(style[1], createConditionContext(platform), file + '.css'),
					file + '?vue&type=style&index=0&lang.css'
				)
				const parsed = await compiler.parseCss(applied?.code ?? style[1], {
					platform,
					output: 'bin',
					emitDebugJson: true
				})
				assert.deepEqual(
					parsed.messages.map((message) => message.text),
					[],
					`${platform}: ${page}`
				)
				if (page !== 'pages/css/property.uvue') continue
				const nativeRules = new Map(
					parsed.decoded.sections
						.flatMap((section) => section.rules)
						.filter((rule) => rule.kindName === 'StyleRule')
						.map((rule) => [rule.name, rule])
				)
				if (Number.parseFloat(version) >= 5.41) {
					// SDK 可能无警告地丢弃声明，确认示例依赖的原生属性确实进入字节码。
					for (const name of [
						'bg-linear-to-r',
						'via-purple-500',
						'shadow-2xs',
						...(platform === 'app-harmony'
							? []
							: ['shadow-lg/50', 'inset-shadow-sm', 'ring-4', 'inset-ring-2'])
					]) {
						const property =
							name.startsWith('bg-') || name.startsWith('via-')
								? 'background-image'
								: 'box-shadow'
						assert.ok(
							nativeRules
								.get(toSafeClassName(name))
								?.declarations.some((decl) => decl.propertyName === property),
							`${platform}: ${name} 未保留原生 ${property}`
						)
					}
					for (const demo of await readCatalog(platform)) {
						for (const sample of demo.cases) {
							if (
								!sample.grid &&
								!['grid', 'grid-item', 'spacing-gap', 'caret'].includes(demo.kind)
							)
								continue
							const rule = nativeRules.get(toSafeClassName(sample.className))
							const properties =
								demo.property === 'gap'
									? ['row-gap', 'column-gap']
									: [demo.property.replace(/^grid-(row|column)-gap$/, '$1-gap')]
							for (const property of properties)
								assert.ok(
									rule?.declarations.some(
										(decl) => decl.propertyName === property
									),
									`${platform}: ${sample.className} 未保留原生 ${property}`
								)
						}
					}
				}
				// 变量简写即使编译无报错也可能无法播放，必须核对原生长属性的具体值。
				const animation = nativeRules.get(toSafeClassName('animate-(--animate-demo)'))
				assert.ok(animation, platform)
				const animationValues = Object.fromEntries(
					animation.declarations.map((node) => [node.propertyName, node.value])
				)
				for (const [name, value] of Object.entries({
					'animation-name': 'demo-slide',
					'animation-duration': '2s',
					'animation-timing-function': 'ease-in-out',
					'animation-direction': 'alternate',
					'animation-iteration-count': 'infinite',
					'animation-play-state': 'running'
				}))
					assert.equal(animationValues[name], value, `${platform}: ${name}`)
				// 编译成功之外，核对长度、边框默认样式和颜色的原生声明，避免变量或静默丢弃掩盖问题。
				const root = postcss.parse(applied?.code ?? style[1])
				for (const [name, property, value, nativeId] of [
					['h-full', 'height', '100%', 'Height'],
					['text-sm', 'font-size', '14px', 'FontSize'],
					['text-lg', 'font-size', '18px', 'FontSize'],
					['rounded-lg', 'border-radius', '8px', 'BorderTopLeftRadius'],
					['w-3xs', 'width', '160px', 'Width'],
					['w-2xs', 'width', '200px', 'Width'],
					['font-sans', 'font-family', 'sans-serif', 'FontFamily'],
					['shadow-2xs', 'box-shadow', '0 1px var(--tw-shadow-color)', 'BoxShadow'],
					['shadow-2xs', '--tw-shadow-color', 'rgba(0,0,0,0.05)', 'Variable'],
					...[
						['t', 'top', 'Top'],
						['r', 'right', 'Right'],
						['b', 'bottom', 'Bottom'],
						['l', 'left', 'Left']
					].flatMap(([prefix, side, nativeSide]) => [
						[
							`border-${prefix}-4`,
							`border-${side}-width`,
							'4px',
							`Border${nativeSide}Width`
						],
						[
							`border-${prefix}-4`,
							`border-${side}-style`,
							'var(--tw-border-style, solid)',
							`Border${nativeSide}Style`
						],
						[
							`[border-${side}-style:solid]`,
							`border-${side}-style`,
							'solid',
							`Border${nativeSide}Style`
						],
						[
							`border-${prefix}-red-500`,
							`border-${side}-color`,
							'var(--color-red-500)',
							`Border${nativeSide}Color`
						],
						[
							`border-${prefix}-blue-500/50`,
							`border-${side}-color`,
							'rgba(43,127,255,0.5)',
							`Border${nativeSide}Color`
						]
					])
				]) {
					let rule
					root.walkRules('.' + toSafeClassName(name), (node) => {
						rule = node
					})
					assert.ok(rule, `${platform}: ${name}`)
					assert.equal(
						rule.nodes.find((node) => node.type === 'decl' && node.prop === property)
							?.value,
						value
					)
					const native = await compiler.parseCss(rule.toString(), {
						platform,
						output: 'code'
					})
					assert.ok(
						native.code.includes('UniCSSPropertyID::' + nativeId),
						`${platform}: ${name} 未保留原生声明`
					)
				}
			}
		}
	}
})
