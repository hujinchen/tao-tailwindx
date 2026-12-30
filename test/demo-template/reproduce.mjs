// 在示例工程中运行 node reproduce.mjs，或在后面指定 1～8 中的某一项。
import { execFileSync } from 'node:child_process'
import { once, on } from 'node:events'
import { existsSync, readdirSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { uniAppXTailwind } from 'tao-tailwindx'

const selected = process.argv[2]
if (selected && !/^[1-8]$/.test(selected)) throw new Error('用法：node reproduce.mjs [1-8]')

const require = createRequire(import.meta.url)
const pluginCss = require.resolve('tao-tailwindx/tailwind.css').replaceAll('\\', '/')
const pkg = require(join(dirname(pluginCss), 'package.json'))

// 优先使用发布检查指定的 SDK。独立运行时尝试本机的 HBuilder V 扩展。
let vite = process.env.UNIAPPX_TEST_VITE_IMPORT
if (!vite) {
	for (const folder of ['.hbuilderv', '.hbuilderv-alpha']) {
		const extensions = join(homedir(), folder, 'extensions')
		if (!existsSync(extensions)) continue
		const name = readdirSync(extensions)
			.filter((item) => item.startsWith('dcloud.hbuilderx-uniapp-sdk-'))
			.sort()
			.at(-1)
		if (name) {
			vite = join(
				extensions,
				name,
				'plugins/uniapp-cli-vite/node_modules/vite/dist/node/index.js'
			)
			break
		}
	}
}
const sdk = vite && createRequire(vite)
const dom = '@dcloudio/uni-cli-shared/lib/dom2/app'
if (sdk) {
	const modules = resolve(vite, '../../../..')
	const paths = [modules, join(modules, dom)].join(delimiter)
	// Node 启动时读取 NODE_PATH。只给当前复现进程配置配套编译器。
	if (process.env.NODE_PATH !== paths) {
		execFileSync(process.execPath, process.argv.slice(1), {
			env: { ...process.env, NODE_PATH: paths },
			stdio: 'inherit'
		})
		process.exit(0)
	}
}
const version = sdk
	? sdk('@dcloudio/vite-plugin-uni/package.json')['uni-app'].compilerVersion
	: '5.41'
console.log(
	'Tao Tailwind X',
	pkg.version,
	'·',
	sdk ? 'SDK ' + version : '模拟 5.41，跳过原生编译和第 5 项'
)
Object.assign(process.env, {
	UNI_APP_X: 'true',
	UNI_APP_X_DOM2: 'true',
	UNI_COMPILER_VERSION: version,
	UNI_PLATFORM: 'app-android'
})

function show(number, title, expected) {
	if (selected && selected !== String(number)) return false
	console.log('\n' + number + '. ' + title + '\n   预期 ' + expected)
	return true
}

const root = await mkdtemp(join(tmpdir(), 'tao-tailwindx-repro-'))
const entry = join(root, 'tailwind.css')
const page = join(root, 'Page.uvue')
const query = '?vue&type=style&index=0&lang.css'
const base = '@import ' + JSON.stringify(pluginCss) + ' source(none);\n@source "./*.uvue";\n'
function rule(css, name) {
	const selector = new RegExp('\\.' + name + '(?:\\[data-v-[\\w-]+\\])?\\s*\\{[^}]+\\}')
	return css.match(selector)?.[0].replace(/\s+/g, ' ') ?? '无此规则'
}

// 每次用新插件实例读取最小页面，分别取 App 样式、模板局部样式和 @apply 的实际产物。
async function compile(template, theme = '', options = {}, apply = '') {
	const source =
		'<template>' + template + '</template>' + (apply ? '<style>' + apply + '</style>' : '')
	await writeFile(page, source)
	await writeFile(entry, base + theme)
	const plugins = uniAppXTailwind({ entry, ...options })
	const plugin = (name) => plugins.find((item) => item.name === 'uniappx-tailwind-' + name)
	const app = join(root, 'App.uvue') + query
	const global = await plugin('app-style').transform("@import './tailwind.css';", app)
	const result = await plugin('important-class').transform(source, page)
	const transformed = result?.code ?? source
	const id = page + query
	let css = transformed.match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
	if (apply) {
		const ref = plugin('reference').transform(css, id)
		css = (await plugin('apply-fallback').transform(ref?.code ?? css, id)).code
	}
	const post = plugin('vapor-compat')
	return {
		app: post.transform(global.code, app).code,
		local: post.transform(css, id).code
	}
}

async function android(css, componentType = 'page') {
	if (!sdk) return
	const compiler = sdk(dom + '/@vue/compiler-vapor-dom2')
	const result = await compiler.parseCss(css, {
		platform: 'app-android',
		componentType,
		output: 'bin'
	})
	if (!result.messages.length) console.log('   Android 编译无警告或错误')
	for (const msg of result.messages)
		console.log('   ' + (msg.text ?? msg.message ?? msg.reason).split('详见')[0])
}

try {
	if (
		show(1, '全局模式与 Web 条件编译', 'Android 只保留 grid，不应出现 inline-grid 和 subgrid。')
	) {
		const source = [
			'<view class="grid grid-cols-2" />',
			'<!-- #ifdef WEB -->',
			'<view class="inline-grid grid-cols-subgrid" />',
			'<!-- #endif -->'
		].join('\n')
		console.log('   模板', source.replaceAll('\n', ' '))
		for (const componentLocalStyles of [true, false]) {
			const { app, local } = await compile(source, '', { componentLocalStyles })
			console.log('   componentLocalStyles =', componentLocalStyles)
			console.log('   页面', rule(local, 'grid'), '  App', rule(app, 'grid'))
			console.log(
				'   App 的 Web 专用规则',
				rule(app, 'inline-grid'),
				rule(app, 'grid-cols-subgrid')
			)
			await android(app, 'app')
		}
	}
	if (
		show(
			2,
			'同一个 p-8，模板与 @apply',
			'App 间距基数 2px，Web 为 3px，Android 两处都应为 16px。'
		)
	) {
		const theme = [
			'/* #ifdef APP */',
			'@theme inline { --spacing: 2px; }',
			'/* #endif */',
			'/* #ifdef WEB */',
			'@theme inline { --spacing: 3px; }',
			'/* #endif */'
		].join('\n')
		console.log('   主题', theme.replaceAll('\n', ' '))
		const { local } = await compile(
			'<view class="p-8" /><view class="box" />',
			theme,
			{},
			'.box { @apply p-8; }'
		)
		console.log('   模板', rule(local, 'p-8'), '  @apply', rule(local, 'box'))
	}
	if (
		show(
			3,
			'不同组件中的 w-[50%] 和 w-50-percent',
			'应报告重名，或避免把 Card 的宽度加给 Page。'
		)
	) {
		const card = join(root, 'Card.uvue')
		const source = '<view class="w-50-percent" />'
		console.log('   仅 Page', source, rule((await compile(source)).local, 'w-50-percent'))
		await writeFile(card, '<template><view class="w-[50%]" /></template>')
		try {
			console.log(
				'   新增 Card 后，Page 样式',
				rule((await compile(source)).local, 'w-50-percent')
			)
		} catch (error) {
			if (!error.message.includes('类名碰撞')) throw error
			console.log('   已阻止重名', error.message)
		}
		await rm(card)
	}
	if (show(4, '主题导出路径大小写', '同一文件应拒绝写入。只使用新建的临时 Probe.css。')) {
		const input = join(root, 'Probe.css')
		const output = join(root, 'probe.css')
		await writeFile(input, ':root { --brand: #2468ac; }')
		if (!existsSync(output)) console.log('   跳过，当前目录区分大小写。')
		else {
			console.log('   Probe.css → probe.css，导出前', await readFile(input, 'utf8'))
			try {
				const plugins = uniAppXTailwind({ themeValues: { input, output } })
				plugins.find((p) => p.name === 'uniappx-tailwind-theme-values').configResolved()
			} catch (error) {
				if (!error.message.includes('不能覆盖')) throw error
				console.log('   已阻止覆盖', error.message)
			}
			console.log('   导出后原 CSS 第一行', (await readFile(input, 'utf8')).split('\n')[0])
		}
	}
	if (
		show(
			5,
			'无 style 页首次获得 bg-brand',
			'Web 热更新和重新启动都应有相同的 [data-v-…] 作用域。'
		)
	) {
		if (sdk) await hotUpdate()
		else console.log('   跳过，未找到 SDK 的 Vite。')
	}
	if (
		show(
			6,
			'颜色别名与 @apply bg-brand/50',
			'模板和 @apply 都保留 50% 透明度。对照组为 @theme inline。'
		)
	) {
		for (const directive of ['@theme', '@theme inline']) {
			const theme =
				':root { --brand: #112233; }\n' + directive + ' { --color-brand: var(--brand); }'
			const { local } = await compile(
				'<view class="bg-brand/50" /><view class="box" />',
				theme,
				{ colorVariables: ['--brand'] },
				'.box { @apply bg-brand/50; }'
			)
			console.log('   ' + directive, rule(local, 'bg-brand-50'), rule(local, 'box'))
			await android(local)
		}
	}
	if (
		show(7, '半透明颜色再加 /50', '不透明红色约 50%，半透明红色约 25%，两条规则都能原生编译。')
	) {
		const source = '<view class="bg-[#ff0000]/50" /><view class="bg-[#ff000080]/50" />'
		console.log('   模板', source)
		const { local } = await compile(source)
		console.log('   ', rule(local, 'bg-ff0000-50'), rule(local, 'bg-ff000080-50'))
		await android(local)
	}
	if (show(8, '模板 v-if="!filter"', '逻辑取反不应产生 .-filter 工具类。')) {
		const { local } = await compile('<view v-if="!filter" />')
		console.log('   ', rule(local, '-filter'))
		await android(local)
	}
} finally {
	await rm(root, { recursive: true, force: true })
}

// 和 test/dependencies.test.mjs 一样使用 SDK 的 Vue 插件、空样式块与作用域处理。
async function hotUpdate() {
	process.env.UNI_PLATFORM = 'web'
	process.env.UNI_APP_STYLE_ISOLATION_VERSION = '2'
	const { createServer } = await import(pathToFileURL(vite))
	const vue = sdk('@vitejs/plugin-vue')
	const compiler = sdk('vue/compiler-sfc')
	const { uniCssScopedPlugin, createDefaultSFCStyleBlock } = sdk('@dcloudio/uni-cli-shared')
	await writeFile(page, '<template><view class="bg-brand" /></template>')
	await writeFile(entry, base)
	for (const hot of [true, false]) {
		const server = await createServer({
			configFile: false,
			root,
			logLevel: 'silent',
			resolve: { alias: { vue: sdk.resolve('vue') } },
			server: { host: '127.0.0.1', port: 0 },
			optimizeDeps: { noDiscovery: true, include: [] },
			plugins: [
				...uniAppXTailwind({ entry }),
				uniCssScopedPlugin({ filter: (id) => id.endsWith('.uvue') }),
				vue({
					include: /\.uvue$/,
					compiler: {
						...compiler,
						parse(source, options) {
							const result = compiler.parse(source, options)
							if (!result.descriptor.styles.length)
								result.descriptor.styles.push(createDefaultSFCStyleBlock(source))
							return result
						}
					}
				})
			]
		})
		let socket
		try {
			await server.listen()
			const readStyleUrl = async () => {
				const main = await server.transformRequest('/Page.uvue')
				return main.code.match(/import\s+["']([^"']+type=style[^"']+)["']/)[1]
			}
			let url = await readStyleUrl()
			const readCss = async () =>
				JSON.parse(
					(await server.transformRequest(url)).code.match(
						/const __vite__css = ("(?:\\.|[^"\\])*")/
					)[1]
				)
			if (hot) {
				console.log('   新增主题色前', rule(await readCss(), 'bg-brand'))
				socket = new WebSocket(
					'ws://127.0.0.1:' + server.httpServer.address().port,
					'vite-hmr'
				)
				await once(socket, 'open')
				const messages = on(socket, 'message', { signal: AbortSignal.timeout(10000) })
				await writeFile(entry, base + '@theme inline { --color-brand: #aabbcc; }')
				for await (const [event] of messages) {
					const message = JSON.parse(event.data)
					if (message.type === 'error') throw new Error(message.err.message)
					if (
						message.type === 'full-reload' ||
						message.updates?.some((item) => item.path === '/Page.uvue')
					) {
						url = await readStyleUrl()
						break
					}
					if (message.updates?.some((item) => item.path === url)) break
				}
			}
			console.log(hot ? '   热更新后' : '   重新启动', rule(await readCss(), 'bg-brand'))
		} finally {
			socket?.close()
			await server.close()
		}
	}
	process.env.UNI_PLATFORM = 'app-android'
}
