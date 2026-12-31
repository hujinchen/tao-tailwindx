import { createRequire } from 'node:module'
import postcss from 'postcss'
import { foldCalculations } from './calc.mjs'
import { decodeCssClassName, toSafeClassName } from './class-name.mjs'
import { isAppVapor541 } from './conditions.mjs'

// 复用 Tailwind 自带的 Lightning CSS 解析静态颜色，不对整份样式启用优化。
const requireTailwind = createRequire(import.meta.resolve('@tailwindcss/postcss'))
const { transformStyleAttribute } = createRequire(requireTailwind.resolve('@tailwindcss/node'))(
	'lightningcss'
)

const unsupportedAtRules = new Set(['property', 'media', 'supports'])
const unsupportedDeclarations = new Set([
	'animation',
	'animation-delay',
	'animation-direction',
	'animation-duration',
	'animation-fill-mode',
	'animation-iteration-count',
	'animation-name',
	'animation-play-state',
	'animation-timing-function',
	'content',
	'resize'
])
const unsupportedDisplayValues = new Set(['block', 'table'])
const logicalProperties = new Map([
	['margin-inline', ['margin-left', 'margin-right']],
	['margin-block', ['margin-top', 'margin-bottom']],
	['padding-inline', ['padding-left', 'padding-right']],
	['padding-block', ['padding-top', 'padding-bottom']]
])
const invalidCssValuePattern = /(?:^|[\s,(])#\.\.\.(?=$|[\s,)])/

// App 不会递归解析“变量引用变量”。在入口中保留每个皮肤自己的声明，
// 不把最后一个皮肤的值写死到所有使用处。@apply 独占的别名也需要默认值。
export function prepareAppVariables(source, patterns) {
	const declarations = new Map()
	const defaults = new Map()
	const aliases = new Map()
	source.walkDecls(/^--/, (node) => {
		if (node.parent.name === 'theme' && !node.parent.params.includes('inline')) {
			const target = node.value.match(/^var\((--[\w-]+)\)$/)?.[1]
			if (node.prop.startsWith('--color-') && matchesColorVariable(target, patterns))
				aliases.set(node.prop, target)
		}
		if (node.parent.type !== 'rule') return
		const list = declarations.get(node.prop) ?? []
		list.push(node)
		declarations.set(node.prop, list)
		if (node.parent.parent === source && isRootSelector(node.parent.selector))
			defaults.set(node.prop, node)
	})
	const colors = new Map()
	const overrides = new Set()
	for (const [name, target] of aliases) {
		const base = defaults.get(target)
		if (!base) continue
		const skins = declarations.get(name) ?? []
		const values = skins.map((skin) => {
			const ref = skin.value.match(/^var\((--[\w-]+)\)$/)?.[1]
			if (!ref) return skin.value
			return (skin.parent.nodes.find((item) => item.prop === ref) ?? defaults.get(ref))?.value
		})
		if (
			values.some((value) => {
				const color = value && normalizeColor(value)
				return !color || color.alpha != null
			})
		)
			continue
		colors.set(name, base.value)
		if (skins.length) overrides.add(name)
		for (const [i, skin] of skins.entries()) skin.value = values[i]
		for (const declaration of declarations.get(target)) {
			if (declaration === base && !skins.length) continue
			if (!skins.some((skin) => skin.parent === declaration.parent))
				declaration.cloneAfter({ prop: name })
		}
	}
	const percentages = new Map()
	const pairs = new Set()
	for (const [name, nodes] of declarations) {
		if (nodes.every((node) => /^[\d.]+%$/.test(node.value))) {
			const values = new Set(nodes.map((node) => Number.parseFloat(node.value) / 100))
			percentages.set(name, values.size === 1 ? values.values().next().value : null)
		}
		if (
			nodes.every((node) =>
				/^-?(?:0|[\d.]+(?:r?px|%))\s+-?(?:0|[\d.]+(?:r?px|%))$/.test(node.value)
			)
		)
			pairs.add(name)
	}
	return { colors, overrides, percentages, pairs, defaults, scaled: new Map() }
}

export function sanitize(css, options = {}, from = undefined) {
	const root = css.type === 'root' ? css.clone() : postcss.parse(css, { from })
	// Vue 不会同步改写变量内的动画名；只还原该模块编译边界确认的 Tailwind 关键帧。
	if (options.scopeId && options.tailwindKeyframes?.size > 0) {
		const suffix = `-${options.scopeId}`
		const names = new Map()
		root.walkAtRules(/^(?:-webkit-)?keyframes$/, (node) => {
			if (!node.params.endsWith(suffix)) return
			const name = node.params.slice(0, -suffix.length)
			if (!options.tailwindKeyframes.has(name)) return
			names.set(node.params, name)
			node.params = name
		})
		if (names.size > 0)
			root.walkDecls(/^(?:-webkit-)?animation(?:-name)?$/, (node) => {
				node.value = postcss.list
					.comma(node.value)
					.map((animation) =>
						postcss.list
							.space(animation)
							.map((part) => names.get(part) ?? part)
							.join(' ')
					)
					.join(', ')
			})
	}
	if (options.foldCalculations && options.nativeCss !== false)
		root.walkDecls((declaration) => {
			declaration.value = foldCalculations(declaration.value, declaration.prop)
		})
	const appVariables = options.expandedEntry?.appVariables
	const colorVariablePatterns = appVariables?.colors.size
		? [...options.colorVariables, ...appVariables.colors.keys()]
		: (options.colorVariables ?? [])
	const channelVariables = new Set()
	if (options.nativeCss !== false) {
		// 只保护输入中已有的通道；本轮生成的通道不能阻挡后续同名变量覆盖。
		const existingChannels = new Map()
		root.walkDecls(/-rgb$/, (node) => {
			const names = existingChannels.get(node.parent) ?? new Set()
			names.add(node.prop)
			existingChannels.set(node.parent, names)
		})
		injectThemeColorChannels(root, colorVariablePatterns, channelVariables, existingChannels)
		injectAliasColorChannels(root, channelVariables, existingChannels)
	}
	const context = options.conditionContext
	const appVapor541 = isAppVapor541(context)
	// App 不能在 rgba() 内计算两个透明度的乘积。仅为本次使用的静态尺寸透明度
	// 生成对应颜色，组合时仍由同一节点上的颜色类覆盖默认色。
	const shadowAlphas = new Map()
	if (context?.APP) {
		root.walkDecls('--tw-shadow-alpha', (node) => {
			if (!/^[\d.]+%$/.test(node.value)) return
			if (
				!node.parent.nodes.some(
					(item) => item.prop === '--tw-shadow' && item.value.includes('oklab(from ')
				)
			)
				return
			shadowAlphas.set(
				node.value,
				'--tw-shadow-color-' + node.value.slice(0, -1).replace('.', '_')
			)
		})
	}
	sanitizeContainer(root, {
		app: context?.APP,
		// @apply 可能在热更新期间重读入口。选择器属于已生成的样式，不能跟随入口缓存丢失。
		effectSelectors: options.compiledEntryResult?.effectSelectors,
		shadowAlphas,
		registerClassName: options.registerCssClassName,
		channelVariables,
		strict: options.strict ?? true,
		// Vapor 5.31+ 支持 CSS 动画；拍平节点的限制由平台负责校验。
		removeKeyframes: options.removeKeyframes ?? false,
		removeAnimations: options.removeAnimations ?? false,
		nativeCss: options.nativeCss ?? true,
		miniProgram: context?.MP,
		apply: options.apply ?? false,
		appVapor541,
		allowGrid: appVapor541 || context?.MP_WEIXIN || context?.MP_ALIPAY,
		preserveLogicalSpacing: context?.MP_WEIXIN || context?.MP_ALIPAY,
		physicalSpacingFallback: context?.MP_ALIPAY,
		inlineEffects: options.nativeCss !== false && !context?.MP,
		singleShadow: context?.APP ?? true,
		colorVariablePatterns,
		appVariables,
		colorsWithoutChannels: options.expandedEntry?.colorsWithoutChannels,
		preserveMedia: options.preserveMedia ?? false,
		allowEscapedSelectors: options.allowEscapedSelectors ?? false,
		allowDarkVariantSelectors: options.allowDarkVariantSelectors ?? false,
		preserveColorSchemeMedia: options.preserveColorSchemeMedia ?? false,
		preserveVueScope: options.preserveVueScope ?? false,
		// Web VDOM 的 html 没有 App 作用域，编译后的 [data-v-*]:root 无法匹配。
		preserveRoot:
			options.preserveRootSelectors ||
			(context?.UNIVERSION >= 5.41 && (!context.WEB || context.VUE3_VAPOR)),
		preserveWebHosts: options.preserveRootSelectors ?? false,
		preserveDeclarations: options.preserveDeclarations ?? new Map(),
		preserveAllValues: options.preserveAllValues ?? false
	})
	if (shadowAlphas.size)
		root.walkDecls('--tw-shadow-color', (node) => {
			if (node.parent.type !== 'rule') return
			for (const [alpha, prop] of shadowAlphas) {
				const value = colorToRgba(node.value, Number.parseFloat(alpha) / 100)
				if (value) node.cloneAfter({ prop, value })
			}
		})
	if (appVapor541 && appVariables && (options.apply || options.registerCssClassName))
		inlineAppEffectColors(root, appVariables, options.effectGroups, options.effectSelectors)
	return root
}

// App 的 rgba() 不能做乘法。只有一个值时直接算出结果，换肤时在各自作用域输出乘积。
function appAlpha(variables, name, scale, other) {
	const amount = variables.percentages.get(name)
	if (other) {
		if (amount != null) return appAlpha(variables, other, amount * scale)
		const factor = variables.percentages.get(other)
		if (factor != null) return appAlpha(variables, name, factor * scale)
	}
	const base = '--tw-alpha-' + name.slice(2)
	if (!other && scale === 1) return 'var(' + base + ')'
	if (amount != null) return formatNumber(amount * scale)
	const prop =
		base + (other ? '-by-' + other.slice(2) : '') + '-x' + formatNumber(scale).replace('.', '_')
	variables.scaled.set(prop, { name, other, scale })
	return 'var(' + prop + ')'
}

// 同一条 @apply 直接展开。模板只组合扫描到的同节点工具类，不跨页面枚举尺寸与颜色。
function inlineAppEffectColors(root, variables, groups, selectors) {
	const rules = new Map()
	const combine = (parts) => {
		const declarations = new Map()
		for (const rule of parts)
			for (const node of rule.nodes)
				if (node.type === 'decl') declarations.set(node.prop, node)
		for (const prop of ['box-shadow', 'background-image']) {
			const effect = declarations.get(prop)
			if (!effect) continue
			const classes = new Set([effect.parent.selector])
			let value = effect.value
			const shadow = value.startsWith('inset ') ? '--tw-inset-shadow' : '--tw-shadow'
			if (prop === 'box-shadow' && declarations.has(shadow)) {
				const color = declarations.get(shadow + '-color')
				const modifier = declarations.get(shadow + '-alpha')?.value
				const percent = modifier?.match(/^var\((--[\w-]+)\)$/)?.[1]
				if (
					!color ||
					(!color.value.includes('var(') &&
						!percent &&
						!(modifier && shadow === '--tw-inset-shadow'))
				)
					continue
				let paint = color.value
				if (modifier) {
					const rgba = paint.match(
						/^rgba\((.+),(?:([\d.]+)|var\((--tw-alpha-[\w-]+)\))\)$/
					)
					if (!rgba || (percent && !variables.percentages.has(percent))) continue
					const factor = percent ? 1 : Number.parseFloat(modifier) / 100
					if (!Number.isFinite(factor)) continue
					let alpha
					if (rgba[3]) {
						// 半透明底色可能已乘过一次。继续用原变量计算，避免引用不存在的二次派生变量。
						const source = variables.scaled.get(rgba[3])
						const name = source?.name ?? rgba[3].replace('--tw-alpha-', '--')
						alpha = appAlpha(variables, name, (source?.scale ?? 1) * factor, percent)
					} else {
						alpha = percent
							? appAlpha(variables, percent, Number(rgba[2]))
							: formatNumber(Number(rgba[2]) * factor)
					}
					paint = 'rgba(' + rgba[1] + ',' + alpha + ')'
				}
				classes.add(color.parent.selector)
				value = postcss.list.space(value).slice(0, -1).concat(paint).join(' ')
			} else {
				value = value.replace(
					/var\((--tw-(?:(?:inset-)?ring-color|gradient-(?:from|via|to)))(?:, [^)]*)?\)/g,
					(full, name) => {
						const color = declarations.get(name)
						if (!color?.value.includes('var(')) return full
						classes.add(color.parent.selector)
						return color.value
					}
				)
			}
			if (value === effect.value) continue
			if (classes.size === 1) {
				effect.value = value
				continue
			}
			const selector = [...classes].join('')
			if (selectors.has(selector)) continue
			selectors.add(selector)
			const rule = effect.parent
			rule.after(rule.clone({ selector, nodes: [] }).append(effect.clone({ value })))
		}
	}
	root.walkRules((rule) => {
		if (!rule.nodes.some((node) => node.prop?.startsWith('--tw-'))) return
		if (
			rule.nodes.some(
				(node) => node.prop === 'box-shadow' || node.prop === 'background-image'
			)
		)
			combine([rule])
		if (groups?.size && /^\.[\w-]+$/.test(rule.selector))
			rules.set(rule.selector.slice(1), rule)
	})
	for (const group of groups ?? []) {
		const parts = group
			.split(/\s+/)
			.map((name) => rules.get(toSafeClassName(name)))
			.filter(Boolean)
		if (parts.length > 1 && parts.every((part) => part.parent === parts[0].parent)) {
			parts.sort((a, b) => a.parent.index(a) - b.parent.index(b))
			combine(parts)
		}
	}
}

function sanitizeContainer(container, config) {
	for (const node of [...(container.nodes ?? [])]) {
		if (node.type === 'atrule') {
			const name = node.name.toLowerCase()
			if (name === 'keyframes' || name === '-webkit-keyframes') {
				if (config.removeKeyframes) node.remove()
				else node.walkRules((frame) => sanitizeNestedDeclarations(frame, config))
				continue
			}
			if (name === 'media' && supportsMedia(node.params, config)) {
				node.params = normalizeTailwindValue(node.params, config)
				// App 的 :root 只能依赖明暗配色，响应式覆盖应写在 page。
				const responsive = config.appVapor541 && !isColorSchemeMedia(node.params)
				if (node.nodes)
					sanitizeContainer(node, responsive ? { ...config, responsive: true } : config)
				if (!node.nodes?.length) node.remove()
				continue
			}
			if (unsupportedAtRules.has(name) && config.nativeCss) {
				node.remove()
				continue
			}
			if (name === 'layer') {
				if (node.nodes) {
					sanitizeContainer(node, config)
					node.replaceWith(...node.nodes)
				} else {
					node.remove()
				}
				continue
			}
			node.params = normalizeTailwindValue(node.params, config)
			if (node.nodes) sanitizeContainer(node, config)
			if (node.nodes) sanitizeNestedDeclarations(node, config)
			continue
		}
		if (node.type !== 'rule') continue

		// 断点工具类的颜色支持分支被 Tailwind 提到规则后面。还原同名分支后，
		// 与普通工具类和 @apply 共用通道转换，保留原来的回退值与声明顺序。
		if (config.nativeCss && container.name === 'media') {
			const support = node.next()
			if (
				support?.name === 'supports' &&
				isColorSupport(support.params, config) &&
				support.nodes?.length === 1 &&
				support.first.selector === node.selector
			)
				node.append(support.clone({ nodes: [] }).append(support.first.nodes))
		}

		const allowedSelectors = postcss.list
			.comma(node.selector)
			.map((selector) => {
				const normalized = normalizeEscapedSelector(
					config.preserveVueScope ? selector : removeVueScope(selector),
					config.registerClassName
				)
				return {
					selector: normalized,
					validationSelector: config.preserveVueScope
						? removeVueScope(normalized)
						: normalized,
					preserveValues: selector.includes('\\[') || selector.includes('\\]')
				}
			})
			.filter(({ validationSelector }) => {
				if (config.responsive && validationSelector === ':root') return false
				return (
					isRootSelector(validationSelector) ||
					(config.miniProgram &&
						validationSelector === '[class]' &&
						node.nodes.every(
							(child) => child.prop?.startsWith('--tw-') && child.value === 'initial'
						)) ||
					(config.preserveWebHosts &&
						(validationSelector === 'uni-page-body' ||
							validationSelector === 'body')) ||
					!config.strict ||
					isVaporClassSelector(validationSelector, config.allowEscapedSelectors) ||
					config.effectSelectors?.has(validationSelector) ||
					(config.allowDarkVariantSelectors &&
						(isDarkVariantSelector(validationSelector) ||
							(config.miniProgram &&
								/^(?:\.[\w-]+\.dark|\.dark \.[\w-]+)$/.test(validationSelector))))
				)
			})
		if (allowedSelectors.length === 0) {
			node.remove()
			continue
		}

		const selectors = allowedSelectors.map(
			({ selector, validationSelector, preserveValues }) => ({
				selector:
					validationSelector === ':root' && !config.preserveRoot
						? selector.replace(':root', 'page')
						: selector,
				preserveValues
			})
		)
		const groups = new Map()
		for (const item of selectors) {
			const key = item.preserveValues ? 'arbitrary' : 'standard'
			const group = groups.get(key) ?? []
			group.push(item.selector)
			groups.set(key, group)
		}
		const rules = [...groups.entries()]
			.map(([key, group]) => {
				const rule = groups.size === 1 ? node : node.clone()
				rule.selector = group.join(',')
				sanitizeNestedDeclarations(rule, config, key === 'arbitrary')
				return rule.nodes?.some(
					(child) =>
						child.type === 'decl' ||
						child.type === 'atrule' ||
						(config.apply && child.type === 'rule')
				)
					? rule
					: null
			})
			.filter((rule) => rule != null)
		if (rules.length === 0) node.remove()
		else if (rules[0] !== node) node.replaceWith(...rules)
	}
}

function isRootSelector(selector) {
	return selector === ':root' || selector === 'page'
}

function isColorSchemeMedia(params) {
	return /^\(\s*prefers-color-scheme\s*:\s*(?:light|dark)\s*\)$/i.test(params.trim())
}

function supportsMedia(params, config) {
	if (config.preserveMedia || (config.preserveColorSchemeMedia && isColorSchemeMedia(params)))
		return true
	if (!config.appVapor541) return false
	// 只放行 5.41 支持的特性、枚举和单位，范围比较与逻辑组合由 SDK 解析。
	const words = params.toLowerCase().match(/[a-z-]+/g)
	return words?.every((word) =>
		/^(?:(?:min-|max-)?(?:width|height|aspect-ratio|resolution)|orientation|portrait|landscape|(?:any-)?(?:pointer|hover)|none|coarse|fine|prefers-color-scheme|light|dark|px|dppx|x|dpi|dpcm|and|or|not)$/.test(
			word
		)
	)
}

function sanitizeNestedDeclarations(container, config, preserveValues = false) {
	// 小程序和 Web 保留跨工具类组合的变量，App 需要把效果写入当前规则。
	if (config.inlineEffects) {
		const shadow =
			container.nodes?.find((node) => node.prop === '--tw-shadow') ??
			(config.app && container.nodes?.find((node) => node.prop === '--tw-inset-shadow'))
		if (shadow?.type === 'decl') {
			// App 只渲染第一层，按顶层逗号拆分，保留颜色函数和变量回退。
			if (config.singleShadow) shadow.value = postcss.list.comma(shadow.value)[0]
			// 颜色类按 Tailwind 顺序覆盖尺寸类的默认色，避免把父节点的阴影色带进来。
			if (config.app) {
				const prefix = 'var(' + shadow.prop + '-color, '
				const color = postcss.list.space(shadow.value).at(-1)
				if (color?.startsWith(prefix)) {
					const alpha = container.nodes.find(
						(node) => node.prop === shadow.prop + '-alpha'
					)
					const prop =
						shadow.prop === '--tw-shadow'
							? (config.shadowAlphas.get(alpha?.value) ?? '--tw-shadow-color')
							: '--tw-inset-shadow-color'
					const fallback = color.slice(prefix.length, -1)
					const percent = alpha?.value.match(/^var\((--[\w-]+)\)$/)?.[1]
					const base =
						config.appVariables?.percentages.has(percent) &&
						normalizeStaticColor(fallback)
					if (base) {
						shadow.value =
							shadow.value.slice(0, -color.length) +
							`rgba(${base.red},${base.green},${base.blue},var(--tw-alpha-${percent.slice(2)}))`
					} else if (shadow.prop === '--tw-inset-shadow' && alpha && config.appVapor541) {
						// /50 已写进默认色。只有显式指定颜色时才需要在组合规则里再乘一次。
						shadow.value = shadow.value.slice(0, -color.length) + fallback
					} else {
						if (!container.nodes.some((node) => node.prop === prop))
							shadow.cloneBefore({ prop, value: fallback, important: false })
						shadow.value = shadow.value.slice(0, -color.length) + 'var(' + prop + ')'
					}
				}
			}
			let hasBoxShadow = false
			for (const node of container.nodes ?? []) {
				if (node.type === 'decl' && node.prop === 'box-shadow') {
					hasBoxShadow = true
					if (node.value.includes('--tw-shadow')) node.value = shadow.value
				}
			}
			if (!hasBoxShadow) {
				container.append({ prop: 'box-shadow', value: shadow.value })
			}
		} else if (config.singleShadow) {
			// ring 没有 --tw-shadow，只保留当前规则实际声明的阴影层。
			for (const node of container.nodes ?? []) {
				if (
					node.type !== 'decl' ||
					node.prop !== 'box-shadow' ||
					!node.value.includes('--tw-ring-shadow')
				)
					continue
				const ring = container.nodes.find((decl) => decl.prop === '--tw-ring-shadow')
				if (config.app && ring?.value.includes('var(--tw-ring-color,')) {
					// 原生不能展开空的 inset 占位，也不能用 currentColor 作为阴影颜色。
					node.value = ring.value
						.replace('var(--tw-ring-inset, ) ', '')
						.replace('var(--tw-ring-offset-width)', 'var(--tw-ring-offset-width, 0px)')
						.replace('var(--tw-ring-color, currentcolor)', 'var(--tw-ring-color, #000)')
					continue
				}
				const inset = container.nodes.find((decl) => decl.prop === '--tw-inset-ring-shadow')
				if (config.app && inset) {
					node.value = postcss.list
						.comma(inset.value)[0]
						.replace(
							'var(--tw-inset-ring-color, currentcolor)',
							'var(--tw-inset-ring-color, #000)'
						)
					continue
				}
				const layer = postcss.list
					.comma(node.value)
					.find((value) =>
						container.nodes.some(
							(decl) => decl.type === 'decl' && value === 'var(' + decl.prop + ')'
						)
					)
				if (layer) node.value = layer
			}
		}
		// App 不支持 backdrop 的空回退占位链。
		const localVariables = new Map(
			(container.nodes ?? [])
				.filter((node) => node.type === 'decl' && node.prop.startsWith('--tw-backdrop-'))
				.map((node) => [node.prop, node.value])
		)
		for (const node of container.nodes ?? []) {
			if (node.type !== 'decl' || node.prop !== 'backdrop-filter') continue
			node.value = node.value
				.replace(
					/var\((--tw-backdrop-[\w-]+),\s*\)/g,
					(full, name) => localVariables.get(name) ?? ''
				)
				.trim()
			if (node.value.length === 0) node.remove()
		}
	}
	for (const node of [...(container.nodes ?? [])]) {
		if (node.type === 'decl') {
			sanitizeDeclaration(node, config, preserveValues)
		} else if (
			node.type === 'rule' &&
			config.nativeCss &&
			(config.apply || (config.miniProgram && isDarkVariantSelector(node.selector, true)))
		) {
			// @apply 的变体仍是嵌套规则，和模板一样按 strict 筛选，避免无效的 & 进入 WXSS。
			if (
				config.strict &&
				!(config.allowDarkVariantSelectors && isDarkVariantSelector(node.selector, true))
			) {
				node.remove()
				continue
			}
			sanitizeNestedDeclarations(node, config, preserveValues)
			if (!node.nodes.length) node.remove()
		} else if (node.type === 'atrule') {
			if (node.name.toLowerCase() === 'media' && !supportsMedia(node.params, config)) {
				node.remove()
				continue
			}
			if (node.name.toLowerCase() === 'supports' && config.nativeCss) {
				if (
					isColorSupport(node.params, config) &&
					(container.type === 'rule' || container.name === 'media')
				) {
					applyColorDeclarations(node, config)
				}
				node.remove()
				continue
			}
			node.params = normalizeTailwindValue(node.params, config)
			if (node.nodes) sanitizeNestedDeclarations(node, config, preserveValues)
			if (config.nativeCss && node.name === 'media' && !node.nodes?.length) node.remove()
		}
	}
}

function isColorSupport(params, config) {
	return (
		/^\(\s*color\s*:\s*color-mix\(/i.test(params.trim()) ||
		(config.miniProgram && params === '(color: lab(from red l a b))')
	)
}

// Tailwind 对阴影颜色先混合自身的透明度，再混合尺寸类的透明度。
function resolveColorMix(child, fallback, config) {
	const size = child.value.match(
		/^color-mix\(in oklab, (.+) var\((--tw-(?:inset-|drop-|text-)?shadow-alpha)(?:, 100%)?\), transparent\)$/
	)
	// 只按顶层空格拆分，保留 var() 的嵌套回退和 calc() 内的运算符。
	const mix = (size?.[1] ?? child.value).match(
		/^color-mix\(in (?:oklab|srgb), (.+), transparent\)$/
	)
	if (!size && !mix) return
	const [base, modifier] = mix ? postcss.list.space(mix[1]) : [size[1]]
	const dynamic = modifier && !modifier.endsWith('%')
	const percent = modifier?.match(/^var\((--[\w-]+)\)$/)?.[1]
	if (config.app && !size && !config.appVariables?.percentages.has(percent)) return
	// @reference 会在 var() 内附带主题默认值。切换皮肤时仍应优先读已配置的通道。
	const variable = base.match(/^var\((--[\w-]+)(?:,\s*(.+))?\)$/)
	const alias = base.match(/^var\(--color-[\w-]+,\s*var\((--[\w-]+)\)\)$/)?.[1]
	const name = alias && !config.colorsWithoutChannels?.has(variable[1]) ? alias : variable?.[1]
	let channels
	let opacity = modifier && !dynamic ? Number.parseFloat(modifier) / 100 : 1
	if (
		config.channelVariables.has(name) ||
		matchesColorVariable(name, config.colorVariablePatterns)
	) {
		const color = !alias && variable[2] && normalizeStaticColor(variable[2])
		channels = color
			? `var(${name}-rgb, ${color.red},${color.green},${color.blue})`
			: `var(${name}-rgb)`
		if (alias) channels = `var(${variable[1]}-rgb, ${channels})`
	} else {
		// currentColor 和未配置通道的变量只能由渲染引擎在使用处混合。
		if (/^(?:currentcolor$|var\()/i.test(fallback))
			return config.miniProgram
				? child.value.replaceAll('color-mix(in oklab,', 'color-mix(in srgb,')
				: undefined
		if (!size && !dynamic) return
		// 内置调色板的静态回退声明已包含 /50。任意值直接读取混合分支中的原色。
		const color = normalizeStaticColor(variable ? fallback : base)
		if (!color) return
		channels = [color.red, color.green, color.blue].join(',')
		opacity = (color.alpha ?? 1) * (variable ? 1 : opacity)
	}
	if (config.app) {
		if (!dynamic) return `rgba(${channels},${formatNumber(opacity)})`
		if (!config.appVariables?.percentages.has(percent)) return
		return `rgba(${channels},${appAlpha(config.appVariables, percent, opacity)})`
	}
	const sizeAlpha = size && `var(${size[2]}, 100%)`
	const alpha = dynamic ? modifier : sizeAlpha
	if (!alpha) return `rgba(${channels},${formatNumber(opacity)})`
	const value = opacity === 1 ? alpha : `calc(${formatNumber(opacity)} * ${alpha})`
	const rgba = `rgba(${channels},${value})`
	// 两个百分比不能直接在 calc 中相乘。
	return size && dynamic ? `color-mix(in srgb, ${rgba} ${sizeAlpha}, transparent)` : rgba
}

function applyColorDeclarations(support, config) {
	for (const child of support.nodes ?? []) {
		if (child.type !== 'decl') continue
		const fallback = support.prev()
		if (
			(config.miniProgram || config.app) &&
			fallback?.prop === child.prop &&
			!!fallback.important === !!child.important
		) {
			// shadow-lg/(--opacity) 只在相对颜色分支中使用变量，基础声明是默认阴影。
			if (child.value.includes('oklab(from ')) {
				const value = normalizeTailwindCalculations(child.value, config)
				if (!value.includes('oklab(from ')) fallback.value = value
				continue
			}
			const color = resolveColorMix(child, fallback.value, config)
			if (color) {
				if (color.startsWith('color-mix(')) fallback.cloneAfter({ value: color })
				else fallback.value = color
				continue
			}
		}
		if (!child.value.includes('color-mix(')) continue
		// @reference 在别名后带出原变量；仅使用 @apply 时全局不一定生成别名通道。
		const alias = child.value.match(
			/^color-mix\(in (?:oklab|srgb),\s*(var\(--color-[\w-]+,\s*var\((--[\w-]+)\)\)) /
		)
		const useFallback = alias && matchesColorVariable(alias[2], config.colorVariablePatterns)
		const value = normalizeTailwindValue(
			useFallback ? child.value.replace(alias[1], 'var(' + alias[2] + ')') : child.value,
			config
		)
		if (
			value.includes('color-mix(') ||
			value.includes('oklch(') ||
			value.includes('oklab(') ||
			(value.includes('var(--') && !/^rgba\(var\(--[\w-]+-rgb\),\s*\d*\.?\d+\)$/.test(value))
		)
			continue

		// 保留支持分支的位置和优先级，不能回写前后不属于该分支的声明。
		if (
			useFallback &&
			fallback?.prop === child.prop &&
			fallback.value === alias[1] &&
			!!fallback.important === !!child.important
		)
			fallback.remove()
		const declaration = child.clone({ value })
		support.before(declaration)
		sanitizeDeclaration(declaration, config)
	}
}

function sanitizeDeclaration(declaration, config, preserveValues = false) {
	if (declaration.type !== 'decl') return
	if (invalidCssValuePattern.test(declaration.value)) {
		declaration.remove()
		return
	}
	// Web 支持浏览器原生属性与变量，不应用 App 兼容改写。
	if (!config.nativeCss) return
	// Tailwind 的 justify-self-start/end 输出 flex-*，App Grid 只接受 start/end。
	if (config.appVapor541 && declaration.prop === 'justify-self')
		declaration.value = declaration.value.replace(/^flex-(start|end)$/, '$1')
	// App 移除 @property 后仍需保留 Tailwind 的默认实线，同时允许其他 class 改写样式变量。
	if (
		/^border(?:-(?:top|right|bottom|left))?-style$/.test(declaration.prop) &&
		/^var\(\s*--tw-border-style\s*\)$/.test(declaration.value)
	)
		declaration.value = 'var(--tw-border-style, solid)'
	if (declaration.prop === '-webkit-backdrop-filter') {
		declaration.remove()
		return
	}
	const physicalProperties = logicalProperties.get(declaration.prop)
	if (physicalProperties) {
		const value = preserveValues
			? normalizeTailwindCalculations(declaration.value, config)
			: normalizeTailwindValue(declaration.value, config)
		// 双值轴向间距分别对应两侧，函数参数中的空格不参与拆分。
		const values = postcss.list.space(value)
		const pair = value.match(/^var\((--[\w-]+)\)$/)?.[1]
		if (config.appVariables?.pairs.has(pair)) {
			values[0] = 'var(--tw-start-' + pair.slice(2) + ')'
			values[1] = 'var(--tw-end-' + pair.slice(2) + ')'
		}
		// 运行时变量可能展开为两个值，且 inline 的起始侧随书写方向变化。
		const logical =
			config.preserveLogicalSpacing && (values.length > 1 || value.startsWith('var('))
		if (logical) {
			declaration.value = value
			// 支付宝部分渲染器不识别逻辑属性。物理回退放在前面，后置清洗不重复添加。
			if (!config.physicalSpacingFallback) return
			const prev = declaration.prev()
			if (prev?.prop === physicalProperties[1] && prev.prev()?.prop === physicalProperties[0])
				return
		}
		for (const [index, prop] of physicalProperties.entries()) {
			declaration.cloneBefore({ prop, value: values[index] ?? values[0] })
		}
		if (!logical) declaration.remove()
		return
	}
	if (
		(unsupportedDeclarations.has(declaration.prop) &&
			(config.removeAnimations || !declaration.prop.startsWith('animation'))) ||
		(declaration.prop === 'display' &&
			(unsupportedDisplayValues.has(declaration.value) ||
				(declaration.value === 'grid' && !config.allowGrid)))
	) {
		declaration.remove()
		return
	}
	if (
		preserveValues ||
		config.preserveAllValues ||
		consumePreservedDeclaration(declaration, config.preserveDeclarations)
	) {
		declaration.value = normalizeTailwindCalculations(declaration.value, config)
		return
	}
	declaration.value = normalizeTailwindValue(declaration.value, config)
	if (declaration.prop === 'opacity' && declaration.value.endsWith('%')) {
		declaration.value = `${Number.parseFloat(declaration.value) / 100}`
	}
}

function isVaporClassSelector(selector, allowEscapedSelectors) {
	// 完整消费转义及 hex 的一个终止空白，再检查真正的 class 字符。
	const className = selector
		.slice(1)
		.replace(/\\(?:[0-9a-fA-F]{1,6}(?:\r\n|[\t\n\f\r ])?|[^\n\f\r0-9a-fA-F])/g, 'a')
	return (
		selector.startsWith('.') &&
		(allowEscapedSelectors || !selector.includes('\\')) &&
		/^[a-zA-Z0-9_\u0080-\uffff-]+$/.test(className)
	)
}

export function isDarkVariantSelector(selector, nested = false) {
	const whereIndex = selector.indexOf(':where(')
	return (
		whereIndex > 0 &&
		(nested
			? selector.slice(0, whereIndex) === '&'
			: isVaporClassSelector(selector.slice(0, whereIndex), true)) &&
		/^:where\(\s*\.dark\s*,\s*\.dark\s+\*\s*\)$/.test(selector.slice(whereIndex))
	)
}

function removeVueScope(selector) {
	return selector.replace(/\[data-v-[a-zA-Z0-9]+\]/g, '')
}

function normalizeEscapedSelector(selector, register) {
	if (!selector.startsWith('.')) return selector
	const whereIndex = selector.indexOf(':where(')
	if (whereIndex > 1 && !isDarkVariantSelector(selector)) return selector
	const classSelector = whereIndex > 1 ? selector.slice(0, whereIndex) : selector
	if (!isVaporClassSelector(classSelector, true)) return selector
	register?.(decodeCssClassName(classSelector.slice(1)))
	if (!selector.includes('\\')) return selector

	return `.${toSafeClassName(decodeCssClassName(classSelector.slice(1)))}${whereIndex > 1 ? selector.slice(whereIndex) : ''}`
}

function normalizeTailwindValue(value, config) {
	if (config?.nativeCss === false) return value
	return normalizeTailwindCalculations(value, config)
}

function normalizeTailwindCalculations(value, config) {
	// 相对颜色的 /50 替换默认阴影透明度，不与默认的 0.1 再相乘。
	// 只替换相对颜色的前缀，保留动态 alpha 表达式和原本配对的右括号。
	if ((config.miniProgram || config.app) && value.includes('oklab(from '))
		value = value.replace(
			/oklab\(from (#[\da-fA-F]+|[\w-]+(?:\([^()]*\))?) l a b \/ ([\d.]+%|(?=(?:var|calc)\())/g,
			(full, base, opacity) => {
				const color = normalizeStaticColor(base)
				if (!color) return full
				const alpha = opacity && formatNumber(Number.parseFloat(opacity) / 100)
				return `rgba(${color.red},${color.green},${color.blue},${alpha}`
			}
		)
	if (config.inlineEffects)
		value = value.replace(
			/var\(--tw-shadow-color,\s*(rgba?\([^)]*\)|#[\da-f]{3,8}|[a-z-]+)\)/gi,
			'$1'
		)
	return value
		.replace(
			/rgb\(\s*(\d+(?:\.\d+)?%?)\s+(\d+(?:\.\d+)?%?)\s+(\d+(?:\.\d+)?%?)\s*\/\s*([\d.]+%?)\s*\)/g,
			(_, red, green, blue, alpha) => `rgba(${red},${green},${blue},${alpha})`
		)
		.replace(
			/color-mix\(in (?:oklab|srgb),\s*var\((--[\w-]+)\)\s+(\d+(?:\.\d+)?)%,\s*transparent\)/g,
			(full, name, opacity) => {
				const variable = name
				const channelName = `${variable}-rgb`
				return config.channelVariables?.has(variable) ||
					matchesColorVariable(variable, config.colorVariablePatterns)
					? `rgba(var(${channelName}),${formatNumber(Number(opacity) / 100)})`
					: full
			}
		)
		.replace(
			/color-mix\(in (oklab|srgb),\s*(#[0-9a-fA-F]{3,8}|[a-zA-Z]+|(?:var|rgba?|hsla?|hwb|oklch)\([^)]*\))\s+(\d+(?:\.\d+)?)%,\s*transparent\)/g,
			(_, colorSpace, color, opacity) =>
				colorToRgba(color, Number(opacity) / 100) ??
				`color-mix(in ${colorSpace}, ${color} ${opacity}%, transparent)`
		)
		.replace(
			/oklch\(\s*(\d+(?:\.\d+)?)%\s+(\d*\.?\d+|none)\s+(-?\d*\.?\d+|none)(?:deg)?(?:\s*\/\s*([^)]+))?\s*\)/g,
			(_, lightness, chroma, hue, alpha) => {
				const { red, green, blue } = oklchToRgb(
					Number(lightness) / 100,
					chroma === 'none' ? 0 : Number(chroma),
					hue === 'none' ? 0 : Number(hue)
				)
				return alpha == null
					? `rgb(${red},${green},${blue})`
					: `rgba(${red},${green},${blue},${alpha})`
			}
		)
		.replace(/oklab\(100% 0 [^/]+ \/ ([^)]+)\)/g, 'rgba(255,255,255,$1)')
}

/** 别名沿用自身作用域的通道引用，不把某个皮肤的颜色或别名替换进使用处。 */
function injectAliasColorChannels(root, channels, existingChannels) {
	const declarations = new Map()
	root.walkDecls(/^--/, (node) => {
		if (node.prop.endsWith('-rgb') || channels.has(node.prop)) return
		const list = declarations.get(node.prop) ?? []
		list.push(node)
		declarations.set(node.prop, list)
	})
	let changed = true
	while (changed) {
		changed = false
		for (const [name, nodes] of declarations) {
			const targets = nodes.map((node) => node.value.trim().match(/^var\((--[\w-]+)\)$/)?.[1])
			if (!targets.every((target) => channels.has(target))) continue
			for (const [index, node] of nodes.entries()) {
				if (!existingChannels.get(node.parent)?.has(`${name}-rgb`))
					node.cloneAfter({ prop: `${name}-rgb`, value: `var(${targets[index]}-rgb)` })
			}
			channels.add(name)
			declarations.delete(name)
			changed = true
		}
	}
}

/** 为主题颜色生成 RGB 通道变量，供任意透明度的 rgba(var(...)) 使用。 */
function injectThemeColorChannels(root, patterns, channels, existingChannels) {
	root.walkDecls((declaration) => {
		if (declaration.prop.endsWith('-rgb')) return
		if (!declaration.prop.startsWith('--') || !matchesColorVariable(declaration.prop, patterns))
			return
		const value = declaration.value.trim()
		const color = normalizeColor(value)
		if (color == null || color.alpha != null) {
			throw declaration.error(
				`colorVariables 中的 ${declaration.prop} 必须在每个作用域使用可转换的不透明 hex、rgb 或 oklch 色值；不能使用别名或半透明颜色。`
			)
		}
		channels.add(declaration.prop)
		const channelName = `${declaration.prop}-rgb`
		if (existingChannels.get(declaration.parent)?.has(channelName)) return
		declaration.cloneAfter({
			prop: channelName,
			value: `${color.red},${color.green},${color.blue}`
		})
	})
}

export function matchesColorVariable(name, patterns = []) {
	if (name == null) return false
	return patterns.some((pattern) => {
		if (typeof pattern === 'string') return pattern === name
		pattern.lastIndex = 0
		const matched = pattern.test(name)
		pattern.lastIndex = 0
		return matched
	})
}

function consumePreservedDeclaration(declaration, declarations) {
	const key = `${declaration.prop}\u0000${declaration.value}\u0000${declaration.important}`
	const count = declarations.get(key) ?? 0
	if (count === 0) return false
	if (count === 1) declarations.delete(key)
	else declarations.set(key, count - 1)
	return true
}

function formatNumber(value) {
	return `${Number(value.toFixed(6))}`
}

function colorToRgba(color, opacity) {
	const normalized = normalizeStaticColor(color)
	if (normalized == null) return null
	const alpha = formatNumber((normalized.alpha ?? 1) * opacity)
	return `rgba(${normalized.red},${normalized.green},${normalized.blue},${alpha})`
}

function normalizeStaticColor(color) {
	const parsed = normalizeColor(color)
	if (parsed || !/^(?:[a-z]+|(?:rgba?|hsla?|hwb|oklch)\([^();]*\))$/i.test(color)) return parsed
	let normalized
	transformStyleAttribute({
		code: Buffer.from('color:' + color),
		visitor: {
			Color({ type, r: red, g: green, b: blue, alpha, l, c, h }) {
				if (type === 'oklch') normalized = { ...oklchToRgb(l, c, h), alpha }
				if (type === 'rgb') {
					// Lightning CSS 把 alpha 量化为 8 位，保留函数中原写的 0.5 等精度。
					const literal = color.match(/(?:\/|,[^,]+,[^,]+,)\s*([\d.]+)(%?)\s*\)$/)
					if (literal) alpha = Number(literal[1]) / (literal[2] ? 100 : 1)
					normalized = { red, green, blue, alpha }
				}
			}
		}
	})
	return normalized
}

function normalizeColor(color) {
	const hex = color.match(/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/)
	if (hex != null) {
		const value = hex[0].slice(1)
		const expanded = value.length <= 4 ? value.replace(/(.)/g, '$1$1') : value
		return {
			red: Number.parseInt(expanded.slice(0, 2), 16),
			green: Number.parseInt(expanded.slice(2, 4), 16),
			blue: Number.parseInt(expanded.slice(4, 6), 16),
			alpha: expanded.length === 8 ? Number.parseInt(expanded.slice(6), 16) / 255 : undefined
		}
	}
	const rgba = color.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d*\.?\d+)(%?)\s*\)$/)
	if (rgba)
		return {
			red: Number(rgba[1]),
			green: Number(rgba[2]),
			blue: Number(rgba[3]),
			alpha: Number(rgba[4]) / (rgba[5] ? 100 : 1)
		}
	const rgb = color.match(/^rgb\(\s*(\d+)\s*(?:,|\s)\s*(\d+)\s*(?:,|\s)\s*(\d+)\s*\)$/)
	if (rgb != null) return { red: Number(rgb[1]), green: Number(rgb[2]), blue: Number(rgb[3]) }
	const oklch = color.match(
		/^oklch\((\d+(?:\.\d+)?)%\s+(\d*\.?\d+|none)\s+(-?\d*\.?\d+|none)(?:deg)?\)$/
	)
	if (oklch != null)
		return oklchToRgb(
			Number(oklch[1]) / 100,
			oklch[2] === 'none' ? 0 : Number(oklch[2]),
			oklch[3] === 'none' ? 0 : Number(oklch[3])
		)
	return null
}

function oklchToRgb(lightness, chroma, hue) {
	const angle = (hue * Math.PI) / 180
	const a = chroma * Math.cos(angle)
	const b = chroma * Math.sin(angle)
	const l = Math.pow(lightness + 0.3963377774 * a + 0.2158037573 * b, 3)
	const m = Math.pow(lightness - 0.1055613458 * a - 0.0638541728 * b, 3)
	const s = Math.pow(lightness - 0.0894841775 * a - 1.291485548 * b, 3)
	const red = toSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)
	const green = toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)
	const blue = toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
	return { red, green, blue }
}

function toSrgb(value) {
	const linear = Math.max(0, Math.min(1, value))
	const encoded = linear <= 0.0031308 ? 12.92 * linear : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055
	return Math.round(encoded * 255)
}
