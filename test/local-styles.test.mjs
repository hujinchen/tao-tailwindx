import assert from 'node:assert/strict'
import fsPromises from 'node:fs/promises'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import postcss from 'postcss'
import { uniAppXTailwind } from '../src/index.mjs'
import { tokenizeScript } from '../src/class-values.mjs'
import { collectScriptImports } from '../src/script-imports.mjs'
import { createConditionContext, filterConditions } from '../src/conditions.mjs'
import {
	collectLocalStyles,
	collectSourceCache,
	getLocalStyleTargetIndex
} from '../src/local-styles.mjs'

const require = createRequire(import.meta.url)

/** 只计入带入口版本标记的 Tailwind 调用，记录补编译显式追加的候选。 */
function trackEntryCompilations(t, entry) {
	const inputs = []
	const processCss = postcss.Processor.prototype.process
	t.mock.method(postcss.Processor.prototype, 'process', function (...args) {
		const [source, options] = args
		if (
			options?.from === entry &&
			source.first?.type === 'comment' &&
			source.first.text.startsWith('uniappx-tailwind scan revision ')
		)
			inputs.push(
				source.nodes
					.filter(
						(node) =>
							node.type === 'atrule' &&
							node.name === 'source' &&
							node.params.startsWith('inline(')
					)
					.map((node) => node.params)
			)
		return processCss.apply(this, args)
	})
	return inputs
}

test('条件编译使用自定义宏和版本，跳过字符串伪指令并检查配对', (t) => {
	const names = [
		'UNI_CUSTOM_CONTEXT',
		'UNI_COMPILER_VERSION',
		'UNI_UTS_PLATFORM',
		'UNI_APP_X_DOM2'
	]
	const previous = names.map((name) => process.env[name])
	t.after(() =>
		names.forEach((name, index) => {
			if (previous[index] == null) delete process.env[name]
			else process.env[name] = previous[index]
		})
	)
	process.env.UNI_CUSTOM_CONTEXT = '{"FEATURE-A":true,"DISABLED":false}'
	process.env.UNI_COMPILER_VERSION = '5.33'
	process.env.UNI_UTS_PLATFORM = 'app-ios'
	process.env.UNI_APP_X_DOM2 = 'true'
	const context = createConditionContext('web')
	const source = `const example = \`// #ifdef APP\nimport './example'\n// #endif\`
// #ifdef FEATURE-A
// #if (uniVersion >= 5.31 && VUE3) || DISABLED
import './enabled'
// #endif
// #ifndef WEB
import './disabled'
// #endif
// #endif
<!-- #ifdef APP -->
<script src="./native.ts"></script>
<!-- #endif -->`
	const filtered = filterConditions(source, context)
	assert.deepEqual([...collectScriptImports(tokenizeScript(filtered))], ['./enabled'])
	assert.ok(filtered.includes('const example = `// #ifdef APP'))
	assert.ok(!filtered.includes('native.ts'))
	assert.equal('APP_IOS' in createConditionContext('app-android'), false)
	assert.equal(createConditionContext('app').APP_IOS, true)
	assert.throws(() => filterConditions('// #ifdef WEB', context), /未闭合/)
	assert.throws(() => filterConditions('// #endif', context), /多余/)
	assert.throws(() => filterConditions('// #if WEB()\n// #endif', context), /无效/)
})

test('实体分隔的 class 同时生成局部 CSS，扫描排除和 HMR 继续生效', async (t) => {
	const source = '<template><view class="p-4!&#32;text-xl!" /></template>'
	const fixture = await createFixture(t, { page: source })
	const compilations = trackEntryCompilations(t, fixture.entry)
	const plugins = getPlugins(fixture.entry)
	let result = await plugins.classes.transform(source, fixture.page)
	assert.equal(compilations.length, 2)
	assert.match(result.code, /class="p-4-important text-xl-important"/)
	assert.match(result.code, /\.p-4-important\s*\{/)
	assert.match(result.code, /\.text-xl-important\s*\{/)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(app.css, /\.p-4-important\s*\{/)
	const changed = source.replace('p-4!', 'p-8!')
	await writeFile(fixture.page, changed)
	plugins.app.watchChange(fixture.page)
	result = await plugins.classes.transform(changed, fixture.page)
	assert.match(result.code, /\.p-8-important\s*\{/)
	assert.doesNotMatch(result.code, /\.p-4-important\s*\{/)
	await writeFile(
		fixture.entry,
		(await readFile(fixture.entry, 'utf8')) + '\n@source not inline("p-8!");'
	)
	plugins.app.watchChange(fixture.entry)
	result = await plugins.classes.transform(changed, fixture.page)
	assert.doesNotMatch(result.code, /\.p-8-important\s*\{/)
	await writeFile(
		fixture.entry,
		(await readFile(fixture.entry, 'utf8')) + '\n@source not "./page.uvue";'
	)
	plugins.app.watchChange(fixture.entry)
	result = await plugins.classes.transform(changed, fixture.page)
	assert.doesNotMatch(result.code, /Tailwind 局部工具类/)
})

test('普通来源已生成全部实体候选时仅编译一次，删除来源后 HMR 仍补齐 CSS', async (t) => {
	const source = '<template><view class="p-4!&#32;text-xl!" /></template>'
	const fixture = await createFixture(t, { page: source })
	const ordinary = join(fixture.directory, 'ordinary.uvue')
	await writeFile(ordinary, '<template><view class="p-4! text-xl!" /></template>')
	const compilations = trackEntryCompilations(t, fixture.entry)
	const plugins = getPlugins(fixture.entry)
	let result = await plugins.classes.transform(source, fixture.page)
	assert.deepEqual(compilations, [[]])
	assert.match(result.code, /\.p-4-important\s*\{[^}]*padding:/)
	assert.match(result.code, /\.text-xl-important\s*\{[^}]*font-size:/)
	await rm(ordinary)
	plugins.app.watchChange(ordinary)
	compilations.length = 0
	result = await plugins.classes.transform(source, fixture.page)
	assert.equal(compilations.length, 2)
	assert.deepEqual(compilations[0], [])
	assert.match(result.code, /\.p-4-important\s*\{[^}]*padding:/)
	assert.match(result.code, /\.text-xl-important\s*\{[^}]*font-size:/)
})

test('实体候选只补首次缺失项，候选排除和来源排除继续生效', async (t) => {
	const source = '<template><view class="p-4!&#32;text-xl!" /></template>'
	const fixture = await createFixture(t, { page: source })
	await writeFile(
		join(fixture.directory, 'ordinary.uvue'),
		'<template><view class="p-4!" /></template>'
	)
	const compilations = trackEntryCompilations(t, fixture.entry)
	const plugins = getPlugins(fixture.entry)
	let result = await plugins.classes.transform(source, fixture.page)
	assert.deepEqual(compilations, [[], ['inline("text-xl!")']])
	assert.match(result.code, /\.p-4-important\s*\{[^}]*padding:/)
	assert.match(result.code, /\.text-xl-important\s*\{[^}]*font-size:/)
	await writeFile(
		fixture.entry,
		(await readFile(fixture.entry, 'utf8')) + '\n@source not inline("text-xl!");'
	)
	plugins.app.watchChange(fixture.entry)
	compilations.length = 0
	result = await plugins.classes.transform(source, fixture.page)
	assert.deepEqual(compilations, [[], ['inline("text-xl!")']])
	assert.match(result.code, /\.p-4-important\s*\{[^}]*padding:/)
	assert.doesNotMatch(result.code, /\.text-xl-important\s*\{/)
	await writeFile(
		fixture.entry,
		(await readFile(fixture.entry, 'utf8')) + '\n@source not "./page.uvue";'
	)
	plugins.app.watchChange(fixture.entry)
	compilations.length = 0
	result = await plugins.classes.transform(source, fixture.page)
	assert.deepEqual(compilations, [[]])
	assert.doesNotMatch(result.code, /Tailwind 局部工具类/)
})

test('手写同名 CSS 和 utility 关系选择器不能充当已生成候选的证据', async (t) => {
	const source = '<template><view class="p-4!&#32;text-xl!" /></template>'
	const fixture = await createFixture(t, {
		page: source,
		theme: `.p-4\\! { color: red; } .text-xl\\! { color: blue; }
@utility reverse { .p-4\\! & { color: green; } }
@source inline("reverse");`
	})
	const compilations = trackEntryCompilations(t, fixture.entry)
	const plugins = getPlugins(fixture.entry)
	const result = await plugins.classes.transform(source, fixture.page)
	assert.equal(compilations.length, 2)
	assert.match(result.code, /\.p-4-important\s*\{[^}]*padding:/)
	assert.match(result.code, /\.text-xl-important\s*\{[^}]*font-size:/)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(app.css, /\.p-4-important\s*\{\s*color: red;/)
	assert.match(app.css, /\.text-xl-important\s*\{\s*color: blue;/)
})

test('依赖收集遵守脚本条件编译，失效分支不解析，真实缺失仍报错', async (t) => {
	const source = `<template><view class="p-4"><text>Don't stop</text></view></template>
<script setup>
// #ifdef APP
import './native-only.ts'
// #endif
// #ifdef WEB || MP
import './shared.ts'
// #endif
</script>`
	const fixture = await createFixture(t, { page: source })
	await writeFile(
		join(fixture.directory, 'shared.ts'),
		`// #ifndef WEB || MP\nimport './native-only.ts'\n// #endif\nexport const value = 'p-71'`
	)
	for (const platform of [
		'web',
		'mp-weixin',
		'mp-alipay',
		'app-android',
		'app-ios',
		'app-harmony'
	]) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const imports = []
		plugins.app.buildStart.call({
			resolve(specifier) {
				imports.push(specifier)
				return specifier === './shared.ts'
					? { id: join(fixture.directory, 'shared.ts') }
					: null
			}
		})
		if (platform.startsWith('app-')) {
			await assert.rejects(
				plugins.classes.transform(source, fixture.page),
				/无法解析脚本依赖/
			)
		} else {
			const result = await plugins.classes.transform(source, fixture.page)
			assert.match(result.code, /\.p-71\s*\{/)
			assert.deepEqual(imports, ['./shared.ts'])
		}
	}
})

test('SFC 条件编译区分模板文案、HTML 注释和脚本字符串并保留源码偏移', () => {
	const source = `<template>
<text>Don't stop; "quoted" and \`template\` text</text>
<text>{{ '<style>' }}</text>
<textarea><style></textarea>
<!-- #ifdef APP -->
<view>native only</view>
<!-- #endif -->
</template>
<!-- #ifdef APP -->
<script src="./native.ts" />
<!-- #endif -->
<script setup>
const sample = '// #ifdef APP'
// #ifdef APP
import './native.ts'
// #endif
// #ifdef WEB
import './web.ts'
// #endif
</script>`
	const filtered = filterConditions(source, createConditionContext('web'), 'page.uvue')
	assert.equal(filtered.length, source.length)
	assert.ok(filtered.includes(`Don't stop; "quoted" and \`template\` text`))
	assert.ok(filtered.includes("const sample = '// #ifdef APP'"))
	assert.doesNotMatch(filtered, /native only|\.\/native\.ts/)
	assert.match(filtered, /import '\.\/web\.ts'/)
	assert.equal(filtered.indexOf('<script setup>'), source.indexOf('<script setup>'))
	assert.throws(
		() => filterConditions('<template><!-- #endif --></template>', {}, 'page.uvue'),
		/多余/
	)
	assert.throws(
		() => filterConditions('<script>// #ifdef WEB\n</script>', {}, 'page.uvue'),
		/未闭合/
	)
})

test('局部 CSS 跳过注释、脚本字符串、模板文本和失效分支中的 style', async (t) => {
	const examples = [
		'<!-- <style>.fake { color: red; }</style> -->',
		'<script setup>const example = "<style>.fake { color: red; }</style>"</script>',
		'<!-- #ifdef APP -->\n<style>.fake { color: red; }</style>\n<!-- #endif -->'
	]
	for (const example of examples) {
		const source = `<template><view class="p-4"><text>{{ '<style>' }}</text><textarea><style></textarea></view></template>\n${example}`
		const fixture = await createFixture(t, { page: source })
		const plugins = getPlugins(fixture.entry)
		const result = await plugins.classes.transform(source, fixture.page)
		assert.ok(result.code.startsWith(source))
		assert.match(
			result.code.slice(source.length),
			/^\n<style scoped>\n\/\* Tailwind 局部工具类 \*\//
		)
		assert.match(result.code.slice(source.length), /\.p-4\s*\{/)
		assert.equal(getLocalStyleTargetIndex(source, true, createConditionContext('web')), 0)
		const refreshed = await plugins.classes.transform(
			'',
			`${fixture.page}?vue&type=style&index=0&lang.css`
		)
		assert.match(refreshed.code, /\.p-4\s*\{/)
	}
})

test('当前平台有效的顶层 style 统一决定 apply 收集、完整注入与 HMR 索引', async (t) => {
	for (const platform of ['web', 'app-android', 'mp-weixin', 'mp-alipay']) {
		const inactive = platform === 'web' ? 'APP' : 'WEB'
		const source = `<template><view class="p-4" /></template>
<!-- <style>.comment { @apply p-8; }</style> -->
<script setup>const sample = '<style>.example { @apply p-8; }</style>'</script>
<!-- #ifdef ${inactive} -->
<style>.disabled { @apply p-12; }</style>
<!-- #endif -->
<style module>.module { color: red; }</style>
<style>.active { @apply p-16; }</style>`
		const fixture = await createFixture(t, { page: source })
		const context = createConditionContext(platform)
		const local = await collectLocalStyles(
			[fixture.page],
			new Set(['p-4', 'p-8', 'p-12', 'p-16']),
			postcss.root(),
			{ appFile: fixture.app, conditionContext: context }
		)
		assert.deepEqual([...local.unusedCandidates], ['p-16'])
		assert.equal(getLocalStyleTargetIndex(source, platform === 'web', context), 1)
		const plugins = getPlugins(fixture.entry, {}, platform)
		const result = await plugins.classes.transform(source, fixture.page)
		const prefix = source.slice(0, source.lastIndexOf('</style>'))
		assert.ok(result.code.startsWith(prefix))
		assert.match(result.code.slice(prefix.length), /Tailwind 局部工具类[\s\S]*\.p-4\s*\{/)
		assert.equal(
			await plugins.classes.transform(
				'.module { color: red; }',
				`${fixture.page}?vue&type=style&index=0&lang.css`
			),
			null
		)
		const refreshed = await plugins.classes.transform(
			'.active { @apply p-16; }',
			`${fixture.page}?vue&type=style&index=1&lang.css`
		)
		assert.match(refreshed.code, /\.p-4\s*\{/)
	}
})

test('自闭合及空 style 的完整转换与 HMR 索引保持一致', async (t) => {
	for (const styles of [
		'<style />',
		'<style scoped/>',
		'<style></style><style scoped />',
		'<style module />'
	]) {
		const source = `<template><view class="p-4" /></template>${styles}`
		const fixture = await createFixture(t, { page: source })
		for (const platform of ['web', 'app-android']) {
			const plugins = getPlugins(fixture.entry, {}, platform)
			const result = await plugins.classes.transform(source, fixture.page)
			assert.ok(result.code.startsWith('<template><view class="p-4" /></template>'))
			const generated = [
				...result.code.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)
			].filter((match) => match[1].includes('Tailwind 局部工具类'))
			assert.equal(generated.length, 1)
			assert.match(generated[0][1], /\.p-4\s*\{/)
			assert.equal(getLocalStyleTargetIndex(source, platform === 'web'), 0)
			const refreshed = await plugins.classes.transform(
				'',
				`${fixture.page}?vue&type=style&index=0&lang.css`
			)
			assert.match(refreshed.code, /\.p-4\s*\{/)
		}
	}
})

test('全局模式排除未启用的模板和脚本，保留其他来源实际使用的同名类', async (t) => {
	const page = `<template>
<!-- #ifdef WEB -->
<view class="inline-grid grid-cols-subgrid p-4" />
<!-- #endif -->
<view class="p-4" />
</template>
<script setup lang="ts">
// #ifdef WEB
const styles = 'gap-24 p-12'
// #endif
</script>`
	const fixture = await createFixture(t, { page, inline: '@source inline("p-12");' })
	const plugins = getPlugins(fixture.entry, { componentLocalStyles: false }, 'app-android')
	const compile = async () => (await compileApp(plugins.app, fixture.app, fixture.directory)).css
	const css = await compile()
	assert.doesNotMatch(css, /\.(?:inline-grid|grid-cols-subgrid|gap-24)\s*\{/)
	assert.match(css, /\.p-4\s*\{/)
	assert.match(css, /\.p-12\s*\{/)
	await writeFile(join(fixture.directory, 'shared.ts'), "export const classes = 'gap-24'")
	assert.match(await compile(), /\.gap-24\s*\{/)
})

test('未启用分支的工具类不与当前类名碰撞', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><!-- #ifdef WEB --><view class="bg-[url(a/b.png)]" /><!-- #endif --><view class="bg-[url(a-b.png)]" /></template>'
	})
	const plugins = getPlugins(fixture.entry, {}, 'app-android')
	const result = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)
	assert.match(result.code, /background-image:\s*url\(a-b.png\)/)
	assert.doesNotMatch(result.code, /background-image:\s*url\(a\/b.png\)/)
})

test('仅未启用分支引用的动画不生成关键帧，共用、显式和手写动画仍保留', async (t) => {
	const page = `<template>
		<!-- #ifdef WEB -->
		<view class="animate-lab animate-spin animate-pulse animate-ping inline-grid" />
		<!-- #endif -->
		<view class="animate-shared" />
	</template>`
	const fixture = await createFixture(t, {
		page,
		theme: `@theme {
			--animate-lab: lab 1s infinite;
			--animate-shared: pulse 3s infinite;
			@keyframes lab { to { width: 1rem; } }
		}
		@keyframes manual { to { opacity: 0.5; } }`,
		inline: '@source inline("animate-ping");'
	})
	for (const componentLocalStyles of [true, false]) {
		const plugins = getPlugins(fixture.entry, { componentLocalStyles }, 'app-android')
		const compile = async () =>
			(await compileApp(plugins.app, fixture.app, fixture.directory)).css
		const before = await compile()
		assert.doesNotMatch(before, /@keyframes (?:lab|spin)\b|--animate-lab|inline-grid/)
		for (const name of ['pulse', 'ping', 'manual'])
			assert.ok(before.includes('@keyframes ' + name))
		await writeFile(fixture.page, page.replace('animate-shared', 'animate-lab'))
		plugins.app.watchChange(fixture.page)
		assert.match(await compile(), /@keyframes lab\b/)
		await writeFile(fixture.page, page)
		plugins.app.watchChange(fixture.page)
		assert.doesNotMatch(await compile(), /@keyframes lab\b/)
	}
	const web = getPlugins(fixture.entry)
	assert.match(
		(await compileApp(web.app, fixture.app, fixture.directory)).css,
		/@keyframes lab\b/
	)
})

test('全局模式排除未启用分支的 dark 变体，保留生效变体和手写样式', async (t) => {
	const fixture = await createFixture(t, {
		theme: '@custom-variant dark (&:where(.dark, .dark *)); .inline-grid { color: red; }',
		page: '<template><!-- #ifdef APP --><view class="dark:p-8 inline-grid" /><!-- #endif --><view class="dark:p-4" /></template>'
	})
	const plugins = getPlugins(fixture.entry, { componentLocalStyles: false }, 'web')
	const { css } = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(css, /\.dark-p-8|display:\s*inline-grid/)
	assert.match(css, /\.dark-p-4:where\(/)
	assert.match(css, /\.inline-grid\s*\{\s*color:\s*red/)
})

test('模板逻辑取反不生成工具类或触发重名，指令字符串和静态 class 仍可显式使用 !', async (t) => {
	const page = `<template>
	<view v-if="!filter" :class="!hidden ? '!relative' : 'p-4!'" class="!flex -filter">{{ !absolute }}</view>
	<view v-show="!relative" @click="enabled = !sticky" />
</template>`
	const fixture = await createFixture(t, { page })
	for (const componentLocalStyles of [true, false]) {
		const plugins = getPlugins(fixture.entry, { componentLocalStyles }, 'app-android')
		const { css } = await compileApp(plugins.app, fixture.app, fixture.directory)
		const output = componentLocalStyles
			? (await plugins.classes.transform(page, fixture.page)).code
			: css
		assert.doesNotMatch(output, /\.(?:-filter|-hidden|-absolute|-sticky)\s*\{/)
		for (const name of ['-relative', '-flex', 'p-4-important'])
			assert.ok(output.includes('.' + name + ' {'), name)
	}
})

test('脚本逻辑取反不生成工具类，局部和全局模式均保留真实类名', async (t) => {
	const page = `<template><view class="p-4 !flex" /></template>
<script setup lang="ts">
import './shared'
const cached = action != 'reset' && !filter && !formatter
const visible = !flex && !relative
const classes = '!relative'
</script>`
	const fixture = await createFixture(t, { page, inline: '@source inline("!absolute");' })
	await writeFile(
		join(fixture.directory, 'shared.ts'),
		'export const active = !hidden && !absolute'
	)
	for (const platform of ['web', 'app-android', 'mp-weixin']) {
		for (const componentLocalStyles of [true, false]) {
			const plugins = getPlugins(fixture.entry, { componentLocalStyles }, platform)
			const { css } = await compileApp(plugins.app, fixture.app, fixture.directory)
			const output = await plugins.classes.transform(page, fixture.page)
			const styles = componentLocalStyles ? output.code : css
			assert.doesNotMatch(css + output.code, /\.-(?:filter|hidden)\s*\{/)
			assert.match(styles, /\.-flex\s*\{/)
			assert.match(styles, /\.-relative\s*\{/)
			assert.match(css, /\.-absolute\s*\{/)
			if (componentLocalStyles) assert.doesNotMatch(output.code, /\.-absolute\s*\{/)
		}
	}
})

test('脚本取反与真实 filter 类共存时保留滤镜声明，显式排除仅作用于对应类', async (t) => {
	const page = `<template><view class="filter !filter filter! filter-none filter-[blur(3px)] blur-sm" /></template>
<script setup lang="ts">const disabled = !filter</script>`
	for (const inline of ['', '@source not inline("filter");']) {
		const fixture = await createFixture(t, { page, inline })
		for (const platform of ['web', 'app-android', 'mp-weixin']) {
			const plugins = getPlugins(fixture.entry, {}, platform)
			const output = await plugins.classes.transform(page, fixture.page)
			const css = output.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1]
			const filters = new Map()
			postcss.parse(css).walkDecls('filter', (decl) => {
				filters.set(decl.parent.selector, decl)
			})
			assert.equal(filters.has('.filter'), !inline)
			assert.ok(filters.get('.-filter').important)
			assert.ok(filters.get('.filter-important').important)
			assert.equal(filters.get('.filter-none').value, 'none')
			assert.equal(filters.get('.filter-blur-3px').value, 'blur(3px)')
			assert.match(filters.get('.blur-sm').value, /var\(--tw-blur/)
		}
	}
})

test('仅真实 @apply 参与独占候选裁剪，支持无末尾分号', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view /></template>
<style>/* @apply p-4; */ .note { --example: '@apply m-2;'; } .box { @apply p-8 }</style>`
	})
	const result = await collectLocalStyles(
		[fixture.page],
		new Set(['p-4', 'm-2', 'p-8']),
		postcss.root(),
		{ appFile: fixture.app, componentLocalStyles: false }
	)
	assert.deepEqual([...result.unusedCandidates], ['p-8'])
})

test('源码记录缓存命中时复用结果，签名变化后更新候选', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="p-4" /></template>'
	})
	const signatures = new Map([[fixture.page, 'first']])
	const initial = await collectSourceCache([fixture.page], { signatures })
	// 复用首次扫描返回的规范化键，避免 Windows 路径分隔符和大小写影响缓存断言。
	const [recordKey] = initial.records.keys()
	const cached = await collectSourceCache([fixture.page], {
		sourceCache: initial,
		signatures
	})
	assert.equal(cached.stylesChanged, false)
	assert.equal(cached.records.get(recordKey), initial.records.get(recordKey))
	assert.equal(cached.records.get(recordKey).candidates.has('p-4'), true)

	await writeFile(fixture.page, '<template><view class="p-8" /></template>')
	signatures.set(fixture.page, 'second')
	const changed = await collectSourceCache([fixture.page], {
		sourceCache: cached,
		signatures
	})
	assert.equal(changed.stylesChanged, true)
	assert.notEqual(changed.records.get(recordKey), cached.records.get(recordKey))
	assert.equal(changed.records.get(recordKey).candidates.has('p-8'), true)
	assert.equal(changed.records.get(recordKey).candidates.has('p-4'), false)
})

test('脚本依赖识别运行时 import/re-export，跳过类型、注释、字符串和正则', () => {
	const imports = collectScriptImports(
		tokenizeScript(`
		import type { A } from './types-a'
		import { type B, type C } from './types-b'
		export type { D } from './types-c'
		export { type E } from './types-d'
		import { type F, value } from './mixed'
		import defaultValue, { type G } from './default'
		export * from './barrel'
		import './side-effect'
		const load = () => import('./lazy')
		const text = "import './fake'"
		const pattern = /import('ghost')/
		// import './comment'
	`)
	)
	assert.deepEqual([...imports], ['./mixed', './default', './barrel', './side-effect', './lazy'])
})

test('热更新只重读变化文件，复用未变 import 并读取共享脚本的最新候选', async (t) => {
	const source =
		'<template><view :class="value" /></template><script setup>import { value } from "./shared.ts"</script>'
	const fixture = await createFixture(t, { page: source })
	const second = join(fixture.directory, 'second.uvue')
	const shared = join(fixture.directory, 'shared.ts')
	const alternative = join(fixture.directory, 'alternative.ts')
	await writeFile(second, source)
	await writeFile(shared, 'export const value = "p-71"')
	await writeFile(alternative, 'export const value = "p-73"')
	const plugins = getPlugins(fixture.entry)
	const resolutions = []
	plugins.app.buildStart.call({
		resolve(specifier, importer) {
			resolutions.push(importer)
			return { id: join(fixture.directory, specifier) }
		}
	})
	await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.equal(resolutions.length, 2)
	resolutions.length = 0
	const reads = []
	const read = fsPromises.readFile
	const spy = t.mock.method(fsPromises, 'readFile', async (file, ...args) => {
		if ([fixture.page, second, shared, alternative].includes(file)) reads.push(file)
		return read(file, ...args)
	})
	syncBuiltinESMExports()
	try {
		await writeFile(shared, 'export const value = "p-72"')
		plugins.app.watchChange(shared)
		for (const file of [fixture.page, second]) {
			const output = await plugins.classes.transform(source, file)
			assert.match(output.code, /\.p-72\s*\{[^}]*padding:/)
			assert.doesNotMatch(output.code, /\.p-71\s*\{/)
			await plugins.classes.transform('', `${file}?vue&type=style&index=0&lang.css`)
		}
		assert.deepEqual(reads, [shared], '包括 style-only 转换在内，不重读未变 SFC')
		assert.deepEqual(resolutions, [], '共享脚本内容变化不重解析消费者的 import')
		reads.length = 0
		const changed = source.replace('./shared.ts', './alternative.ts')
		await writeFile(fixture.page, changed)
		// 没有 watcher 通知也要通过签名发现 import 变化。
		await compileApp(plugins.app, fixture.app, fixture.directory)
		assert.match((await plugins.classes.transform(changed, fixture.page)).code, /\.p-73\s*\{/)
		assert.doesNotMatch(
			(await plugins.classes.transform(changed, fixture.page)).code,
			/\.p-72\s*\{/
		)
		assert.match((await plugins.classes.transform(source, second)).code, /\.p-72\s*\{/)
		assert.deepEqual(reads, [fixture.page])
		assert.deepEqual(resolutions, [fixture.page])
	} finally {
		spy.mock.restore()
		syncBuiltinESMExports()
	}
})

test('跨端纯逻辑修改复用入口和最新源码，class 与 @apply 变化仍重建', async (t) => {
	for (const platform of ['web', 'mp-weixin', 'mp-alipay', 'app-android']) {
		await t.test(platform, async (t) => {
			let source =
				'<template><view class="p-4" /></template><script setup lang="ts">const value = 1</script><style>.box { @apply m-2; }</style>'
			const fixture = await createFixture(t, { page: source })
			const plugins = getPlugins(fixture.entry, {}, platform)
			const compilations = trackEntryCompilations(t, fixture.entry)
			await plugins.classes.transform(source, fixture.page)
			assert.equal(compilations.length, 1)
			const writtenAt = new Date(Date.now() - 2000)
			for (const value of [2, 3]) {
				source = source.replace(/const value = \d/, `const value = ${value}`)
				await writeFile(fixture.page, source)
				await fsPromises.utimes(fixture.page, writtenAt, writtenAt)
				plugins.app.watchChange(fixture.page)
				const [output] = await Promise.all([
					plugins.classes.transform(source, fixture.page),
					compileApp(plugins.app, fixture.app, fixture.directory)
				])
				assert.match(output.code, new RegExp(`const value = ${value}`))
				assert.match(output.code, /\.p-4\s*\{/)
				assert.equal(compilations.length, 1)
			}
			for (const [before, after] of [
				['m-2', 'm-3'],
				['p-4', 'p-5']
			]) {
				source = source.replace(before, after)
				await writeFile(fixture.page, source)
				plugins.app.watchChange(fixture.page)
				await plugins.classes.transform(source, fixture.page)
			}
			assert.equal(compilations.length, 3)
			const final = await plugins.classes.transform(source, fixture.page)
			assert.match(final.code, /\.p-5\s*\{/)
			assert.doesNotMatch(final.code, /\.p-4\s*\{/)
		})
	}
})

test('纯逻辑扫描途中再次保存 class，旧扫描不能复用旧入口或覆盖最新缓存', async (t) => {
	const source = (value, candidate) =>
		`<template><view class="${candidate}" /></template><script setup>const value = ${value}</script>`
	const fixture = await createFixture(t, { page: source(1, 'p-4') })
	const plugins = getPlugins(fixture.entry)
	const compilations = trackEntryCompilations(t, fixture.entry)
	await plugins.classes.transform(source(1, 'p-4'), fixture.page)
	const blocked = Promise.withResolvers()
	const resume = Promise.withResolvers()
	const read = fsPromises.readFile
	let shouldBlock = true
	const spy = t.mock.method(fsPromises, 'readFile', async (file, ...args) => {
		const content = await read(file, ...args)
		if (file === fixture.page && shouldBlock) {
			shouldBlock = false
			blocked.resolve()
			await resume.promise
		}
		return content
	})
	syncBuiltinESMExports()
	let stale = null
	try {
		await writeFile(fixture.page, source(2, 'p-4'))
		plugins.app.watchChange(fixture.page)
		stale = plugins.classes.transform(source(2, 'p-4'), fixture.page)
		await blocked.promise
		await writeFile(fixture.page, source(3, 'p-9'))
		plugins.app.watchChange(fixture.page)
		const latest = await plugins.classes.transform(source(3, 'p-9'), fixture.page)
		assert.match(latest.code, /\.p-9\s*\{/)
		assert.doesNotMatch(latest.code, /\.p-4\s*\{/)
		resume.resolve()
		await stale
		assert.equal(
			(await plugins.classes.transform(source(3, 'p-9'), fixture.page)).code,
			latest.code
		)
		assert.equal(compilations.length, 2)
	} finally {
		resume.resolve()
		await Promise.allSettled([stale])
		spy.mock.restore()
		syncBuiltinESMExports()
	}
})

test('缓存原始候选后仍响应新增主题、inline 排除与恢复', async (t) => {
	const source = '<template><view class="bg-newbrand p-4" /></template>'
	const fixture = await createFixture(t, { page: source })
	const plugins = getPlugins(fixture.entry)
	const before = await plugins.classes.transform(source, fixture.page)
	assert.doesNotMatch(before.code, /\.bg-newbrand\s*\{/)
	const entrySource = await readFile(fixture.entry, 'utf8')
	const read = fsPromises.readFile
	let pageReads = 0
	const spy = t.mock.method(fsPromises, 'readFile', async (file, ...args) => {
		if (file === fixture.page) pageReads++
		return read(file, ...args)
	})
	syncBuiltinESMExports()
	try {
		await writeFile(
			fixture.entry,
			entrySource +
				'\n@theme inline { --color-newbrand: #123456; }\n@source not inline("p-4");'
		)
		plugins.app.watchChange(fixture.entry)
		const added = await plugins.classes.transform(source, fixture.page)
		assert.match(added.code, /\.bg-newbrand\s*\{[^}]*background-color: #123456/)
		assert.doesNotMatch(added.code, /\.p-4\s*\{/)
		await writeFile(fixture.entry, entrySource)
		plugins.app.watchChange(fixture.entry)
		const restored = await plugins.classes.transform(source, fixture.page)
		assert.match(restored.code, /\.p-4\s*\{[^}]*padding:/)
		assert.doesNotMatch(restored.code, /\.bg-newbrand\s*\{/)
		assert.equal(pageReads, 0)
	} finally {
		spy.mock.restore()
		syncBuiltinESMExports()
	}
})

test('文件增删与扫描范围变化重新解析缓存依赖，并清除移出范围的候选', async (t) => {
	const source =
		'<template><view :class="value" /></template><script setup>import { value } from "./shared"</script>'
	const fixture = await createFixture(t, { page: source, sources: '@source "./*.{uvue,ts,js}";' })
	const jsFile = join(fixture.directory, 'shared.js')
	const tsFile = join(fixture.directory, 'shared.ts')
	await writeFile(jsFile, 'export const value = "p-71"')
	const plugins = getPlugins(fixture.entry)
	assert.match((await plugins.classes.transform(source, fixture.page)).code, /\.p-71\s*\{/)
	await writeFile(tsFile, 'export const value = "p-72"')
	await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match((await plugins.classes.transform(source, fixture.page)).code, /\.p-72\s*\{/)
	assert.doesNotMatch((await plugins.classes.transform(source, fixture.page)).code, /\.p-71\s*\{/)
	await rm(tsFile)
	await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match((await plugins.classes.transform(source, fixture.page)).code, /\.p-71\s*\{/)
	const entrySource = await readFile(fixture.entry, 'utf8')
	await writeFile(fixture.entry, entrySource + '\n@source not "./shared.js";')
	plugins.app.watchChange(fixture.entry)
	assert.doesNotMatch((await plugins.classes.transform(source, fixture.page)).code, /<style/)
	await writeFile(fixture.entry, entrySource)
	plugins.app.watchChange(fixture.entry)
	assert.match((await plugins.classes.transform(source, fixture.page)).code, /\.p-71\s*\{/)
})

test('局部 utility 复用入口编译片段，普通、任意值、重要号与条件规则均不再调用 Tailwind', async (t) => {
	// 比较完整语法树语义，忽略 PostCSS 在独立样式块中调整的缩进。
	function shape(node) {
		return [
			node.type,
			node.selector,
			node.name,
			node.params,
			node.prop,
			node.value,
			node.important,
			node.nodes?.filter((child) => child.type !== 'comment').map(shape)
		]
	}
	const source =
		'<template><view class="p-4 p-[17px]! bg-red-500/50 rounded-full sm:p-8 dark:p-4 animate-spin" /></template>'
	const fixture = await createFixture(t, { page: source })
	for (const platform of [
		'web',
		'app-android',
		'app-ios',
		'app-harmony',
		'mp-weixin',
		'mp-alipay'
	]) {
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const expected = await compileApp(global.app, fixture.app, fixture.directory)
		const plugins = getPlugins(fixture.entry, {}, platform)
		await compileApp(plugins.app, fixture.app, fixture.directory)
		const spy = t.mock.method(postcss.Processor.prototype, 'process', () => {
			throw new Error('局部 utility 不应触发重复编译')
		})
		let style
		try {
			const output = await plugins.classes.transform(source, fixture.page)
			style = output.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1]
			const id = `${fixture.page}?vue&type=style&index=0&lang.css`
			assert.equal(await plugins.apply.transform(style, id), null)
			assert.equal((await plugins.classes.transform('', id)).code.trim(), style.trim())
		} finally {
			spy.mock.restore()
		}
		assert.doesNotMatch(style, /@apply/)
		const expectedRules = new Set(
			postcss.parse(expected.css).nodes.map((node) => JSON.stringify(shape(node)))
		)
		for (const rule of postcss.parse(style).nodes.filter((node) => node.type !== 'comment')) {
			assert.ok(expectedRules.has(JSON.stringify(shape(rule))), `${platform}: ${rule}`)
		}
	}
})

test('直接注入的 rounded-full 仅在 Web SCSS 编译前保护，手写样式保持原样', async (t) => {
	const manual = '.manual { border-radius: calc(infinity * 1px); }'
	const source = `<template><view class="rounded-full" /></template><style lang="scss">${manual}</style>`
	const fixture = await createFixture(t, { page: source })
	const plugins = getPlugins(fixture.entry)
	const transformed = await plugins.classes.transform(source, fixture.page)
	assert.ok(transformed.code.includes(manual))
	assert.match(
		transformed.code,
		/\.rounded-full\s*\{\s*border-radius: #\{"calc\(infinity \* 1px\)"\}/
	)
	const id = `${fixture.page}?vue&type=style&index=0&lang.scss`
	const style = await plugins.classes.transform(manual, id)
	assert.ok(style.code.includes(manual))
	assert.match(style.code, /#\{"calc\(infinity \* 1px\)"\}/)
	const compiled = await plugins.classes.transform(
		`const __vite__css = ${JSON.stringify(manual)};`,
		id
	)
	const css = JSON.parse(compiled.code.match(/__vite__css = ("(?:\\.|[^"\\])*");/)[1])
	assert.doesNotMatch(css, /#\{/)
	assert.match(css, /\.rounded-full\s*\{\s*border-radius: calc\(infinity \* 1px\)/)
	assert.equal(await plugins.apply.transform(style.code, id), null)
})

test('循环成员、函数返回值和事件赋值的完整候选直接归当前文件', async (t) => {
	const source = `<template><view v-for="shape in shapes" :class="shape.className" /><view :class="getClass()" /></template>
	<script setup>
	const shapes = [{ className: 'rounded-xl' }, { className: 'rounded-full' }]
	function getClass() { return 'mt-12' }
	const state = ref('self-center')
	function confirm() { state.value = 'self-end' }
	</script>`
	const fixture = await createFixture(t, { page: source })
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const page = await plugins.classes.transform(source, fixture.page)
	for (const name of ['rounded-xl', 'rounded-full', 'mt-12', 'self-center', 'self-end']) {
		assert.ok(page.code.includes(`.${name} {`), name)
		assert.ok(!app.css.includes(`.${name} `), name)
	}
})

test('共享脚本、alias、re-export、循环依赖与动态字面量导入归每个消费者，SFC 和类型是边界', async (t) => {
	const source = `<template><view :class="shared" /></template><script setup>
	import { shared } from '@/barrel'
	import type { Shape } from './types'
	import Child from './child.uvue'
	const load = () => import('./lazy.ts')
	</script>`
	const fixture = await createFixture(t, {
		page: source,
		app: '<script setup>import "./app-classes.ts"</script>'
	})
	const second = join(fixture.directory, 'second.uvue')
	await writeFile(second, source)
	await writeFile(
		join(fixture.directory, 'barrel.ts'),
		'export { shared } from "./shared.ts"; export type { Shape } from "./types"'
	)
	await writeFile(
		join(fixture.directory, 'shared.ts'),
		'import "./barrel.ts"; export const shared = "p-17!"'
	)
	await writeFile(join(fixture.directory, 'types.ts'), 'export type Shape = "m-83"')
	await writeFile(join(fixture.directory, 'orphan.ts'), 'export const orphan = "m-84"')
	await writeFile(join(fixture.directory, 'lazy.ts'), 'export const value = "m-85"')
	await writeFile(
		join(fixture.directory, 'child.uvue'),
		'<template><view class="m-86" /></template>'
	)
	await writeFile(join(fixture.directory, 'app-classes.ts'), 'export const value = "m-87"')
	const plugins = getPlugins(fixture.entry)
	plugins.app.buildStart.call({
		resolve(specifier, importer) {
			const value = specifier.replace('@/', './')
			const name = /\.(?:ts|uvue)$/.test(value) ? value : value + '.ts'
			return { id: join(fixture.directory, name) }
		}
	})
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(app.css, /\.m-87\b/)
	assert.doesNotMatch(app.css, /\.(?:p-17-important|m-8[3-6])\b/)
	for (const file of [fixture.page, second]) {
		const transformed = await plugins.classes.transform(source, file)
		assert.match(transformed.code, /\.p-17-important\s*\{[^}]*padding:[^;]*!important/)
		assert.match(transformed.code, /\.m-85\s*\{[^}]*margin:/)
		assert.doesNotMatch(transformed.code, /\.m-8[3467]\s*\{/)
	}
})

test('局部样式保留主题依赖，公共同名手写规则不随 utility 删除', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="bg-red-500 animate-spin" /></template>',
		theme: '.bg-red-500 { outline-width: 3px; }'
	})
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(app.css, /--color-red-500:/)
	assert.match(app.css, /--animate-spin:/)
	assert.match(app.css, /\.bg-red-500\s*\{\s*outline-width: 3px/)
	assert.doesNotMatch(app.css, /\.bg-red-500\s*\{[^}]*background-color/)
	const page = await plugins.classes.transform(await readFile(fixture.page, 'utf8'), fixture.page)
	const style = page.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1]
	const compiled = (await plugins.apply.transform(
		style,
		`${fixture.page}?vue&type=style&index=0&lang.css`
	)) ?? { code: style }
	assert.match(app.css, /@keyframes spin/)
	assert.doesNotMatch(compiled.code, /@keyframes/)
	assert.match(compiled.code, /\.animate-spin/)
})

test('脚本归属遵守 Tailwind 的文件排除范围', async (t) => {
	const source =
		'<template><view class="p-4" /></template><script setup>import "./excluded.ts"</script>'
	const fixture = await createFixture(t, {
		page: source,
		sources: '@source "./*.{uvue,ts}"; @source not "./excluded.ts";'
	})
	await writeFile(join(fixture.directory, 'excluded.ts'), 'export const value = "m-91"')
	await writeFile(
		join(fixture.directory, 'other.uvue'),
		'<template><view class="m-91" /></template>'
	)
	const plugins = getPlugins(fixture.entry)
	const page = await plugins.classes.transform(source, fixture.page)
	assert.doesNotMatch(page.code, /\.m-91\s*\{/)
})

test('外链 style 不阻止追加局部工具类，script src 继承 SFC 归属', async (t) => {
	const source =
		'<template><view :class="value" /></template><script src="./classes.ts"></script><style src="./external.css"></style>'
	const fixture = await createFixture(t, { page: source })
	await writeFile(join(fixture.directory, 'classes.ts'), 'export const value = "p-27"')
	await writeFile(join(fixture.directory, 'external.css'), '.box { color: red; }')
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(app.css, /\.p-27\b/)
	const page = await plugins.classes.transform(source, fixture.page)
	assert.match(page.code, /<style src="\.\/external.css"><\/style>/)
	assert.match(page.code, /<style scoped>[\s\S]*\.p-27\s*\{[^}]*padding:/)
	const style = await plugins.classes.transform(
		'',
		`${fixture.page}?vue&type=style&index=1&lang.css`
	)
	assert.match(style.code, /\.p-27\s*\{[^}]*padding:/)
	const selfClosing = source.replace(
		'<style src="./external.css"></style>',
		'<style src="./external.css" />'
	)
	await writeFile(fixture.page, selfClosing)
	plugins.app.watchChange(fixture.page)
	const reloaded = await plugins.classes.transform(
		'',
		`${fixture.page}?vue&type=style&index=1&lang.css`
	)
	assert.match(reloaded.code, /\.p-27\s*\{[^}]*padding:/)
})

test('只有实际应用入口是全局，组件目录的同名 App.uvue 仍为局部', async (t) => {
	const fixture = await createFixture(t)
	await mkdir(join(fixture.directory, 'components'))
	const component = join(fixture.directory, 'components/App.uvue')
	const source = '<template><view class="p-39" /></template>'
	await writeFile(component, source)
	const plugins = getPlugins(fixture.entry)
	assert.doesNotMatch(
		(await compileApp(plugins.app, fixture.app, fixture.directory)).css,
		/\.p-39\b/
	)
	assert.match(
		(await plugins.classes.transform(source, component)).code,
		/\.p-39\s*\{[^}]*padding:/
	)
})

test('重复 buildStart 后纯空白更新复用 Tailwind 入口结果', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="p-4" /></template>'
	})
	const plugins = getPlugins(fixture.entry, { debug: true })
	const resolve = () => null
	plugins.app.buildStart.call({ resolve })
	await compileApp(plugins.app, fixture.app, fixture.directory)

	const messages = []
	const originalInfo = console.info
	console.info = (message) => messages.push(String(message))
	try {
		plugins.app.buildStart.call({ resolve: () => null })
		await writeFile(fixture.page, '<template> <view class="p-4" /> </template>')
		await plugins.app.handleHotUpdate({
			file: fixture.page,
			modules: [],
			server: { moduleGraph: { idToModuleMap: new Map() } }
		})
	} finally {
		console.info = originalInfo
	}
	assert.ok(
		messages.some((message) => message.includes('Tailwind entry reused')),
		messages.join('\n')
	)
	assert.equal(
		messages.some((message) => message.includes('Tailwind compile start')),
		false
	)
})

test('共享脚本 HMR 刷新全部局部消费者，删除引用后移除旧工具类', async (t) => {
	const source =
		'<template><view :class="value" /></template><script setup>import { value } from "./shared.ts"</script>'
	const fixture = await createFixture(t, { page: source })
	const second = join(fixture.directory, 'second.uvue')
	const shared = join(fixture.directory, 'shared.ts')
	await writeFile(second, source)
	await writeFile(shared, 'export const value = "p-71"')
	const plugins = getPlugins(fixture.entry)
	await compileApp(plugins.app, fixture.app, fixture.directory)
	const modules = [fixture.page, second].map((file) => ({
		id: `${file}?vue&type=style&index=0&lang.css`
	}))
	const invalidated = []
	const server = {
		moduleGraph: {
			idToModuleMap: new Map(modules.map((module) => [module.id, module])),
			getModulesByFile(file) {
				return new Set(modules.filter((module) => module.id.startsWith(file + '?')))
			},
			invalidateModule(module) {
				invalidated.push(module)
			}
		}
	}
	await writeFile(shared, 'export const value = "p-72"')
	const updated = await plugins.app.handleHotUpdate({ file: shared, modules: [], server })
	for (const module of modules) {
		assert.ok(updated.includes(module))
		assert.ok(invalidated.includes(module))
		const transformed = await plugins.classes.transform('', module.id)
		assert.match(transformed.code, /\.p-72\s*\{[^}]*padding:/)
		assert.doesNotMatch(transformed.code, /\.p-71\s*\{/)
	}
	await writeFile(fixture.page, '<template><view /></template>')
	await plugins.app.handleHotUpdate({ file: fixture.page, modules: [], server })
	const removed = await plugins.classes.transform('', modules[0].id)
	assert.equal(removed, null)
	assert.match(
		(await plugins.classes.transform('', modules[1].id)).code,
		/\.p-72\s*\{[^}]*padding:/
	)
})

test('跨端静态 v-bind 和别名 PT 均按 SFC 局部生成', async (t) => {
	for (const platform of [
		'web',
		'app-android',
		'app-ios',
		'app-harmony',
		'mp-weixin',
		'mp-alipay'
	]) {
		const source = `<template><app-button v-bind="alias" /></template><script setup>
		const styles = { 'text': 'text-xl!', loading: 'mr-8' }
		const options = computed<Props>(() => ({ title: 'hello/world!', pt: styles }))
		const alias = options
		</script>`
		const fixture = await createFixture(t, { page: source })
		await writeFile(join(fixture.directory, 'pages.json'), '{ "pages": [{ "path": "page" }] }')
		const plugins = getPlugins(fixture.entry, { customAttributes: { '*': ['pt'] } }, platform)
		const app = await compileApp(plugins.app, fixture.app, fixture.directory)
		assert.doesNotMatch(app.css, /\.mr-8\b|\.text-xl-important\b/, platform)
		const page = await plugins.classes.transform(source, fixture.page)
		assert.match(page.code, /\.mr-8\s*\{[^}]*margin-right:/, platform)
		assert.match(page.code, /v-bind="__twBindings\(alias,/, platform)
		assert.match(page.code, /\.text-xl-important\s*\{[^}]*font-size:[^;]*!important/, platform)
		assert.match(page.code, /'text-xl!'/, platform)
		assert.match(page.code, /title: 'hello\/world!'/, platform)
		const componentFixture = await createFixture(t, { page: source })
		const componentPlugins = getPlugins(
			componentFixture.entry,
			{ customAttributes: { '*': ['pt'] } },
			platform
		)
		const shared = await compileApp(
			componentPlugins.app,
			componentFixture.app,
			componentFixture.directory
		)
		assert.doesNotMatch(shared.css, /\.mr-8\b/, platform)
		assert.doesNotMatch(shared.css, /\.text-xl-important\b/, platform)
		assert.match(
			(await componentPlugins.classes.transform(source, componentFixture.page)).code,
			/\.mr-8\s*\{[^}]*margin-right:/,
			platform
		)
	}
})

test('微信与支付宝的局部工具类、全局模式和 @apply 均保留 Grid', async (t) => {
	const page = '<template><view class="grid grid-cols-3 gap-8" /></template>'
	const fixture = await createFixture(t, { page, theme: '@theme inline { --spacing: 1px; }' })
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const local = getPlugins(fixture.entry, {}, platform)
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app, fixture.directory)
		const applied = await local.apply.transform(
			'.stage { @apply grid grid-cols-3 gap-8; }',
			`${fixture.page}?vue&type=style&index=0&lang.css`
		)
		for (const css of [transformed.code, app.css, applied.code]) {
			assert.match(css, /\.(?:grid|stage)\s*\{[^}]*display:\s*grid\b/, platform)
			assert.match(css, /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/, platform)
			assert.match(css, /gap:\s*8px/, platform)
		}
	}
})

test('App 模板和 @apply 的阴影、外环、渐变及边框不依赖多层变量解析', async (t) => {
	const samples = [
		'shadow-lg/50',
		'shadow-lg shadow-blue-500/50',
		'ring-4 ring-blue-500',
		'bg-linear-to-r from-blue-500 to-teal-500',
		'border-4',
		'border-4 border-dashed',
		'shadow-lg/50 shadow-blue-500/50',
		'bg-linear-to-r from-blue-500 via-purple-500 to-teal-500'
	]
	const style = samples.map((names, i) => `.a${i} { @apply ${names}; }`).join('\n')
	const page = '<template><view class="' + samples.join(' ') + '" /></template>'
	const fixture = await createFixture(t, { page })
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['app-android', 'app-ios', 'app-harmony']) {
		const local = getPlugins(fixture.entry, {}, platform)
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const post = local.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app)
		const applied = await local.apply.transform(style, id)
		for (const source of [
			transformed.code.match(/<style>([\s\S]*?)<\/style>/)[1],
			app.css,
			applied.code
		]) {
			const css = post.transform(source, id).code
			assert.doesNotMatch(
				css,
				/oklab\(from|var\(--tw-gradient-stops\)|box-shadow:\s*var\(--tw-ring-shadow\)/
			)
			assert.match(css, /rgba\(0,0,0,0\.5\)/)
			assert.match(css, /box-shadow:\s*0 10px 15px -3px var\(--tw-shadow-color/)
			assert.match(css, /--tw-shadow-color:\s*rgba\(43,127,255,0\.5\)/)
			assert.match(css, /--tw-shadow-color-50:\s*rgba\(43,127,255,0\.25\)/)
			assert.match(css, /box-shadow:\s*0 10px 15px -3px var\(--tw-shadow-color-50\)/)
			assert.match(css, /box-shadow:\s*0 0 0 .*4px.*var\(--tw-ring-color/)
			assert.match(css, /--tw-ring-color:\s*rgb\(43,127,255\)/)
			assert.match(
				css,
				/linear-gradient\(var\(--tw-gradient-position\), var\(--tw-gradient-from/
			)
			assert.match(css, /--tw-gradient-from:\s*rgb\(43,127,255\)/)
			assert.match(css, /--tw-gradient-to:\s*rgb\(0,187,167\)/)
			assert.match(css, /var\(--tw-gradient-via\) var\(--tw-gradient-via-position, 50%\)/)
			assert.match(css, /--tw-border-style:\s*solid/)
			assert.match(css, /--tw-border-style:\s*dashed/)
		}
		assert.doesNotMatch(applied.code.match(/\.a5\s*\{[^}]+/)[0], /--tw-border-style:\s*solid/)
	}
})

// 同时匹配单类和插件生成的同节点组合选择器，按输出顺序读取最终属性。
function appEffectDeclarations(root, classes) {
	const declarations = new Map()
	root.walkRules((rule) => {
		if (
			rule.selector
				.slice(1)
				.split('.')
				.every((name) => classes.includes(name))
		)
			rule.walkDecls((node) => declarations.set(node.prop, node.value))
	})
	return declarations
}

test('App Vapor 5.41 的主题色阴影、外环和渐变直接读当前皮肤，百分比与原始透明度相乘', async (t) => {
	const samples = [
		['shadow-lg shadow-brand/50', 'box-shadow', 'rgba(var(--brand-rgb),0.5)'],
		[
			'shadow-lg shadow-blue-500/(--alpha)',
			'box-shadow',
			'rgba(43,127,255,var(--tw-alpha-alpha))'
		],
		['shadow-lg/50 shadow-brand/50', 'box-shadow', 'rgba(var(--brand-rgb),0.25)'],
		['ring-4 ring-brand/50', 'box-shadow', 'rgba(var(--brand-rgb),0.5)'],
		[
			'inset-shadow-sm inset-shadow-brand/50',
			'box-shadow',
			'inset 0 2px 4px rgba(var(--brand-rgb),0.5)'
		],
		[
			'inset-shadow-sm/50 inset-shadow-blue-500/50',
			'box-shadow',
			'inset 0 2px 4px rgba(43,127,255,0.25)'
		],
		['bg-[#ff000080]/(--alpha)', 'background-color', 'rgba(255,0,0,0.150588)'],
		['bg-linear-to-r from-brand to-teal-500', 'background-image', 'var(--brand)'],
		[
			'bg-linear-to-r from-linked/50 to-teal-500',
			'background-image',
			'rgba(var(--color-linked-rgb),0.5)'
		],
		['shadow-lg shadow-linked/50', 'box-shadow', 'rgba(var(--color-linked-rgb),0.5)'],
		['shadow-lg/(--alpha) shadow-blue-500/50', 'box-shadow', 'rgba(43,127,255,0.15)'],
		['shadow-lg/50 shadow-blue-500/(--alpha)', 'box-shadow', 'rgba(43,127,255,0.15)']
	]
	const style = samples.map(([classes], i) => `.a${i} { @apply ${classes}; }`).join('\n')
	const page =
		'<template>' +
		samples.map(([classes]) => `<view class="${classes}"/>`).join('') +
		'</template>'
	const fixture = await createFixture(t, {
		page,
		theme: `@theme inline { --color-brand: var(--brand); }
			@theme { --color-linked: var(--brand); }
			:root { --brand: #2563eb; --alpha: 30%; }
			.skin { --color-linked: #ffaa00; }`
	})
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.41', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['app-android', 'app-ios', 'app-harmony']) {
		const options = { colorVariables: ['--brand'] }
		const local = getPlugins(fixture.entry, options, platform)
		const global = getPlugins(
			fixture.entry,
			{ ...options, componentLocalStyles: false },
			platform
		)
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app)
		const applied = await local.apply.transform(style, id)
		const classes = [...transformed.code.matchAll(/class="([^"]+)"/g)].map((match) =>
			match[1].split(' ')
		)
		for (const source of [
			transformed.code.match(/<style>([\s\S]*?)<\/style>/)[1],
			app.css,
			applied.code
		]) {
			const root = postcss.parse(source)
			for (const [i, [names, prop, expected]] of samples.entries()) {
				const current = source === applied.code ? ['a' + i] : classes[i]
				const value = appEffectDeclarations(root, current).get(prop)
				if (names.startsWith('inset-shadow-')) assert.equal(value, expected)
				assert.ok(value?.includes(expected), `${platform} ${names}: ${value}`)
			}
		}
	}
})

test('App 的阴影透明度按皮肤相乘，子元素的内阴影、环和渐变不继承父级设置', async (t) => {
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.41', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const samples = [
		'inset-shadow-sm/(--alpha)',
		'shadow-lg/(--alpha) shadow-blue-500/(--alpha)',
		'shadow-lg/(--alpha) shadow-blue-500/(--beta)',
		'shadow-lg/50 shadow-[#ff000080]/(--alpha)',
		'ring-4',
		'inset-ring-4',
		'inset-shadow-sm',
		'bg-linear-to-r from-brand to-teal-500',
		'bg-linear-to-r from-brand from-30% to-70% to-teal-500',
		'ring-4 ring-blue-500',
		'inset-shadow-sm inset-shadow-blue-500',
		'inset-shadow-sm/50'
	]
	const style = samples.map((names, i) => `.a${i} { @apply ${names}; }`).join('\n')
	const page = `<template><view class="ring-blue-500 inset-ring-blue-500 inset-shadow-blue-500 from-30% to-70%">
		${samples.map((names) => `<view class="${names}" />`).join('')}
	</view></template><style>${style}</style>`
	const fixture = await createFixture(t, {
		page,
		theme: `@theme inline { --color-brand: var(--brand); }
			:root { --brand: #2563eb; --alpha: 30%; --beta: 40%; }
			.skin { --alpha: 60%; --beta: 80%; }`
	})
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['app-android', 'app-ios', 'app-harmony']) {
		for (const componentLocalStyles of [true, false]) {
			const plugins = getPlugins(fixture.entry, { componentLocalStyles }, platform)
			const { css } = await compileApp(plugins.app, fixture.app)
			const post = plugins.all.find(
				(plugin) => plugin.name === 'uniappx-tailwind-vapor-compat'
			)
			const local = await plugins.classes.transform(page, fixture.page)
			const applied = await plugins.apply.transform(style, id)
			const utilities = componentLocalStyles
				? local.code.match(/<style>([\s\S]*?)<\/style>/)[1].replace(style, '')
				: css
			const globals = postcss.parse(css)
			const classes = [...local.code.matchAll(/class="([^"]+)"/g)]
				.slice(1)
				.map((match) => match[1].split(' '))
			assert.equal(classes.length, samples.length)
			for (const source of [utilities, applied.code]) {
				const root = postcss.parse(post.transform(source, id).code)
				const values = classes.map((names, i) =>
					appEffectDeclarations(root, source === applied.code ? ['a' + i] : names)
				)
				for (const [i, channels, light, skin] of [
					[0, 'inset 0 2px 4px rgba(0,0,0,', '0.3', '0.6'],
					[1, '0 10px 15px -3px rgba(43,127,255,', '0.09', '0.36'],
					[2, '0 10px 15px -3px rgba(43,127,255,', '0.12', '0.48'],
					[3, '0 10px 15px -3px rgba(255,0,0,', '0.075294', '0.150588']
				]) {
					const value = values[i].get('box-shadow')
					const alpha = value?.match(/var\((--[\w-]+)\)\)$/)?.[1]
					assert.ok(alpha, `${platform} ${samples[i]}: ${value}`)
					assert.equal(
						value,
						channels + 'var(' + alpha + '))',
						platform + ' ' + samples[i]
					)
					const amounts = new Map()
					globals.walkDecls(alpha, (node) =>
						amounts.set(node.parent.selector, node.value)
					)
					assert.equal(amounts.get(':root'), light)
					assert.equal(amounts.get('.skin'), skin)
				}
				assert.equal(values[4].get('--tw-ring-color'), '#000')
				assert.equal(values[5].get('--tw-inset-ring-color'), '#000')
				assert.equal(values[6].get('--tw-inset-shadow-color'), 'rgba(0,0,0,0.05)')
				assert.equal(values[7].get('--tw-gradient-from-position'), '0%')
				assert.equal(values[7].get('--tw-gradient-to-position'), '100%')
				assert.equal(values[8].get('--tw-gradient-from-position'), '30%')
				assert.equal(values[8].get('--tw-gradient-to-position'), '70%')
				assert.equal(values[9].get('--tw-ring-color'), 'rgb(43,127,255)')
				assert.equal(values[10].get('--tw-inset-shadow-color'), 'rgba(43,127,255,1)')
				assert.equal(values[11].get('box-shadow'), 'inset 0 2px 4px rgba(0,0,0,0.5)')
			}
		}
	}
})

test('App 换肤时按作用域计算透明度，页面与主题一起更新后仍保留同节点组合', async (t) => {
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.41', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const theme = `@theme inline { --color-brand: var(--brand); }
		@theme { --color-linked: var(--brand); }
		:root { --brand: #2563eb; --alpha: 30%; }
		.skin { --color-linked: #ffaa00; --alpha: 60%; }`
	const classes = 'bg-linear-to-r from-linked/50 via-brand to-teal-500'
	const style = `.box { @apply ${classes}; }
		.shade { @apply shadow-lg/(--alpha) shadow-blue-500/50; }
		.bg { @apply bg-[#ff000080]/(--alpha); }`
	const page = `<template><view class="${classes}"/><view class="shadow-lg shadow-brand/50"/></template>
		<style>${style}</style>`
	const fixture = await createFixture(t, { page, theme })
	const plugins = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, 'app-android')
	const post = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	const { css } = await compileApp(plugins.app, fixture.app)
	const applied = await plugins.apply.transform(style, id)
	assert.match(css, /--tw-alpha-alpha-x0_5:\s*0\.15;/)
	assert.match(css, /\.skin\s*\{[^}]*--tw-alpha-alpha-x0_5:\s*0\.3;/)
	assert.match(css, /\.skin\s*\{[^}]*--tw-alpha-alpha-x0_501961:\s*0\.301176;/)
	assert.match(applied.code, /box-shadow:[^;]+rgba\(43,127,255,var\(--tw-alpha-alpha-x0_5\)\)/)
	assert.doesNotMatch(css, /\.shadow-lg-alpha|\.shadow-blue-500-50|\.bg-ff000080-alpha/)
	const gradient =
		/background-image:[^;]+rgba\(var\(--color-linked-rgb\),0\.5\)[^;]+var\(--brand\)/
	assert.match(applied.code, gradient)
	const first = await plugins.classes.transform(page, fixture.page)
	assert.match(first.code, gradient)
	assert.match(first.code, /\.shadow-lg\.shadow-brand-50\s*\{/)
	const next = page.replace(classes, 'bg-linear-to-r from-brand to-linked')
	await writeFile(fixture.page, next)
	await writeFile(fixture.entry, (await readFile(fixture.entry, 'utf8')).replace('60%', '80%'))
	plugins.app.watchChange(fixture.page)
	const changed = await plugins.classes.transform(next, fixture.page)
	await plugins.apply.transform(style, id)
	const output = post.transform(changed.code.match(/<style>([\s\S]*?)<\/style>/)[1], id).code
	assert.match(output, /\.shadow-lg\.shadow-brand-50\s*\{/)
	assert.match(output, /background-image:[^;]+var\(--brand\)[^;]+var\(--color-linked\)/)
	assert.doesNotMatch(output, /\.via-brand\.from-linked-50/)
	assert.match(
		(await compileApp(plugins.app, fixture.app)).css,
		/\.skin\s*\{[^}]*--tw-alpha-alpha-x0_5:\s*0\.4;/
	)
})

test('小程序只在公共样式注册 @property，单轴变换、轮廓和渐变仍有 var 回退值', async (t) => {
	const classes = 'translate-x-3 scale-y-75 outline-2 bg-linear-to-r from-red-500 to-blue-500'
	const page = '<template><view class="' + classes + '" /></template>'
	const fixture = await createFixture(t, {
		page,
		theme: '.manual { translate: var(--tw-translate-x) 8px; }'
	})
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const local = getPlugins(fixture.entry, {}, platform)
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app, fixture.directory)
		const applied = await local.apply.transform(
			'.box { @apply ' + classes + '; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		assert.match(app.css, /\.manual\s*\{\s*translate:\s*var\(--tw-translate-x\) 8px/)
		assert.match(app.css, /@property --tw-translate-y\s*\{[^}]*initial-value:\s*0;/)
		assert.match(app.css, /@property --tw-gradient-from-position\s*\{[^}]*initial-value:\s*0%;/)
		assert.doesNotMatch(transformed.code + applied.code, /@property/)
		for (const css of [transformed.code, app.css, applied.code]) {
			assert.doesNotMatch(css, /\[class\]/)
			assert.match(css, /translate:\s*var\(--tw-translate-x, 0\) var\(--tw-translate-y, 0\)/)
			assert.match(css, /scale:\s*var\(--tw-scale-x, 1\) var\(--tw-scale-y, 1\)/)
			assert.match(css, /outline-style:\s*var\(--tw-outline-style, solid\)/)
			assert.match(css, /var\(--tw-gradient-from-position, 0%\)/)
			assert.match(css, /var\(--tw-gradient-to-position, 100%\)/)
		}
	}
})

test('微信和支付宝不为逻辑取反、未启用分支和同组未用变量注册 @property', async (t) => {
	const page = `<template>
	<t-icon class="text-white" />
	<!-- #ifdef WEB -->
	<view class="backdrop-blur-sm" />
	<!-- #endif -->
</template>
<script setup lang="ts">const cached = !filter && !formatter</script>`
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		for (const componentLocalStyles of [true, false]) {
			const fixture = await createFixture(t, {
				page,
				inline: '@source not inline("filter");'
			})
			const plugins = getPlugins(fixture.entry, { componentLocalStyles }, platform)
			const { css } = await compileApp(plugins.app, fixture.app)
			assert.doesNotMatch(css, /\[class\]|@property|--tw-blur|--tw-backdrop-blur/)
			assert.match(css, /--color-white:\s*#fff;/)
			const output = componentLocalStyles
				? (await plugins.classes.transform(page, fixture.page)).code
				: css
			assert.match(output, /\.text-white\s*\{\s*color:\s*var\(--color-white\);\s*\}/)
			await writeFile(
				fixture.page,
				page.replace('text-white', 'text-white shadow-lg blur-sm')
			)
			plugins.app.watchChange(fixture.page)
			const updated = await compileApp(plugins.app, fixture.app)
			assert.doesNotMatch(updated.css, /\[class\]/)
			const names = new Set()
			postcss.parse(updated.css).walkAtRules('property', (node) => {
				names.add(node.params)
			})
			assert.ok(names.has('--tw-blur'))
			assert.ok(names.has('--tw-shadow'))
			assert.ok(names.has('--tw-shadow-color'))
			assert.equal(names.has('--tw-shadow-alpha'), false)
			assert.equal(names.has('--tw-inset-ring-color'), false)
			assert.equal(names.has('--tw-backdrop-blur'), false)
			await writeFile(fixture.page, page)
			plugins.app.watchChange(fixture.page)
			assert.doesNotMatch(
				(await compileApp(plugins.app, fixture.app)).css,
				/\[class\]|@property/
			)
		}
	}
})

test('小程序只为有局部样式归属的脚本工具类保留注册，公共模式不受影响', async (t) => {
	const page = '<template><view :class="effect" /></template>'
	const imported = page + '<script setup lang="ts">import { effect } from "./effects"</script>'
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const fixture = await createFixture(t, { page })
		await writeFile(join(fixture.directory, 'effects.ts'), 'export const effect = "blur-sm"')
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const { css } = await compileApp(global.app, fixture.app)
		assert.match(css, /@property --tw-blur\s*\{[^}]*inherits:\s*false/)
		assert.match(css, /\.blur-sm\s*\{/)
		const plugins = getPlugins(fixture.entry, {}, platform)
		assert.doesNotMatch(
			(await compileApp(plugins.app, fixture.app)).css,
			/\[class\]|@property|\.blur-sm/
		)
		await writeFile(fixture.page, imported)
		plugins.app.watchChange(fixture.page)
		const updated = await compileApp(plugins.app, fixture.app)
		assert.match(updated.css, /@property --tw-blur\s*\{[^}]*inherits:\s*false/)
		assert.doesNotMatch(updated.css, /\.blur-sm/)
		assert.match(
			(await plugins.classes.transform(imported, fixture.page)).code,
			/\.blur-sm\s*\{/
		)
		// 取消脚本引用后，页面自己的 @apply 仍需要同名工具类的注册。
		await writeFile(fixture.page, page + '<style>.card { @apply blur-sm; }</style>')
		plugins.app.watchChange(fixture.page)
		const applied = await compileApp(plugins.app, fixture.app)
		assert.match(applied.css, /@property --tw-blur\s*\{[^}]*inherits:\s*false/)
		assert.doesNotMatch(applied.css, /\.blur-sm\s*\{/)
	}
})

test('小程序只在导入入口的 App 样式块保留本轮生成的 @property', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="border" /></template>',
		theme: '@property --manual { syntax: "*"; inherits: true; }'
	})
	const plugins = getPlugins(fixture.entry, {}, 'mp-weixin')
	const { css, id } = await compileApp(plugins.app, fixture.app)
	const post = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
	assert.doesNotMatch(css, /@property --manual/)
	const manual = '@property --tw-border-style { syntax: "*"; inherits: true; }'
	assert.doesNotMatch(post.transform(manual, id.replace('index=0', 'index=1')).code, /@property/)
	// 入口缓存失效时，已展开的样式仍要按该模块当次的记录完成二次清洗。
	plugins.app.watchChange(fixture.entry)
	assert.match(post.transform(css, id).code, /@property --tw-border-style/)
})

test('微信和支付宝保留 Tailwind 非继承语义，不用选择器覆盖同节点工具类和主题变量', async (t) => {
	const page =
		'<template><view class="translate-x-3 scale-x-75 shadow-lg border-dashed"><view class="translate-y-8 scale-y-50 ring-2 border-2" /><view class="border-2 border-dashed" /></view></template>'
	const fixture = await createFixture(t, {
		page,
		theme: ':root { --brand: #123456; --tw-manual: 9; }'
	})
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		for (const componentLocalStyles of [true, false]) {
			const plugins = getPlugins(fixture.entry, { componentLocalStyles }, platform)
			const { css, id } = await compileApp(plugins.app, fixture.app)
			const post = plugins.all.find(
				(plugin) => plugin.name === 'uniappx-tailwind-vapor-compat'
			)
			for (const output of [css, post.transform(css, id).code]) {
				assert.doesNotMatch(output, /\[class\]|--tw-[\w-]+:\s*initial\b/)
				assert.match(
					output,
					/(?:page|:root)\s*\{[^}]*--brand:\s*#123456;[^}]*--tw-manual:\s*9;/
				)
				const properties = new Map()
				postcss.parse(output).walkAtRules('property', (node) => {
					if (platform === 'mp-alipay') {
						assert.equal(node.parent.name, 'media')
						assert.equal(node.parent.params, 'not (device-width: 0px)')
						assert.equal(node.parent.parent.type, 'root')
					} else assert.equal(node.parent.type, 'root')
					assert.equal(properties.has(node.params), false)
					properties.set(
						node.params,
						new Map(node.nodes.map((item) => [item.prop, item.value]))
					)
				})
				for (const prop of [
					'--tw-translate-x',
					'--tw-scale-x',
					'--tw-shadow',
					'--tw-ring-color',
					'--tw-border-style'
				])
					assert.equal(properties.get(prop)?.get('inherits'), 'false', prop)
				assert.equal(properties.get('--tw-border-style').get('initial-value'), 'solid')
				assert.equal(properties.get('--tw-translate-x').get('initial-value'), '0')
				assert.equal(properties.get('--tw-scale-x').get('initial-value'), '1')
				assert.equal(properties.has('--brand'), false)
				assert.equal(properties.has('--tw-manual'), false)
				assert.equal(properties.has('--tw-backdrop-blur'), false)
			}
			const rules = componentLocalStyles
				? (await plugins.classes.transform(page, fixture.page)).code
				: css
			if (componentLocalStyles) assert.doesNotMatch(rules, /@property|\[class\]/)
			assert.match(rules, /\.border-2\s*\{\s*border-style:\s*var\(--tw-border-style, solid\)/)
			assert.match(rules, /\.border-dashed\s*\{\s*--tw-border-style:\s*dashed/)
			assert.doesNotMatch(rules, /--tw-border-style:\s*(?:solid|initial)|!important/)
		}
	}
	for (const platform of ['web', 'app-android', 'mp-baidu']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		assert.doesNotMatch((await compileApp(plugins.app, fixture.app)).css, /\[class\]/)
	}
})

test('微信和支付宝只用 @apply 时也注册非继承变量，不额外输出类，修改后移除旧变量', async (t) => {
	const page = `<template><view class="parent"><view class="child border-2px" /></view></template>
<style>
.parent { @apply translate-x-3; @apply border-dashed; }
.child { @apply translate-y-8; @apply border-[2px]; @apply filter; }
/* #ifdef WEB */
.desktop { @apply shadow-lg; }
/* #endif */
</style>`
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		for (const componentLocalStyles of [true, false]) {
			const fixture = await createFixture(t, { page })
			const plugins = getPlugins(fixture.entry, { componentLocalStyles }, platform)
			const { css } = await compileApp(plugins.app, fixture.app)
			for (const prop of ['translate-x', 'translate-y', 'border-style', 'blur'])
				assert.ok(css.includes('@property --tw-' + prop), prop)
			assert.doesNotMatch(css, /\[class\]|\.filter\s*\{|--tw-drop-shadow-alpha\b/)
			assert.doesNotMatch(css, /--tw-shadow\b|\.translate-[xy]-|\.border-(dashed|2px)\b/)
			const applied = await plugins.apply.transform(
				'.parent { @apply border-dashed; } .child { @apply border-[2px]; }',
				fixture.page + '?vue&type=style&index=0&lang.css'
			)
			assert.doesNotMatch(applied.code, /@property|\[class\]|--tw-border-style:\s*initial/)
			assert.match(applied.code, /\.parent\s*\{[^}]*--tw-border-style:\s*dashed/)
			assert.match(applied.code, /\.child\s*\{[^}]*var\(--tw-border-style, solid\)/)
			await writeFile(
				fixture.page,
				page.replace('translate-x-3', 'scale-x-75').replace('translate-y-8', 'scale-y-50')
			)
			plugins.app.watchChange(fixture.page)
			const updated = await compileApp(plugins.app, fixture.app)
			assert.match(updated.css, /@property --tw-scale-x\s*\{[^}]*inherits:\s*false/)
			assert.doesNotMatch(updated.css, /--tw-translate-|\.scale-[xy]-/)
		}
	}
})

test('小程序静态命名色与十六进制阴影都使用尺寸透明度，动态颜色保持引用', async (t) => {
	const classes =
		'shadow-lg/50 shadow-[red] shadow-[#f00] inset-shadow-[rebeccapurple] text-shadow-[currentColor]'
	const page = '<template><view class="' + classes + '" /></template>'
	const fixture = await createFixture(t, { page })
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const local = await plugins.classes.transform(page, fixture.page)
		const applied = await plugins.apply.transform(
			'.box { @apply ' + classes + '; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		for (const { code } of [local, applied]) {
			assert.equal(
				code.match(/--tw-shadow-color:\s*rgba\(255,0,0,var\(--tw-shadow-alpha, 100%\)\)/g)
					?.length,
				2
			)
			assert.match(
				code,
				/--tw-inset-shadow-color:\s*rgba\(102,51,153,var\(--tw-inset-shadow-alpha, 100%\)\)/
			)
			assert.ok(
				code.includes(
					'color-mix(in srgb, currentColor var(--tw-text-shadow-alpha, 100%), transparent)'
				)
			)
		}
	}
})

test('小程序阴影尺寸和颜色透明度相乘，保留主题通道与各自的 alpha', async (t) => {
	const classes =
		'shadow-lg/50 shadow-blue-500/50 inset-shadow-sm/25 inset-shadow-brand/75 dark:shadow-brand/50'
	const page = '<template><view class="' + classes + '" /></template>'
	for (const theme of ['@theme', '@theme inline']) {
		const fixture = await createFixture(t, {
			page,
			theme: ':root { --brand: #2563eb; } ' + theme + ' { --color-brand: var(--brand); }'
		})
		for (const platform of ['mp-weixin', 'mp-alipay']) {
			const plugins = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, platform)
			const local = await plugins.classes.transform(page, fixture.page)
			const applied = await plugins.apply.transform(
				'.box { @apply ' + classes + '; }',
				fixture.page + '?vue&type=style&index=0&lang.css'
			)
			for (const { code } of [local, applied]) {
				assert.doesNotMatch(code, /oklab\(|color-mix|@supports/)
				assert.match(code, /var\(--tw-shadow-color, rgba\(0,0,0,0\.5\)\)/)
				assert.match(code, /var\(--tw-inset-shadow-color, rgba\(0,0,0,0\.25\)\)/)
				assert.match(
					code,
					/rgba\(43,127,255,calc\(0\.5 \* var\(--tw-shadow-alpha, 100%\)\)\)/
				)
				const channels =
					theme === '@theme inline'
						? 'var(--brand-rgb)'
						: code === applied.code
							? 'var(--color-brand-rgb, var(--brand-rgb))'
							: 'var(--color-brand-rgb)'
				assert.ok(
					code.includes(
						`rgba(${channels},calc(0.75 * var(--tw-inset-shadow-alpha, 100%)))`
					)
				)
				assert.ok(
					code
						.split('@media')[1]
						.includes(`rgba(${channels},calc(0.5 * var(--tw-shadow-alpha, 100%)))`)
				)
			}
		}
	}
})

test('小程序 HSL、百分比 RGB 和小数亮度 OKLCH 阴影叠加尺寸透明度', async (t) => {
	const classes =
		'shadow-lg/50 shadow-[hsl(120_100%_50%)] inset-shadow-[hsla(120,100%,50%,0.5)] ' +
		'shadow-[rgb(100%_0%_0%)] text-shadow-[oklch(0.7_0.2_40)] dark:shadow-[hsl(120_100%_50%)]/50'
	const page = '<template><view class="' + classes + '" /></template>'
	const fixture = await createFixture(t, { page })
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const local = await plugins.classes.transform(page, fixture.page)
		const applied = await plugins.apply.transform(
			'.box { @apply ' + classes + '; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		for (const { code } of [local, applied]) {
			assert.ok(code.includes('rgba(0,255,0,var(--tw-shadow-alpha, 100%))'))
			assert.ok(code.includes('rgba(0,255,0,calc(0.5 * var(--tw-inset-shadow-alpha, 100%)))'))
			assert.ok(code.includes('rgba(255,0,0,var(--tw-shadow-alpha, 100%))'))
			assert.ok(code.includes('rgba(255,103,40,var(--tw-text-shadow-alpha, 100%))'))
			assert.match(code, /@media[^@]*rgba\(0,255,0,calc\(0\.5 \* var\(--tw-shadow-alpha/)
		}
	}
})

test('小程序保留百分比透明度变量，覆盖背景、文字、外环和阴影的局部、全局与 @apply', async (t) => {
	const classes = [
		'bg-blue-500/(--opacity)',
		'sm:bg-brand/(--opacity)',
		'text-[#123456]/[var(--opacity)]!',
		'ring-red-500/(--opacity)',
		'bg-[rgba(255,0,0,0.5)]/(--opacity)',
		'shadow-lg/(--opacity)',
		'dark:shadow-brand/(--opacity)',
		'sm:inset-shadow-sm/[var(--opacity,35%)]',
		'bg-blue-500/[var(--missing,var(--opacity,30%))]',
		'ring-brand/[calc(var(--opacity)*0.5)]',
		'shadow-lg/[var(--missing,var(--opacity))]',
		'shadow-lg/[calc(var(--opacity)*0.5)]',
		'bg-current/50',
		'shadow-current/50',
		'text-[color:var(--ink)]/25',
		'shadow-[0_2px_5px_#123456]/50'
	]
	const page = '<template><view class="' + classes.join(' ') + '" /></template>'
	const fixture = await createFixture(t, {
		page,
		theme: ':root { --brand: #2563eb; } @theme inline { --color-brand: var(--brand); }'
	})
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	const style = classes
		.map((name, index) => '.c' + index + ' { @apply ' + name + '; }')
		.join('\n')
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const options = { colorVariables: ['--brand'] }
		const local = getPlugins(fixture.entry, options, platform)
		const global = getPlugins(
			fixture.entry,
			{ ...options, componentLocalStyles: false },
			platform
		)
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app)
		const applied = await local.apply.transform(style, id)
		const post = local.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		for (const css of [
			transformed.code.split('<style>')[1].split('</style>')[0],
			app.css,
			applied.code
		]) {
			const output = post.transform(css, id).code
			assert.doesNotMatch(output, /@supports|oklab\(from/)
			assert.match(output, /background-color:\s*rgba\(43,127,255,var\(--opacity\)\)/)
			assert.match(output, /@media[^@]*rgba\(var\(--brand-rgb\),var\(--opacity\)\)/)
			assert.match(output, /color:\s*rgba\(18,52,86,var\(--opacity\)\)\s*!important/)
			assert.match(output, /--tw-ring-color:\s*rgba\(251,44,54,var\(--opacity\)\)/)
			assert.ok(output.includes('rgba(255,0,0,calc(0.5 * var(--opacity)))'))
			assert.ok(output.includes('var(--tw-shadow-color, rgba(0,0,0,var(--opacity)))'))
			assert.ok(
				output.includes('var(--tw-inset-shadow-color, rgba(0,0,0,var(--opacity,35%)))')
			)
			assert.ok(output.includes('var(--tw-shadow-color, rgba(18,52,86,0.5))'))
			assert.ok(output.includes('rgba(43,127,255,var(--missing,var(--opacity,30%)))'))
			assert.ok(output.includes('rgba(var(--brand-rgb),calc(var(--opacity) * 0.5))'))
			assert.ok(output.includes('rgba(0,0,0,var(--missing,var(--opacity)))'))
			assert.ok(output.includes('rgba(0,0,0,calc(var(--opacity) * 0.5))'))
			assert.match(
				output,
				/background-color:\s*currentcolor;\s*background-color:\s*color-mix\(in srgb, currentcolor 50%, transparent\)/
			)
			assert.ok(output.includes('color-mix(in srgb, var(--ink) 25%, transparent)'))
			assert.ok(
				output.includes(
					'color-mix(in srgb, color-mix(in srgb, currentcolor 50%, transparent) var(--tw-shadow-alpha, 100%), transparent)'
				)
			)
			assert.match(
				output,
				/--tw-shadow-color:[^;]*var\(--opacity\)[^;]*var\(--tw-shadow-alpha/
			)
		}
	}
})

test('微信和支付宝的双值间距在运行时按书写方向和变量值展开', async (t) => {
	const classes = 'px-(--pair) py-[var(--missing,4px_10px)] mx-[3px_7px] sm:my-(--pair)'
	const page = '<template><view class="' + classes + '" /></template>'
	const fixture = await createFixture(t, { page })
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const local = await plugins.classes.transform(page, fixture.page)
		const applied = await plugins.apply.transform('.box { @apply ' + classes + '; }', id)
		const post = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		for (const source of [local.code.split('<style>')[1].split('</style>')[0], applied.code]) {
			const css = post.transform(source, id).code
			assert.match(css, /padding-inline:\s*var\(--pair\)/)
			assert.match(css, /padding-block:\s*var\(--missing,4px 10px\)/)
			assert.match(css, /margin-inline:\s*3px 7px/)
			assert.match(css, /@media[^@]*margin-block:\s*var\(--pair\)/)
			if (platform === 'mp-alipay') {
				assert.match(css, /margin-left:\s*3px;\s*margin-right:\s*7px;\s*margin-inline:/)
				assert.match(
					css,
					/padding-left:\s*var\(--pair\);\s*padding-right:\s*var\(--pair\);\s*padding-inline:/
				)
				assert.equal(css.match(/margin-left:/g).length, 1)
				assert.equal(post.transform(css, id).code, css)
			} else assert.doesNotMatch(css, /margin-left:|padding-left:/)
		}
	}
})

test('小程序透明度修饰符保留直接配置的主题通道和 @apply 的颜色回退', async (t) => {
	const classes = 'bg-accent/[var(--opacity,30%)] shadow-accent/50 text-accent/25'
	const page = '<template><view class="' + classes + '" /></template>'
	const fixture = await createFixture(t, {
		page,
		theme: '@theme { --color-accent: #123456; } .skin { --color-accent: #ffffff; }'
	})
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, { colorVariables: ['--color-accent'] }, platform)
		const local = await plugins.classes.transform(page, fixture.page)
		const app = await compileApp(plugins.app, fixture.app)
		assert.match(app.css, /\.skin\s*\{[^}]*--color-accent-rgb: 255,255,255/)
		const applied = await plugins.apply.transform(
			'.box { @apply ' + classes + '; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		for (const { code } of [local, applied]) {
			const channels =
				code === applied.code
					? 'var(--color-accent-rgb, 18,52,86)'
					: 'var(--color-accent-rgb)'
			assert.ok(code.includes('background-color: rgba(' + channels + ',var(--opacity,30%))'))
			assert.ok(
				code.includes(
					'--tw-shadow-color: rgba(' +
						channels +
						',calc(0.5 * var(--tw-shadow-alpha, 100%)))'
				)
			)
			assert.ok(code.includes('color: rgba(' + channels + ',0.25)'))
		}
	}
})

test('小程序保持阴影、外环和多种背景滤镜之间的组合，模板和 @apply 一致', async (t) => {
	const classes =
		'shadow-lg shadow-red-500 ring-2 ring-offset-1 backdrop-blur-sm backdrop-brightness-125'
	const page = '<template><view class="' + classes + '" /></template>'
	const fixture = await createFixture(t, { page })
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const post = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		const local = await plugins.classes.transform(page, fixture.page)
		const applied = await plugins.apply.transform('.box { @apply ' + classes + '; }', id)
		for (const [source, count] of [
			[local.code.match(/<style>([\s\S]*?)<\/style>/)[1], 2],
			[applied.code, 1]
		]) {
			const css = post.transform(source, id).code
			assert.match(css, /var\(--tw-shadow-color, rgba\(0,0,0,0\.1\)\)/)
			assert.match(css, /var\(--tw-ring-offset-width, 0px\)/)
			assert.match(css, /var\(--tw-ring-offset-color, #fff\)/)
			const shadows = []
			postcss.parse(css).walkDecls('box-shadow', (decl) => shadows.push(decl.value))
			assert.equal(shadows.length, count)
			for (const value of shadows) {
				assert.deepEqual(postcss.list.comma(value), [
					'var(--tw-inset-shadow, 0 0 #0000)',
					'var(--tw-inset-ring-shadow, 0 0 #0000)',
					'var(--tw-ring-offset-shadow, 0 0 #0000)',
					'var(--tw-ring-shadow, 0 0 #0000)',
					'var(--tw-shadow, 0 0 #0000)'
				])
			}
			assert.match(
				css,
				/backdrop-filter:\s*var\(--tw-backdrop-blur, \) var\(--tw-backdrop-brightness, \)/
			)
		}
	}
})

test('App Vapor 5.41 的局部和全局断点保留比例宽度、自定义断点和组合条件', async (t) => {
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.41', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const page =
		'<template><view class="w-1/2 sm:w-1/3 md:w-1/4 lg:grid sm:max-md:flex container motion-reduce:hidden" /></template>'
	const fixture = await createFixture(t, { page, theme: '@theme { --breakpoint-lg: 960px; }' })
	const local = getPlugins(fixture.entry, {}, 'app-android')
	const global = getPlugins(fixture.entry, { componentLocalStyles: false }, 'app-android')
	const transformed = await local.classes.transform(page, fixture.page)
	const app = await compileApp(global.app, fixture.app, fixture.directory)
	for (const css of [transformed.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1], app.css]) {
		const rules = new Map()
		postcss.parse(css).walkRules((rule) => {
			if (rule.selector === '.container') return
			rules.set(rule.selector, [rule.parent.params, rule.first.value])
		})
		assert.deepEqual(rules.get('.sm-w-1-3'), ['(width >= 640px)', '33.333333%'])
		assert.deepEqual(rules.get('.md-w-1-4'), ['(width >= 768px)', '25%'])
		assert.deepEqual(rules.get('.lg-grid'), ['(width >= 960px)', 'grid'])
		assert.match(
			css,
			/@media\s*\(width >= 640px\)\s*\{[^@]*@media\s*\(width < 768px\)\s*\{\s*\.sm-max-md-flex/
		)
		assert.match(
			css,
			/@media\s*\(width >= 640px\)\s*\{\s*\.container\s*\{\s*max-width:\s*640px/
		)
		assert.doesNotMatch(css, /prefers-reduced-motion|motion-reduce-hidden/)
	}
})

test('Web 和小程序单独 @apply 断点或暗色变体不丢失媒体条件和声明', async (t) => {
	const fixture = await createFixture(t, { theme: '@theme inline { --spacing: 1px; }' })
	for (const platform of ['web', 'mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const { code } = await plugins.apply.transform(
			'.wide { @apply sm:p-8; } .night { @apply dark:p-7; } .mixed { @apply p-2 sm:p-9; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		assert.doesNotMatch(code, /@apply|--tw-apply-anchor/)
		const values = []
		postcss.parse(code).walkDecls('padding', (decl) => {
			const nested = platform === 'web' && decl.parent.name === 'media'
			const rule = nested ? decl.parent.parent : decl.parent
			const media = nested ? decl.parent : rule.parent
			values.push([rule.selector, media.params, decl.value])
		})
		const padding = (n) => (platform === 'web' ? 'calc(1px * ' + n + ')' : n + 'px')
		assert.deepEqual(
			values,
			[
				['.wide', '(width >= 40rem)', padding(8)],
				['.night', '(prefers-color-scheme: dark)', padding(7)],
				['.mixed', undefined, padding(2)],
				['.mixed', '(width >= 40rem)', padding(9)]
			],
			platform
		)
	}
})

test('小程序开发构建不依赖压缩器展开 container 和 @apply 内的媒体查询', async (t) => {
	const page = '<template><view class="container" /></template>'
	const fixture = await createFixture(t, { page })
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const local = getPlugins(fixture.entry, {}, platform)
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app, fixture.directory)
		const applied = await local.apply.transform(
			'.box { width: 10px; @apply sm:dark:w-1/2; width: 15px; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		for (const css of [transformed.code.match(/<style>([\s\S]*?)<\/style>/)[1], app.css]) {
			assert.match(
				css,
				/@media \(width >= 40rem\)\s*\{\s*\.container\s*\{\s*max-width: 40rem/
			)
			postcss.parse(css).walkAtRules('media', (media) => {
				assert.notEqual(media.parent.type, 'rule')
			})
		}
		const root = postcss.parse(applied.code)
		assert.equal(root.first.first.value, '10px')
		assert.equal(root.last.first.value, '15px')
		const outer = root.nodes[1]
		assert.equal(outer.params, '(width >= 40rem)')
		assert.equal(outer.first.params, '(prefers-color-scheme: dark)')
		assert.equal(outer.first.first.selector, '.box')
		assert.equal(outer.first.first.first.value, '50%')
	}
})

test('旧版 App 将 @apply 暗色查询移到选择器外，继续过滤宽度断点', async (t) => {
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.39', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const fixture = await createFixture(t, { theme: '@theme inline { --spacing: 1px; }' })
	const { apply } = getPlugins(fixture.entry, {}, 'app-android')
	const { code } = await apply.transform(
		'.night { @apply dark:p-7; } .wide { @apply sm:p-8; }',
		fixture.page + '?vue&type=style&index=0&lang.css'
	)
	assert.match(code, /@media \(prefers-color-scheme: dark\)\s*\{\s*\.night\s*\{\s*padding:\s*7px/)
	assert.doesNotMatch(code, /width >=|8px|--tw-apply-anchor/)
})

test('局部规则沿用 Tailwind 覆盖顺序，媒体条件完整保留', async (t) => {
	for (const platform of ['web', 'mp-weixin', 'mp-alipay', 'app-android']) {
		const fixture = await createFixture(t, {
			page: '<template><view class="p-8 p-4 sm:p-4 dark:p-8" /></template>'
		})
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const expected = await compileApp(global.app, fixture.app, fixture.directory)
		const plugins = getPlugins(fixture.entry, {}, platform)
		const app = await compileApp(plugins.app, fixture.app, fixture.directory)
		const page = await plugins.classes.transform(
			await readFile(fixture.page, 'utf8'),
			fixture.page
		)
		const style = page.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1]
		const compiled = (await plugins.apply.transform(
			style,
			`${fixture.page}?vue&type=style&index=0&lang.css`
		)) ?? { code: style }
		const names = (css) => {
			const result = []
			postcss.parse(css).walkRules((node) => {
				if (/^\.(?:p-[48]|sm-p-4|dark-p-8)$/.test(node.selector)) result.push(node.selector)
			})
			return result
		}
		assert.deepEqual(names(compiled.code), names(expected.css), platform)
		assert.doesNotMatch(app.css, /\.p-[48]\s*\{/, platform)
		if (!platform.startsWith('app')) {
			assert.match(compiled.code, /@media[^}]*\.sm-p-4\s*\{[^}]*padding:/, platform)
			assert.match(compiled.code, /@media[^}]*\.dark-p-8\s*\{[^}]*padding:/, platform)
		}
	}
})

test('仅 @apply 不生成独立 utility，局部、全局和嵌套 inline 按实际使用保留', async (t) => {
	const fixture = await createFixture(t, {
		inline: '@source inline("p-{4,{8,12}} m-{2..10..2} max-w-102");',
		page: `<template><view class="p-8 m-6 m-7 max-w-101" /></template><style>.box { @apply max-w-100 max-w-101 max-w-102; }</style>`
	})
	await writeFile(join(fixture.directory, 'global.ts'), "const value = 'max-w-102'")
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(app.css, /\.max-w-100\b|\.max-w-101\b|\.m-7\b/)
	for (const name of ['p-4', 'p-8', 'p-12', 'm-6', 'max-w-102'])
		assert.ok(app.css.includes(`.${name} `), name)
	const page = await plugins.classes.transform(await readFile(fixture.page, 'utf8'), fixture.page)
	assert.match(page.code, /\.max-w-101\s*\{[^}]*max-width:/)
	assert.doesNotMatch(page.code, /\.max-w-100\s*\{/)
	const globalPlugins = getPlugins(fixture.entry, { componentLocalStyles: false })
	const global = await compileApp(globalPlugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(global.css, /\.max-w-100\b/)
	assert.match(global.css, /\.max-w-101\b/)
})

test('配置入口后跨文件自定义类与转换后的工具类重名时报告两个原名', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="w-50-percent" /></template>'
	})
	await writeFile(
		join(fixture.directory, 'Card.uvue'),
		'<template><view class="w-[50%]" /></template>'
	)
	for (const componentLocalStyles of [true, false]) {
		const plugins = getPlugins(fixture.entry, { componentLocalStyles })
		await assert.rejects(
			compileApp(plugins.app, fixture.app, fixture.directory),
			/类名碰撞.*w-\[50%\].*w-50-percent/
		)
	}
})

test('关闭局部样式仍检测不同 utility 的安全类名碰撞', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="bg-[url(a/b.png)] bg-[url(a-b.png)]" /></template>'
	})
	for (const componentLocalStyles of [true, false]) {
		const plugins = getPlugins(fixture.entry, { componentLocalStyles })
		await assert.rejects(compileApp(plugins.app, fixture.app, fixture.directory), /类名碰撞/)
	}
})

test('自定义 dark 选择器完整局部化，不把条件选择器 dark 当作 utility', async (t) => {
	const fixture = await createFixture(t, {
		theme: '@custom-variant dark (&:where(.dark, .dark *));',
		page: '<template><view class="dark dark:p-8" /></template>'
	})
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const page = await plugins.classes.transform(await readFile(fixture.page, 'utf8'), fixture.page)
	assert.match(page.code, /\.dark-p-8:where\(\.dark, \.dark \*\)\s*\{[^}]*padding:/)
	assert.doesNotMatch(page.code, /\.dark\s*\{/)
	assert.doesNotMatch(app.css, /\.dark-p-8/)
})

test('小程序将自定义 dark 变体展开为当前节点和祖先两种条件，局部、全局和 @apply 一致', async (t) => {
	const page = '<template><view class="dark dark:p-8 sm:dark:p-6" /></template>'
	const fixture = await createFixture(t, {
		page,
		theme: `@custom-variant dark (&:where(.dark, .dark *));
		@theme inline { --spacing: 1px; --color-brand: var(--brand); }
		:root { --brand: #2563eb; }`
	})
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const local = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, platform)
		const global = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const post = local.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		const transformed = await local.classes.transform(page, fixture.page)
		const app = await compileApp(global.app, fixture.app, fixture.directory)
		const applied = await local.apply.transform(
			'.one { @apply dark:p-8; } .two, .three { @apply p-1 sm:dark:p-6 dark:sm:bg-brand/50; }',
			id
		)
		assert.doesNotMatch((await compileApp(local.app, fixture.app)).css, /dark-p-[68]/)
		for (const css of [
			transformed.code.split('<style>')[1].split('</style>')[0],
			app.css,
			applied.code
		]) {
			assert.doesNotMatch(css, /:where|&|@supports|color-mix/)
			const expected =
				css === applied.code ? ['.one', '.two', '.three'] : ['.dark-p-8', '.sm-dark-p-6']
			for (const output of [css, post.transform(css, id).code]) {
				const rules = new Map()
				postcss.parse(output).walkRules((rule) => {
					for (const selector of rule.selectors) rules.set(selector, rule)
				})
				for (const [index, name] of expected.entries()) {
					for (const selector of [name + '.dark', '.dark ' + name]) {
						const rule = rules.get(selector)
						assert.ok(rule, selector)
						if (index === 0) assert.match(rule.toString(), /padding:\s*8px/)
						else assert.equal(rule.parent.params, '(width >= 40rem)')
					}
				}
			}
		}
		assert.match(applied.code, /padding:\s*1px/)
		assert.match(applied.code, /padding:\s*6px/)
		assert.match(applied.code, /rgba\(var\(--brand-rgb\),0\.5\)/)
	}
})

test('原生严格模式下 @apply 过滤未支持的嵌套变体，保留相邻基础声明', async (t) => {
	const fixture = await createFixture(t, {
		theme: '@custom-variant dark (&:where(.dark, .dark *)); @theme inline { --spacing: 1px; }'
	})
	for (const platform of ['mp-weixin', 'mp-alipay', 'app-android']) {
		const plugins = getPlugins(fixture.entry, { allowDarkVariantSelectors: false }, platform)
		const { code } = await plugins.apply.transform(
			'.box { @apply p-2 hover:p-5 dark:p-7 sm:focus:p-9; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		assert.match(code, /padding:\s*2px/)
		assert.doesNotMatch(code, /&|@media|:where|[579]px/)
	}
})

test('App 保留 sm:dark: 媒体查询中的半透明命名色，仅对过滤的暗色选择器告警', async (t) => {
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.41', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const warn = t.mock.method(console, 'warn', () => {})
	const page = '<template><view class="sm:dark:bg-[red]/50" /></template>'
	const fixture = await createFixture(t, { page })
	const plugins = getPlugins(fixture.entry, {}, 'app-android')
	const local = await plugins.classes.transform(page, fixture.page)
	const applied = await plugins.apply.transform(
		'.box { @apply sm:dark:bg-[red]/50; }',
		fixture.page + '?vue&type=style&index=0&lang.css'
	)
	for (const { code } of [local, applied]) {
		assert.match(code, /@media \(width >= 640px\)\s*\{\s*@media \(prefers-color-scheme: dark\)/)
		assert.match(code, /background-color:\s*rgba\(255,0,0,0\.5\)/)
	}
	assert.equal(warn.mock.callCount(), 0)

	const custom = await createFixture(t, {
		page,
		theme: '@custom-variant dark (&:where(.dark, .dark *));'
	})
	const app = getPlugins(custom.entry, { componentLocalStyles: false }, 'app-android')
	const { css } = await compileApp(app.app, custom.app, custom.directory)
	assert.doesNotMatch(css, /sm-dark-bg-red-50|:where\(\.dark/)
	assert.equal(warn.mock.callCount(), 1)
	assert.match(warn.mock.calls[0].arguments[1], /dark: rules were removed/)
})

async function createFixture(t, options = {}) {
	const directory = await realpath(await mkdtemp(join(tmpdir(), 'tailwind-local-styles-')))
	t.after(() => rm(directory, { recursive: true, force: true }))
	const entry = join(directory, 'tailwind.css')
	const app = join(directory, 'App.uvue')
	const page = join(directory, 'page.uvue')
	const customCss = join(directory, 'custom.css')
	const tailwind = require.resolve('tailwindcss/index.css').replace(/\\/g, '/')
	if (options.customCss) {
		await writeFile(customCss, '.skin-green { --skin-color: #00aa88; }')
	}
	await writeFile(
		entry,
		`@import ${JSON.stringify(tailwind)} source(none);\n${options.customCss ? "@import './custom.css';" : ''}\n${options.theme ?? ''}\n${options.inline ?? ''}\n${options.sources ?? "@source './**/*.{uvue,ts,uts}';"}`
	)
	await writeFile(app, options.app ?? '<template><view /></template>')
	await writeFile(page, options.page ?? '<template><view class="bg-red-500" /></template>')
	return { directory, entry, app, page }
}

function getPlugins(entry, options = {}, platform = 'web') {
	const previousPlatform = process.env.UNI_PLATFORM
	process.env.UNI_PLATFORM = platform
	let plugins
	try {
		plugins = uniAppXTailwind({ entry, ...options })
	} finally {
		if (previousPlatform == null) delete process.env.UNI_PLATFORM
		else process.env.UNI_PLATFORM = previousPlatform
	}
	return {
		all: plugins,
		classes: plugins.find((plugin) => plugin.name === 'uniappx-tailwind-important-class'),
		app: plugins.find((plugin) => plugin.name === 'uniappx-tailwind-app-style'),
		apply: plugins.find((plugin) => plugin.name === 'uniappx-tailwind-apply-fallback')
	}
}

async function compileApp(plugin, appFile, directory) {
	const id = `${appFile}?vue&type=style&index=0&lang.css`
	const result = await plugin.transform.call(
		{ addWatchFile() {} },
		"@import './tailwind.css';",
		id
	)
	return { css: result.code, id, directory }
}

test('自定义属性候选按文件局部生成，公共手写 CSS 与 inline 保留全局', async (t) => {
	const fixture = await createFixture(t, {
		inline: '@source inline("bg-blue-500");',
		page: `<template>
			<view class="bg-red-500" hover-class="bg-blue-500" customClass="p-4" paletteClass="m-4" data-class="text-green-500" />
			<app-input :pt="{ root: 'border-[#000000]' }" />
			<x-special tone="border-[#000000]" />
			<view :class="skinName" />
			<view :unknown-class="'text-yellow-500'" />
		</template>
		<script setup>const skinName = 'skin-green'</script>
		<style scoped>.local { @apply items-center; }</style>`,
		customCss: true
	})
	const plugins = getPlugins(fixture.entry, {
		customAttributes: {
			'*': ['customClass', /Class$/, 'pt'],
			'x-special': ['tone'],
			'view': ['data-class']
		}
	})
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const transformed = (await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)) ?? { code: await readFile(fixture.page, 'utf8') }

	assert.doesNotMatch(app.css, /\.bg-red-500\b/)
	assert.match(app.css, /\.bg-blue-500\b/)
	assert.doesNotMatch(app.css, /\.p-4\b/)
	assert.doesNotMatch(app.css, /\.m-4\b/)
	assert.doesNotMatch(app.css, /\.text-green-500\b/)
	assert.doesNotMatch(app.css, /\.border-000000\b/)
	assert.doesNotMatch(app.css, /\.text-yellow-500\b/)
	assert.match(app.css, /\.skin-green\s*\{\s*--skin-color: #00aa88/)
	assert.match(transformed.code, /class="bg-red-500"/)
	assert.match(transformed.code, /hover-class="bg-blue-500"/)
	assert.match(transformed.code, /customClass="p-4"/)
	assert.match(transformed.code, /paletteClass="m-4"/)
	assert.match(transformed.code, /data-class="text-green-500"/)
	assert.match(transformed.code, /:pt="\{ root: 'border-000000' \}"/)
	assert.match(transformed.code, /tone="border-000000"/)
	assert.doesNotMatch(transformed.code, /tu-[a-f0-9]{16}/)
	assert.match(transformed.code, /:unknown-class="'text-yellow-500'"/)
	assert.match(transformed.code, /:class="__twClass\(skinName\)"/)
	assert.doesNotMatch(transformed.code, /\.skin-green\s*\{/)
	assert.equal([...transformed.code.matchAll(/<style\b/g)].length, 1)
	assert.match(
		transformed.code,
		/<style scoped>\.local \{ @apply items-center; \}[\s\S]*Tailwind 局部工具类/
	)
	const localStyle = [...transformed.code.matchAll(/<style scoped>([\s\S]*?)<\/style>/g)].at(
		-1
	)?.[1]
	assert.ok(localStyle)
	assert.match(localStyle, /\.border-000000\s*\{[^}]*border-color: #000000/)
	assert.match(localStyle, /\.bg-blue-500\s*\{[^}]*background-color:/)
	assert.equal([...localStyle.matchAll(/@apply items-center/g)].length, 1)
	const styleId = `${fixture.page}?vue&type=style&index=1&lang.css`
	const reference = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-reference')
	const referenced = reference.transform(localStyle, styleId)
	const compiledStyle = (await plugins.apply.transform(
		referenced?.code ?? localStyle,
		styleId
	)) ?? { code: localStyle }
	assert.match(compiledStyle.code, /\.bg-red-500\s*\{[^}]*background-color: var\(/)
	assert.match(compiledStyle.code, /\.border-000000\s*\{[^}]*border-color: #000000/)
})

test('PT 与普通 class 共享变量时局部生成，保持重要号', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view :class="iconClass" /><app-button :pt="{ icon: iconClass }" /></template>
		<script setup>const iconClass = 'text-2xl!'</script>`
	})
	const plugins = getPlugins(fixture.entry, { customAttributes: { '*': ['pt'] } })
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(app.css, /\.text-2xl-important\b/)
	const transformed = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)
	const style = transformed.code.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1]
	const compiled = (await plugins.apply.transform(
		style,
		`${fixture.page}?vue&type=style&index=0&lang.css`
	)) ?? { code: style }
	assert.match(compiled.code, /\.text-2xl-important\s*\{[^}]*font-size:[^;]*!important/)
})

test('主包、分包页面与组件采用相同的局部 PT 规则', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><app-button :pt="{ loading: 'mr-8', text: 'font-bold' }" /></template>`
	})
	const component = join(fixture.directory, 'component.uvue')
	await writeFile(component, `<template><app-button :pt="{ icon: 'text-2xl!' }" /></template>`)
	const pagesFile = join(fixture.directory, 'pages.json')
	for (const routes of [
		'{ "pages": [{ "path": "page" }] }',
		`{ // 分包路径以项目目录为基准
			"pages": [],
			"subPackages": [{ "root": ".", "pages": [{ "path": "page", }], }],
		}`
	]) {
		await writeFile(pagesFile, routes)
		const plugins = getPlugins(fixture.entry, { customAttributes: { '*': ['pt'] } })
		const app = await compileApp(plugins.app, fixture.app, fixture.directory)
		assert.doesNotMatch(app.css, /\.mr-8\b/)
		assert.doesNotMatch(app.css, /\.text-2xl-important\b/)
		const page = await plugins.classes.transform(
			await readFile(fixture.page, 'utf8'),
			fixture.page
		)
		assert.match(page.code, /\.mr-8\s*\{[^}]*margin-right:/)
		assert.match(page.code, /\.font-bold\s*\{[^}]*font-weight:/)
	}
})

test('路由变化不再改变同一 SFC 的工具类归属', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><app-button :pt="{ loading: 'mr-8' }" /></template>`
	})
	const pagesFile = join(fixture.directory, 'pages.json')
	await writeFile(pagesFile, '{ "pages": [] }')
	const plugins = getPlugins(fixture.entry, { customAttributes: { '*': ['pt'] } })
	assert.doesNotMatch(
		(await compileApp(plugins.app, fixture.app, fixture.directory)).css,
		/\.mr-8\b/
	)
	const styleModule = { id: `${fixture.page}?vue&type=style&index=0&lang.css` }
	for (const registered of [true, false]) {
		await writeFile(pagesFile, JSON.stringify({ pages: registered ? [{ path: 'page' }] : [] }))
		const invalidated = []
		const updated = await plugins.app.handleHotUpdate({
			file: pagesFile,
			modules: [],
			server: {
				moduleGraph: {
					idToModuleMap: new Map([[styleModule.id, styleModule]]),
					invalidateModule(module) {
						invalidated.push(module)
					}
				}
			}
		})
		assert.equal(updated, undefined)
		assert.deepEqual(invalidated, [])
		const app = await compileApp(plugins.app, fixture.app, fixture.directory)
		assert.doesNotMatch(app.css, /\.mr-8\b/)
	}
})

test('Web 页面归属使用 Vite root，支持真实分包和同类名的页面、组件共用', async (t) => {
	const fixture = await createFixture(t)
	await mkdir(join(fixture.directory, 'feature'))
	await mkdir(join(fixture.directory, 'styles'))
	const entry = join(fixture.directory, 'styles/tailwind.css')
	await writeFile(entry, `@import '../tailwind.css';`)
	await writeFile(
		join(fixture.directory, 'pages.json'),
		'{ "pages": [], "subpackages": [{ "root": "feature", "pages": [{ "path": "index" }] }] }'
	)
	const page = join(fixture.directory, 'feature/index.uvue')
	const component = join(fixture.directory, 'feature/widget.uvue')
	const source = `<template><app-button :pt="{ loading: 'mr-8' }" /></template>`
	await writeFile(page, source)
	await writeFile(component, source)
	const plugins = getPlugins(entry, { customAttributes: { '*': ['pt'] } })
	plugins.app.configResolved({ root: fixture.directory, build: { outDir: 'dist' } })
	const app = await plugins.app.transform(
		"@import './styles/tailwind.css';",
		`${fixture.app}?vue&type=style&index=0&lang.css`
	)
	assert.doesNotMatch(app.code, /\.mr-8\b/)
	assert.match(
		(await plugins.classes.transform(source, page)).code,
		/\.mr-8\s*\{[^}]*margin-right:/
	)
	assert.match(
		(await plugins.classes.transform(source, component)).code,
		/\.mr-8\s*\{[^}]*margin-right:/
	)
})

test('Web HMR 在普通 class 与 PT 间切换时保持局部归属', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="text-2xl!" /></template>'
	})
	const plugins = getPlugins(fixture.entry, { customAttributes: { '*': ['pt'] } })
	for (const external of [false, true, false]) {
		await writeFile(
			fixture.page,
			external
				? `<template><app-button :pt="{ icon: 'text-2xl!' }" /></template>`
				: '<template><view class="text-2xl!" /></template>'
		)
		plugins.app.watchChange(fixture.page)
		const app = await compileApp(plugins.app, fixture.app, fixture.directory)
		assert.doesNotMatch(app.css, /\.text-2xl-important\s*\{/)
	}
})

test('App 明确使用的候选保留全局，未引用脚本不引入隐式全局', async (t) => {
	const fixture = await createFixture(t, {
		app: '<template><view class="text-red-500" /></template>',
		page: '<template><view class="text-red-500 p-4" /></template>'
	})
	await writeFile(join(fixture.directory, 'shared.ts'), 'const shared = "p-4"')
	await writeFile(join(fixture.directory, 'shared.uts'), 'const shared = "p-4"')
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const transformed = (await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)) ?? { code: await readFile(fixture.page, 'utf8') }

	assert.match(app.css, /\.text-red-500\b/)
	assert.doesNotMatch(app.css, /\.p-4\b/)
	assert.match(transformed.code, /class="text-red-500 p-4"/)
	assert.match(transformed.code, /\.text-red-500\s*\{[^}]*color:/)
	assert.match(transformed.code, /\.p-4\s*\{[^}]*padding:/)
})

test('App 的 PT 局部工具类复用全局主题变量，主题 oklch 转换为 rgb', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><app-slider :pt="{ track: 'bg-neutral-600' }" /></template>`
	})
	await writeFile(join(fixture.directory, 'pages.json'), '{ "pages": [{ "path": "page" }] }')
	const plugins = getPlugins(fixture.entry, { customAttributes: { '*': ['pt'] } }, 'app-android')
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(app.css, /--color-neutral-600:\s*rgb\(82,82,82\)/)
	const source = await readFile(fixture.page, 'utf8')
	const transformed = await plugins.classes.transform(source, fixture.page)
	const localStyle = transformed.code.match(/<style>([\s\S]*?)<\/style>/)?.[1]
	assert.ok(localStyle)
	const styleId = `${fixture.page}?vue&type=style&index=0&lang.css`
	const reference = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-reference')
	const referenced = reference.transform(localStyle, styleId)
	const compiledStyle = (await plugins.apply.transform(
		referenced?.code ?? localStyle,
		styleId
	)) ?? { code: localStyle }

	assert.match(
		compiledStyle.code,
		/\.bg-neutral-600\s*\{[^}]*background-color:\s*var\(--color-neutral-600\)/
	)
	assert.doesNotMatch(compiledStyle.code, /oklch/)
})

test('main.ts 全局配置通过公共 inline 显式声明', async (t) => {
	const fixture = await createFixture(t, {
		sources: "@source './App.uvue';\n@source './main.ts';\n@source './page.uvue';"
	})
	await writeFile(
		join(fixture.directory, 'main.ts'),
		"const props = { root: 'mt-12 mx-12 mb-20' }"
	)
	const plugins = getPlugins(fixture.entry)
	const before = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(before.css, /\.(?:mt-12|mx-12|mb-20)\b/)
	await writeFile(
		fixture.entry,
		(await readFile(fixture.entry, 'utf8')) + '\n@source inline("mt-12 mx-12 mb-20");'
	)
	plugins.app.watchChange(fixture.entry)
	const after = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(after.css, /\.mt-12\b/)
	assert.match(after.css, /\.mx-12\b/)
	assert.match(after.css, /\.mb-20\b/)
})

test('@apply 和模板共用当前平台的主题，跳过未启用的嵌套导入并监听生效文件', async (t) => {
	const fixture = await createFixture(t, {
		theme: "@import './platform.css';",
		page: '<template><view class="p-8" /></template>'
	})
	const platform = join(fixture.directory, 'platform.css')
	await writeFile(
		platform,
		[
			'/* #ifdef APP */',
			"@import './app.css';",
			'/* #endif */',
			'/* #ifdef WEB */',
			'@theme inline { --spacing: 3px; }',
			'/* #endif */',
			'/* #ifdef MP */',
			"@import './missing.css';",
			'/* #endif */'
		].join('\n')
	)
	const app = join(fixture.directory, 'app.css')
	await writeFile(app, '@theme inline { --spacing: 2px; }')
	for (const target of ['app-android', 'web']) {
		const plugins = getPlugins(fixture.entry, {}, target)
		const watched = new Set()
		const compile = async () =>
			(
				await plugins.apply.transform.call(
					{ addWatchFile: (file) => watched.add(file) },
					'.box { @apply p-8; }',
					fixture.page + '?vue&type=style&index=0&lang.css'
				)
			).code
		const applied = await compile()
		const local = await plugins.classes.transform(
			await readFile(fixture.page, 'utf8'),
			fixture.page
		)
		for (const css of [applied, local.code])
			assert.match(css, target === 'web' ? /calc\(3px \* 8\)/ : /padding:\s*16px/)
		assert.ok(watched.has(platform))
		assert.equal(watched.has(app), target === 'app-android')
		if (target === 'app-android') {
			await writeFile(app, '@theme inline { --spacing: 4px; }')
			plugins.app.watchChange(app)
			assert.match(await compile(), /padding:\s*32px/)
		}
	}
})

test('分层导入的主题按平台过滤，模板和 @apply 都监听该文件', async (t) => {
	const page = '<template><view class="w-lab bg-lab" /></template>'
	const fixture = await createFixture(t, { page, theme: "@import './colors.css' layer(theme);" })
	const colors = join(fixture.directory, 'colors.css')
	const source = `/* #ifndef WEB */
	@theme inline { --spacing-lab: 48px; --color-lab: #123456; }
	/* #endif */
	/* #ifdef WEB */
	@theme inline { --spacing-lab: 3rem; --color-lab: #fedcba; }
	/* #endif */`
	for (const platform of ['app-android', 'mp-weixin', 'web']) {
		await writeFile(colors, source)
		const plugins = getPlugins(fixture.entry, {}, platform)
		const watched = new Set()
		const compile = async () => [
			(await plugins.classes.transform(page, fixture.page)).code,
			(
				await plugins.apply.transform.call(
					{ addWatchFile: (file) => watched.add(file) },
					'.lab { @apply w-lab bg-lab; }',
					fixture.page + '?vue&type=style&index=0&lang.css'
				)
			).code
		]
		for (const css of await compile()) {
			assert.match(css, platform === 'web' ? /width:\s*3rem/ : /width:\s*48px/)
			assert.match(css, platform === 'web' ? /#fedcba/ : /#123456/)
		}
		assert.ok(watched.has(colors))
		await writeFile(colors, source.replace('48px', '60px'))
		plugins.app.watchChange(colors)
		for (const css of await compile())
			assert.match(css, platform === 'web' ? /width:\s*3rem/ : /width:\s*60px/)
	}
})

test('子目录页面 @apply 按条件编译入口所在目录解析 @config', async (t) => {
	const fixture = await createFixture(t, {
		theme: "/* #ifdef APP */\n@config './theme.cjs';\n/* #endif */"
	})
	await writeFile(
		join(fixture.directory, 'theme.cjs'),
		"module.exports = { theme: { extend: { colors: { highlight: '#abcdef' } } } }"
	)
	const plugins = getPlugins(fixture.entry, {}, 'app-android')
	const id = join(fixture.directory, 'pages', 'nested.uvue') + '?vue&type=style&index=0&lang.css'
	const applied = await plugins.apply.transform('.box { @apply bg-highlight; }', id)
	assert.match(applied.code, /background-color:\s*#abcdef/)
})

test('App 从入口的百分比和双值变量生成各皮肤可用的原生值，保留原声明', async (t) => {
	const page = `<template><view class="px-(--pair) bg-blue-500/(--alpha)" /></template>
		<style>.a { @apply py-(--pad) text-brand/(--opacity); }</style>`
	const fixture = await createFixture(t, {
		page,
		theme: `@theme inline { --color-brand: var(--brand); }
			:root { --brand: #2563eb; --pair: 4px 10px; --pad: 6px 8px; --alpha: 30%; --opacity: 35%; --unused: 80%; }
			.skin { --pair: 0 12px; --pad: 3px 1px; --alpha: 75%; --opacity: 60%; }`
	})
	for (const platform of ['app-android', 'app-ios', 'app-harmony']) {
		const plugins = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, platform)
		const { css } = await compileApp(plugins.app, fixture.app)
		const local = await plugins.classes.transform(page, fixture.page)
		const applied = await plugins.apply.transform(
			'.a { @apply py-(--pad) text-brand/(--opacity); }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		assert.match(css, /--pair:\s*4px 10px/)
		assert.match(css, /--alpha:\s*30%/)
		assert.match(css, /--tw-alpha-alpha:\s*0\.3;/)
		assert.match(css, /\.skin\s*\{[^}]*--tw-alpha-opacity:\s*0\.6;/)
		assert.match(css, /--tw-start-pair:\s*4px;/)
		assert.match(css, /\.skin\s*\{[^}]*--tw-end-pair:\s*12px;/)
		assert.doesNotMatch(css, /--tw-alpha-unused/)
		assert.match(local.code, /padding-left:\s*var\(--tw-start-pair\)/)
		assert.match(local.code, /padding-right:\s*var\(--tw-end-pair\)/)
		assert.match(local.code, /rgba\(43,127,255,var\(--tw-alpha-alpha\)\)/)
		assert.match(applied.code, /padding-top:\s*var\(--tw-start-pad\)/)
		assert.match(applied.code, /padding-bottom:\s*var\(--tw-end-pad\)/)
		assert.match(applied.code, /rgba\(var\(--brand-rgb\),var\(--tw-alpha-opacity\)\)/)
	}
})

test('App 模板与 @apply 的颜色别名使用各皮肤的实际通道，支持仅 @apply 和媒体变体', async (t) => {
	const fixture = await createFixture(t, {
		theme: `@theme { --color-linked: var(--brand); --color-solo: var(--brand); }
			:root { --brand: #2563eb; --other: #00aa33; }
			.orange { --color-linked: #ffaa00; --color-solo: #ffaa00; }
			.green { --color-linked: var(--other); }
			.red { --brand: #ff0000; }`,
		page: '<template><view class="bg-linked/50 dark:text-linked/25" /></template>'
	})
	for (const platform of ['app-android', 'app-ios', 'app-harmony']) {
		const plugins = getPlugins(
			fixture.entry,
			{ colorVariables: ['--brand', '--other'] },
			platform
		)
		const applied = await plugins.apply.transform(
			'.box { @apply bg-linked/50 dark:text-linked/25; } .solo { @apply bg-solo/50; }',
			fixture.page + '?vue&type=style&index=0&lang.css'
		)
		const local = await plugins.classes.transform(
			await readFile(fixture.page, 'utf8'),
			fixture.page
		)
		const app = await compileApp(plugins.app, fixture.app)
		for (const { code } of [local, applied]) {
			assert.match(code, /rgba\(var\(--color-linked-rgb\),0\.5\)/)
			assert.match(code, /@media[^}]+rgba\(var\(--color-linked-rgb\),0\.25\)/)
			assert.doesNotMatch(code, /var\(--brand-rgb\)/)
		}
		assert.match(applied.code, /rgba\(var\(--color-solo-rgb\),0\.5\)/)
		assert.match(app.css, /--color-linked-rgb:\s*37,99,235/)
		assert.match(app.css, /--color-solo-rgb:\s*37,99,235/)
		assert.match(app.css, /\.orange\s*\{[^}]*--color-solo-rgb:\s*255,170,0/)
		assert.match(app.css, /\.green\s*\{[^}]*--color-linked-rgb:\s*0,170,51/)
		assert.match(app.css, /\.red\s*\{[^}]*--color-linked-rgb:\s*255,0,0/)
		assert.doesNotMatch(app.css, /--color-(?:linked|solo)(?:-rgb)?:\s*var\(/)
	}
})

test('App 的 @apply 颜色别名在没有模板同名类时也能引用已选变量通道', async (t) => {
	const fixture = await createFixture(t, {
		theme: ':root { --brand: #112233; } @theme { --color-brand: var(--brand); }',
		page: '<template><view class="box" /></template><style>.box { @apply bg-brand/50; }</style>'
	})
	const plugins = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, 'app-android')
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(app.css, /--brand-rgb:\s*17,34,51/)
	const applied = await plugins.apply.transform(
		'.box { @apply bg-brand/50; }',
		fixture.page + '?vue&type=style&index=0&lang.css'
	)
	assert.match(applied.code, /rgba\(var\(--brand-rgb\),0\.5\)/)
	assert.doesNotMatch(applied.code, /color-mix|var\(--color-brand,\s*var\(/)
})

test('App 和小程序在断点和暗色变体中保留模板与 @apply 的颜色透明度', async (t) => {
	const previous = process.env
	process.env = { ...previous, UNI_COMPILER_VERSION: '5.41', UNI_APP_X_DOM2: 'true' }
	t.after(() => {
		process.env = previous
	})
	const classes = 'bg-brand/50 sm:bg-brand/75 dark:bg-brand/25'
	const page = '<template><view class="' + classes + '" /></template>'
	for (const theme of ['@theme', '@theme inline']) {
		const fixture = await createFixture(t, {
			page,
			theme: ':root { --brand: #2563eb; } ' + theme + ' { --color-brand: var(--brand); }'
		})
		for (const platform of ['app-android', 'mp-weixin', 'mp-alipay']) {
			const plugins = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, platform)
			const local = await plugins.classes.transform(page, fixture.page)
			const applied = await plugins.apply.transform(
				'.box { @apply ' + classes + '; }',
				fixture.page + '?vue&type=style&index=0&lang.css'
			)
			for (const css of [local.code, applied.code]) {
				let channels = 'var(--brand-rgb)'
				if (theme === '@theme') {
					if (css === local.code) channels = 'var(--color-brand-rgb)'
					else if (platform.startsWith('mp-'))
						channels = 'var(--color-brand-rgb, var(--brand-rgb))'
				}
				const [base, width, dark] = css.split('@media')
				assert.ok(base.includes(`rgba(${channels},0.5)`))
				assert.ok(width.includes('width >=') && width.includes(`rgba(${channels},0.75)`))
				assert.ok(
					dark.includes('prefers-color-scheme: dark') &&
						dark.includes(`rgba(${channels},0.25)`)
				)
				assert.doesNotMatch(css, /color-mix|@supports|var\(--color-brand,\s*var\(/)
			}
		}
	}
})

test('App 局部 @apply 透明度使用全局注入的主题 RGB 通道', async (t) => {
	const fixture = await createFixture(t, {
		theme: 'page { --app-primary: #1677ff; }\n@theme inline { --color-primary: var(--app-primary); }',
		page: '<template><view class="bg-primary/50" /></template>',
		sources: "@source './App.uvue';\n@source './page.uvue';"
	})
	const colorVariables = [/^--app-[\w-]+$/]
	const plugins = getPlugins(fixture.entry, { colorVariables }, 'app-android')
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const local = await plugins.apply.transform(
		'.bg-primary-50 { @apply bg-primary/50; }',
		`${fixture.page}?vue&type=style&index=0&lang.css`
	)

	assert.match(app.css, /--app-primary-rgb:\s*22,119,255/)
	assert.match(local.code, /background-color:\s*rgba\(var\(--app-primary-rgb\),0\.5\)/)
	assert.doesNotMatch(local.code, /color-mix|@supports/)
})

test('多个局部文件复用安全类名且不输出全局规则', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="p-4" /></template>'
	})
	const secondPage = join(fixture.directory, 'second.uvue')
	await writeFile(secondPage, '<template><view class="p-4" /></template>')
	const plugins = getPlugins(fixture.entry)
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const first = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)
	const second = await plugins.classes.transform(await readFile(secondPage, 'utf8'), secondPage)

	assert.doesNotMatch(app.css, /\.p-4\b/)
	assert.match(first.code, /class="p-4"/)
	assert.match(second.code, /class="p-4"/)
	assert.match(first.code, /\.p-4\s*\{[^}]*padding:/)
	assert.match(second.code, /\.p-4\s*\{[^}]*padding:/)
})

test('Web 将局部 utility 追加到已有样式块，避免额外 style 模块', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view class="mt-12" /></template>
		<style lang="scss">.custom { color: red; }</style>
		<style>.later { color: green; }</style>
		<style module>.hashed { color: blue; }</style>`
	})
	const plugins = getPlugins(fixture.entry)
	const transformed = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)

	assert.equal([...transformed.code.matchAll(/<style\b/g)].length, 3)
	assert.match(transformed.code, /<style lang="scss">\.custom \{ color: red; \}<\/style>/)
	assert.match(
		transformed.code,
		/<style>\.later \{ color: green; \}\s*\/\* Tailwind 局部工具类 \*\/\s*\.mt-12\s*\{\s*margin-top:[^}]+\}\s*<\/style>/
	)
	assert.match(transformed.code, /<style module>\.hashed \{ color: blue; \}<\/style>/)
	assert.doesNotMatch(transformed.code, /<style scoped>/)
})

test('原生平台不生成 scoped style，并为局部 utility 追加普通 style', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view class="p-4" /></template>
		<style scoped>.existing { color: red; }</style>`
	})
	const plugins = getPlugins(fixture.entry, {}, 'app-android')
	const transformed = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)

	assert.match(transformed.code, /<style scoped>\.existing \{ color: red; \}<\/style>/)
	assert.match(
		transformed.code,
		/<style>\s*\/\* Tailwind 局部工具类 \*\/\s*\.p-4\s*\{\s*padding:[^}]+\}\s*<\/style>/
	)
	assert.equal([...transformed.code.matchAll(/<style\b/g)].length, 2)
})

test('Web 局部 style 转换可重复执行且不会再次追加规则', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="mt-12" /></template>'
	})
	const plugins = getPlugins(fixture.entry)
	const source = await readFile(fixture.page, 'utf8')
	const first = await plugins.classes.transform(source, fixture.page)
	const secondResult = await plugins.classes.transform(first.code, fixture.page)
	const second = secondResult?.code ?? first.code

	assert.equal(second, first.code)
	assert.equal([...second.matchAll(/Tailwind 局部工具类/g)].length, 1)
	assert.match(second, /<style scoped>/)
})

test('componentLocalStyles=false 保留全局 CSS 并且不改写页面 class', async (t) => {
	const fixture = await createFixture(t)
	const plugins = getPlugins(fixture.entry, { componentLocalStyles: false })
	const app = await compileApp(plugins.app, fixture.app, fixture.directory)
	const transformed = (await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)) ?? { code: await readFile(fixture.page, 'utf8') }

	assert.match(app.css, /\.bg-red-500\b/)
	assert.match(transformed.code, /class="bg-red-500"/)
	assert.doesNotMatch(transformed.code, /<style scoped>/)
})

test('不向 Vue 虚拟脚本模块追加局部 style 块', async (t) => {
	const fixture = await createFixture(t)
	const plugins = getPlugins(fixture.entry)
	const virtualModules = [
		[`${fixture.page}?vue&type=script&setup=true&lang.ts`, "const styles = ['bg-red-500']"],
		[`${fixture.page}?vue&type=template&id=abcd`, '<view class="bg-red-500" />']
	]
	for (const [id, code] of virtualModules) {
		assert.equal(await plugins.classes.transform(code, id), null)
	}
})

test('HMR 中候选新增全局归属后重新加入 App CSS', async (t) => {
	const fixture = await createFixture(t)
	const plugins = getPlugins(fixture.entry)
	const appStyleId = `${fixture.app}?vue&type=style&index=0&lang.css`
	const appModule = { id: appStyleId }
	const first = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.doesNotMatch(first.css, /\.bg-red-500\b/)

	await writeFile(fixture.app, '<template><view class="bg-red-500" /></template>')
	await plugins.app.handleHotUpdate({
		file: fixture.app,
		modules: [],
		server: {
			moduleGraph: {
				idToModuleMap: new Map([[appStyleId, appModule]]),
				invalidateModule() {}
			}
		}
	})
	const second = await compileApp(plugins.app, fixture.app, fixture.directory)
	assert.match(second.css, /\.bg-red-500\b/)
})

test('HMR 明确失效页面的局部 style 虚拟模块', async (t) => {
	const fixture = await createFixture(t)
	const plugins = getPlugins(fixture.entry)
	const appStyleId = `${fixture.app}?vue&type=style&index=0&lang.css`
	const pageStyleId = `${fixture.page}?vue&type=style&index=0&scoped=abc123&lang.css`
	const appStyleModule = { id: appStyleId }
	const pageModule = { id: fixture.page }
	const pageStyleModule = { id: pageStyleId }
	await compileApp(plugins.app, fixture.app, fixture.directory)
	const invalidated = []
	const result = await plugins.app.handleHotUpdate({
		file: fixture.page,
		modules: [pageModule],
		server: {
			moduleGraph: {
				idToModuleMap: new Map([
					[appStyleId, appStyleModule],
					[pageStyleId, pageStyleModule]
				]),
				getModulesByFile(file) {
					assert.equal(file, fixture.page)
					return new Set([pageModule, pageStyleModule])
				},
				invalidateModule(module) {
					invalidated.push(module)
				}
			}
		}
	})

	assert.deepEqual(invalidated, [pageStyleModule, appStyleModule])
	assert.deepEqual(result, [pageModule, pageStyleModule, appStyleModule])
})

test('Web 主题更新复用已有的非 scoped 样式块，不重载整个页面', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="p-4" /></template><style>.panel { color: red; }</style>'
	})
	const plugins = getPlugins(fixture.entry)
	await compileApp(plugins.app, fixture.app, fixture.directory)
	const owner = { id: fixture.page }
	const style = {
		id: fixture.page + '?vue&type=style&index=0&lang.css',
		importers: new Set([owner])
	}
	const result = await plugins.app.handleHotUpdate({
		file: fixture.entry,
		modules: [],
		server: {
			moduleGraph: { idToModuleMap: new Map([[style.id, style]]), invalidateModule() {} }
		}
	})
	assert.deepEqual(result, [style])
})

test('同一源码连续触发 HMR 时只返回最后一轮更新', async (t) => {
	const fixture = await createFixture(t)
	const plugins = getPlugins(fixture.entry)
	await compileApp(plugins.app, fixture.app, fixture.directory)
	const appStyle = { id: `${fixture.app}?vue&type=style&index=0&lang.css` }
	const createContext = () => ({
		file: fixture.page,
		modules: [],
		server: {
			moduleGraph: {
				idToModuleMap: new Map([[appStyle.id, appStyle]]),
				invalidateModule() {}
			}
		}
	})
	const first = plugins.app.handleHotUpdate(createContext())
	await new Promise((resolve) => setTimeout(resolve, 20))
	const second = plugins.app.handleHotUpdate(createContext())

	assert.deepEqual(await first, [])
	assert.ok((await second).some((module) => module.id?.includes('App.uvue?vue&type=style')))
})

test('HMR 修改透明度候选后重建页面局部规则', async (t) => {
	const fixture = await createFixture(t, {
		page: '<template><view class="bg-red-500/10" /></template>'
	})
	const plugins = getPlugins(fixture.entry)
	await compileApp(plugins.app, fixture.app, fixture.directory)
	const initial = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)
	assert.match(initial.code, /\.bg-red-500-10\s*\{[^}]*background-color:/)

	await writeFile(fixture.page, '<template><view class="bg-red-500/50" /></template>')
	await plugins.app.handleHotUpdate({
		file: fixture.page,
		modules: [],
		server: { moduleGraph: { idToModuleMap: new Map(), invalidateModule() {} } }
	})
	const updated = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		fixture.page
	)

	assert.match(updated.code, /\.bg-red-500-50\s*\{[^}]*background-color:/)
	assert.doesNotMatch(updated.code, /\.bg-red-500-10 \{/)
})

test('HMR 替换模板 utility 后更新已加载的页面 style 模块', async (t) => {
	const fixture = await createFixture(t, {
		theme: '@theme { --color-primary: #345678; --spacing: 0.25rem; }',
		page: '<template><view class="bg-primary/10 p-8" /></template><style lang="scss">.panel { color: red; }</style>'
	})
	const plugins = getPlugins(fixture.entry)
	const styleId = `${fixture.page}?vue&type=style&index=0&scoped=abc123&lang.scss`
	const styleModule = { id: styleId }
	let styleModuleCode =
		'const __vite__css = ".panel { color: red; }"; export default __vite__css;'
	const compileStyleModule = async () => {
		const transformed = await plugins.classes.transform(styleModuleCode, styleId)
		assert.ok(transformed)
		styleModuleCode = transformed.code
		const reference = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-reference')
		const cssValue = transformed.code.match(/__vite__css = ("(?:\\.|[^"\\])*");/)?.[1]
		assert.ok(cssValue)
		const css = JSON.parse(cssValue)
		const referenced = reference.transform(css, styleId)
		const referencedCss = referenced?.code ?? css
		const compiled = await plugins.apply.transform(referencedCss, styleId)
		return compiled?.code ?? referencedCss
	}
	await compileApp(plugins.app, fixture.app, fixture.directory)
	const initial = await compileStyleModule()
	assert.match(initial, /background-color: color-mix\(in srgb, #345678 10%, transparent\)/)
	assert.match(initial, /color-mix\(in oklab, var\(--color-primary\) 10%, transparent\)/)
	assert.match(initial, /padding: calc\(var\(--spacing\) \* 8\)/)

	await writeFile(
		fixture.page,
		'<template><view class="bg-primary/90 p-81" /></template><style lang="scss">.panel { color: red; }</style>'
	)
	const invalidated = []
	const result = await plugins.app.handleHotUpdate({
		file: fixture.page,
		modules: [{ id: fixture.page }],
		server: {
			moduleGraph: {
				idToModuleMap: new Map(),
				getModulesByFile(file) {
					assert.equal(file, fixture.page)
					return new Set([{ id: fixture.page }, styleModule])
				},
				invalidateModule(module) {
					invalidated.push(module)
				}
			}
		}
	})
	const updated = await compileStyleModule()

	assert.deepEqual(invalidated, [styleModule])
	assert.ok(result.includes(styleModule))
	assert.match(updated, /background-color: color-mix\(in srgb, #345678 90%, transparent\)/)
	assert.match(updated, /color-mix\(in oklab, var\(--color-primary\) 90%, transparent\)/)
	assert.match(updated, /padding: calc\(var\(--spacing\) \* 81\)/)
	assert.doesNotMatch(updated, /10%, transparent/)
	assert.doesNotMatch(updated, /\* 8\)/)

	await writeFile(
		fixture.page,
		'<template><view class="plain" /></template><style lang="scss">.panel { color: red; }</style>'
	)
	await plugins.app.handleHotUpdate({
		file: fixture.page,
		modules: [],
		server: { moduleGraph: { idToModuleMap: new Map(), invalidateModule() {} } }
	})
	const removed = await compileStyleModule()
	assert.match(removed, /\.panel\s*\{\s*color: red;\s*\}/)
	assert.doesNotMatch(removed, /Tailwind 局部工具类|bg-primary-90|\.p-81/)
})

test('HMR 从页面 @apply 删除任意渐变后保留其余页面样式', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view class="relative h-68 rounded-lg overflow-hidden p-4" /></template>
		<style lang="scss">
		.gradient { @apply absolute left-0 top-0 right-0 bottom-0 bg-[linear-gradient(to_right,#a0aeeb,#6a977a)]; }
		</style>`
	})
	const plugins = getPlugins(fixture.entry)
	const reference = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-reference')
	const apply = plugins.apply
	const styleId = `${fixture.page}?vue&type=style&index=0&lang.scss`
	const compilePageStyle = async () => {
		const source = await readFile(fixture.page, 'utf8')
		const transformed = await plugins.classes.transform(source, fixture.page)
		const style = transformed.code.match(/<style lang="scss">([\s\S]*?)<\/style>/)?.[1]
		assert.ok(style)
		const referenced = reference.transform(style, styleId)
		return apply.transform(referenced.code, styleId)
	}

	const initial = await compilePageStyle()
	assert.match(initial.code, /linear-gradient\(to right,#a0aeeb,#6a977a\)/)
	assert.match(initial.code, /position: absolute/)

	await writeFile(
		fixture.page,
		`<template><view class="relative h-68 rounded-lg overflow-hidden p-4" /></template>
		<style lang="scss">
		.gradient { @apply absolute left-0 top-0 right-0 bottom-0; }
		</style>`
	)
	await plugins.app.handleHotUpdate({
		file: fixture.page,
		modules: [],
		server: { moduleGraph: { idToModuleMap: new Map(), invalidateModule() {} } }
	})
	const updated = await compilePageStyle()

	assert.doesNotMatch(updated.code, /linear-gradient\(/)
	assert.match(updated.code, /position: absolute/)
	assert.match(updated.code, /\.p-4\s*\{\s*padding: calc\(/)
})

test('页面 style 虚拟模块 HMR 时补回模板的局部 utility', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view class="p-4 rounded-lg" /></template>
		<style lang="scss">.gradient { @apply absolute bg-[linear-gradient(to_right,#a0aeeb,#6a977a)]; }</style>`
	})
	const plugins = getPlugins(fixture.entry)
	const styleId = `${fixture.page}?vue&type=style&index=0&scoped=abc123&lang.scss`
	const compileStyleModule = (code) => plugins.classes.transform(code, styleId)

	const initial = await compileStyleModule(
		'.gradient { @apply absolute bg-[linear-gradient(to_right,#a0aeeb,#6a977a)]; }'
	)
	assert.match(initial.code, /\.p-4\s*\{\s*padding:[^}]+\}/)
	assert.match(initial.code, /\.rounded-lg\s*\{[^}]*border-radius:/)

	await writeFile(
		fixture.page,
		'<template><view class="p-4 rounded-lg" /></template><style lang="scss">.gradient { @apply absolute; }</style>'
	)
	await plugins.app.handleHotUpdate({
		file: fixture.page,
		modules: [],
		server: { moduleGraph: { idToModuleMap: new Map(), invalidateModule() {} } }
	})
	const updated = await compileStyleModule('.gradient { @apply absolute; }')

	assert.match(updated.code, /\.p-4\s*\{\s*padding:[^}]+\}/)
	assert.match(updated.code, /\.rounded-lg\s*\{[^}]*border-radius:/)
	assert.doesNotMatch(updated.code, /linear-gradient\(/)
})

test('style query 收到完整 SFC 时不把模板和脚本当作 CSS', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template><view class="p-4" /></template>
		<script setup>const value = ref(1)</script>
		<style lang="scss">.panel { @apply p-4; }</style>`
	})
	const plugins = getPlugins(fixture.entry)
	const result = await plugins.classes.transform(
		await readFile(fixture.page, 'utf8'),
		`${fixture.page}?vue&type=style&index=0&lang.scss`
	)

	assert.equal(result, null)
})

test('未启用分支的动画仍可在入口 @apply 使用，只保留所需关键帧', async (t) => {
	const fixture = await createFixture(t, {
		page: `<template>
			<!-- #ifdef WEB -->
			<view class="animate-spin animate-bounce" />
			<!-- #endif -->
			<view class="spinner" />
		</template>`,
		theme: '.spinner { @apply animate-spin; }'
	})
	for (const platform of ['mp-weixin', 'mp-alipay', 'app-android']) {
		const plugins = getPlugins(fixture.entry, { componentLocalStyles: false }, platform)
		const { css } = await compileApp(plugins.app, fixture.app)
		assert.match(css, /\.spinner\s*\{[^}]*animation:[^}]*spin/)
		assert.match(css, /@keyframes spin\b/)
		assert.doesNotMatch(css, /\.animate-spin\b|bounce/)
	}
})

test('Web 和小程序保留入口单独 @apply 的自定义 dark 分组与断点', async (t) => {
	const fixture = await createFixture(t, {
		theme: `@custom-variant dark (&:where(.dark, .dark *));
			.panel { @apply dark:p-8; }
			.one, .two { @apply sm:dark:m-4; }
			.card { @apply p-4 dark:bg-current/50; }`
	})
	for (const platform of ['web', 'mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, {}, platform)
		const { css, id } = await compileApp(plugins.app, fixture.app)
		const post = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		for (const output of [css, post.transform(css, id).code]) {
			if (platform === 'web') {
				assert.match(
					output,
					/@media \(width >= 40rem\)\s*\{\s*\.one:where\(\.dark, \.dark \*\),\.two:where\(\.dark, \.dark \*\)\s*\{[^}]*margin:/
				)
				continue
			}
			assert.doesNotMatch(output, /:where\(|:is\(|@supports/)
			assert.match(output, /\.panel\.dark,\.dark \.panel\s*\{[^}]*padding:/)
			assert.match(
				output,
				/\.card\.dark,\.dark \.card\s*\{[^}]*color-mix\(in srgb, currentcolor 50%, transparent\)/
			)
			assert.match(
				output,
				/@media \(width >= 40rem\)\s*\{\s*\.one\.dark,\.dark \.one,\.two\.dark,\.dark \.two\s*\{[^}]*margin:/
			)
		}
	}
})

test('小程序 @apply 遇到皮肤直接覆盖颜色别名时保留外层变量和透明度', async (t) => {
	const fixture = await createFixture(t, {
		theme: `@theme { --color-linked: var(--brand); --color-solo: var(--brand); }
			:root { --brand: #2563eb; }
			.skin { --color-linked: #ffaa00; --color-solo: #ef4567; }`,
		page: '<template><view class="bg-linked/50" /></template>'
	})
	const id = fixture.page + '?vue&type=style&index=0&lang.css'
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		const plugins = getPlugins(fixture.entry, { colorVariables: ['--brand'] }, platform)
		const applied = await plugins.apply.transform(
			'.a { @apply bg-linked/50 text-linked/(--alpha) shadow-linked/50; } .b { @apply bg-solo/50; }',
			id
		)
		const post = plugins.all.find((plugin) => plugin.name === 'uniappx-tailwind-vapor-compat')
		for (const css of [applied.code, post.transform(applied.code, id).code]) {
			assert.ok(
				css.includes(
					'color-mix(in srgb, var(--color-linked, var(--brand)) 50%, transparent)'
				)
			)
			assert.ok(
				css.includes(
					'color-mix(in srgb, var(--color-linked, var(--brand)) var(--alpha), transparent)'
				)
			)
			assert.ok(css.includes('var(--tw-shadow-alpha, 100%)'))
			assert.ok(
				css.includes('color-mix(in srgb, var(--color-solo, var(--brand)) 50%, transparent)')
			)
			assert.doesNotMatch(css, /--brand-rgb/)
		}
	}
})

test('小程序只通过 @apply 使用自定义组合工具类时也注册非继承变量', async (t) => {
	const fixture = await createFixture(t, {
		theme: `@utility horizontal { @apply translate-x-2; }
			@utility vertical { @apply translate-y-4; }
			@utility framed-* { @apply border; border-radius: --value(integer)px; }`,
		page: `<template><view class="box"><view class="tag" /></view></template>
			<style>.box { @apply horizontal; } .tag { @apply vertical; @apply dark:framed-2!; }</style>`
	})
	for (const platform of ['mp-weixin', 'mp-alipay']) {
		for (const componentLocalStyles of [true, false]) {
			const plugins = getPlugins(fixture.entry, { componentLocalStyles }, platform)
			const { css } = await compileApp(plugins.app, fixture.app)
			assert.doesNotMatch(css, /\[class\]/)
			assert.match(css, /@property --tw-translate-x\s*\{[^}]*inherits:\s*false/)
			assert.match(css, /@property --tw-translate-y\s*\{[^}]*inherits:\s*false/)
			assert.match(css, /@property --tw-border-style\s*\{[^}]*inherits:\s*false/)
			assert.doesNotMatch(css, /\.(?:horizontal|vertical|translate-[xy]-|dark-framed-)/)
		}
	}
})
