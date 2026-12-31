/** 官方 CSS 属性与可直接扫描的完整 Tailwind class；不要动态拼接工具类。 */
export type CssCase = {
	value: string
	className: string
	note: string
	css?: string
	grid?: boolean
}
export type CssDemo = {
	property: string
	title: string
	kind: string
	category: string
	description: string
	support: string
	cases: CssCase[]
}

export const cssDemos: CssDemo[] = [
	{
		property: 'align-content',
		title: '多行交叉轴对齐',
		kind: 'align-content',
		category: '弹性布局',
		description:
			'容器有两行且保留交叉轴空余空间。Grid 的 start、end 示例适用于 Web、微信和支付宝小程序、App Vapor 5.41+。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'center', className: 'content-center', note: '' },
			{ value: 'flex-start', className: 'content-start', note: '' },
			{ value: 'flex-end', className: 'content-end', note: '' },
			{ value: 'space-between', className: 'content-between', note: '' },
			{ value: 'space-around', className: 'content-around', note: '' },
			{ value: 'stretch', className: 'content-stretch', note: '' },
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'start',
				className: '[align-content:start]',
				note: 'Grid 行整体靠上',
				grid: true
			},
			{ value: 'end', className: '[align-content:end]', note: 'Grid 行整体靠下', grid: true },
			// #endif
			// #ifdef WEB
			{ value: 'space-evenly', className: 'content-evenly', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'align-items',
		title: '子项交叉轴对齐',
		kind: 'align-items',
		category: '弹性布局',
		description:
			'stretch 需要不设置交叉轴固定尺寸。Grid 的 start、end 示例适用于 Web、微信和支付宝小程序、App Vapor 5.41+。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'center', className: 'items-center', note: '' },
			{ value: 'flex-start', className: 'items-start', note: '' },
			{ value: 'flex-end', className: 'items-end', note: '' },
			{ value: 'stretch', className: 'items-stretch', note: '' },
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'start',
				className: '[align-items:start]',
				note: 'Grid 单元格内靠上',
				grid: true
			},
			{ value: 'end', className: '[align-items:end]', note: 'Grid 单元格内靠下', grid: true },
			// #endif
			// #ifdef WEB
			{ value: 'baseline', className: 'items-baseline', note: '基线对齐仅在 Web 演示' }
			// #endif
		]
	},
	{
		property: 'align-self',
		title: '单个子项对齐',
		kind: 'align-self',
		category: '弹性布局',
		description:
			'观察蓝色子项，stretch 需要不设置交叉轴固定尺寸。Grid 的 start、end 示例适用于 Web、微信和支付宝小程序、App Vapor 5.41+。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'auto', className: 'self-auto', note: '' },
			{ value: 'center', className: 'self-center', note: '' },
			{ value: 'flex-start', className: 'self-start', note: '' },
			{ value: 'flex-end', className: 'self-end', note: '' },
			{ value: 'stretch', className: 'self-stretch', note: '' },
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'start',
				className: '[align-self:start]',
				note: 'Grid 中仅 2 号靠上',
				grid: true
			},
			{ value: 'end', className: '[align-self:end]', note: 'Grid 中仅 2 号靠下', grid: true },
			// #endif
			// #ifdef WEB
			{ value: 'baseline', className: 'self-baseline', note: '基线对齐仅在 Web 演示' }
			// #endif
		]
	},
	{
		property: 'justify-content',
		title: '主轴空间分配',
		kind: 'justify',
		category: '弹性布局',
		description:
			'Flex 中比较三个固定宽度子项之间的空间。Grid 的 start、end、stretch 示例适用于 Web、微信和支付宝小程序、App Vapor 5.41+。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'center', className: 'justify-center', note: '' },
			{ value: 'flex-start', className: 'justify-start', note: '' },
			{ value: 'flex-end', className: 'justify-end', note: '' },
			{ value: 'space-between', className: 'justify-between', note: '' },
			{ value: 'space-around', className: 'justify-around', note: '' },
			{ value: 'space-evenly', className: 'justify-evenly', note: '' },
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'start',
				className: '[justify-content:start]',
				note: 'Grid 列整体靠左',
				grid: true
			},
			{
				value: 'end',
				className: '[justify-content:end]',
				note: 'Grid 列整体靠右',
				grid: true
			},
			{
				value: 'stretch',
				className: 'justify-stretch',
				note: 'Grid 自动列平分剩余宽度',
				grid: true
			}
			// #endif
		]
	},
	{
		property: 'flex-direction',
		title: '主轴方向',
		kind: 'direction',
		category: '弹性布局',
		description: '编号保持 1、2、3，观察方向和排列顺序。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'row', className: 'flex-row', note: '' },
			{ value: 'row-reverse', className: 'flex-row-reverse', note: '' },
			{ value: 'column', className: 'flex-col', note: '' },
			{ value: 'column-reverse', className: 'flex-col-reverse', note: '' }
		]
	},
	{
		property: 'flex-wrap',
		title: '换行与反向换行',
		kind: 'wrap',
		category: '弹性布局',
		description: '六个子项的总宽度超过容器，均禁止收缩。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'nowrap', className: 'flex-nowrap', note: '' },
			{ value: 'wrap', className: 'flex-wrap', note: '' },
			{ value: 'wrap-reverse', className: 'flex-wrap-reverse', note: '' }
		]
	},
	{
		property: 'flex-flow',
		title: '方向与换行简写',
		kind: 'wrap',
		category: '弹性布局',
		description: '一次设置主轴方向与换行方式，使用 Tailwind 任意属性语法。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'row nowrap', className: '[flex-flow:row_nowrap]', note: '' },
			{ value: 'row wrap', className: '[flex-flow:row_wrap]', note: '' },
			{ value: 'row wrap-reverse', className: '[flex-flow:row_wrap-reverse]', note: '' },
			{ value: 'row-reverse wrap', className: '[flex-flow:row-reverse_wrap]', note: '' },
			{ value: 'column wrap', className: '[flex-flow:column_wrap]', note: '' },
			{ value: 'column-reverse wrap', className: '[flex-flow:column-reverse_wrap]', note: '' }
		]
	},
	{
		property: 'flex',
		title: '弹性尺寸简写',
		kind: 'flex',
		category: '弹性布局',
		description: '蓝色子项与灰色参照项共享一行；观察伸展与收缩。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '2', className: 'flex-2', note: '数字 flex 简写' },
			{ value: '50%', className: 'flex-1/2', note: '分数表示 flex-basis' },
			{ value: 'var(--demo-flex)', className: 'flex-(--demo-flex)', note: '弹性简写变量' },
			{ value: '1 1 0%', className: 'flex-1', note: '' },
			{ value: '1 1 auto', className: 'flex-auto', note: '' },
			{ value: '0 1 auto', className: 'flex-initial', note: '' },
			{ value: 'none', className: 'flex-none', note: '' },
			{ value: '2 1 80px', className: 'flex-[2_1_80px]', note: '' }
		]
	},
	{
		property: 'flex-grow',
		title: '剩余空间增长',
		kind: 'grow',
		category: '弹性布局',
		description: '三个子项初始宽度相同，蓝色子项使用当前增长系数，其他项固定为 1。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'var(--demo-grow)', className: 'grow-(--demo-grow)', note: '增长系数变量' },
			{ value: '0', className: 'grow-0', note: '' },
			{ value: '1', className: 'grow', note: '' },
			{ value: '2', className: 'grow-2', note: '' },
			{ value: '3', className: 'grow-3', note: '' },
			{ value: '0.5', className: 'grow-[0.5]', note: '' }
		]
	},
	{
		property: 'flex-shrink',
		title: '溢出时收缩',
		kind: 'shrink',
		category: '弹性布局',
		description: '三个子项的初始总宽度超过容器，蓝色子项使用当前收缩系数。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'var(--demo-shrink)',
				className: 'shrink-(--demo-shrink)',
				note: '收缩系数变量'
			},
			{ value: '0', className: 'shrink-0', note: '' },
			{ value: '1', className: 'shrink', note: '' },
			{ value: '2', className: 'shrink-2', note: '' },
			{ value: '3', className: 'shrink-3', note: '' },
			{ value: '0.5', className: 'shrink-[0.5]', note: '' }
		]
	},
	{
		property: 'flex-basis',
		title: '主轴基础尺寸',
		kind: 'basis',
		category: '弹性布局',
		description: '蓝色子项禁止伸缩，观察 px、rpx 与百分比的基础尺寸。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'var(--demo-size)', className: 'basis-(--demo-size)', note: '基础尺寸变量' },
			{ value: 'auto', className: 'basis-auto', note: '' },
			{ value: '64px', className: 'basis-64', note: '' },
			{ value: '96px', className: 'basis-96', note: '' },
			{ value: '120rpx', className: 'basis-[120rpx]', note: '' },
			{ value: '50%', className: 'basis-1/2', note: '' },
			// #ifdef WEB
			{ value: 'content', className: 'basis-[content]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'gap',
		title: '行列间距',
		kind: 'spacing-gap',
		category: '尺寸与间距',
		description: '观察换行后两排色块的行列间距。单值同时设置两个方向，双值先行后列。',
		support:
			'Web / 微信和支付宝小程序 / App Vapor 5.41+（官方标注 5.33 起支持，HX 5.39 编译有警告）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: '0px', className: 'gap-0', note: '色块紧贴' },
			{ value: '1px', className: 'gap-px', note: '' },
			{ value: '8px', className: 'gap-8', note: '' },
			{ value: '12rpx', className: 'gap-[12rpx]', note: '' },
			{ value: '5%', className: 'gap-[5%]', note: '' },
			{
				value: 'var(--demo-space)',
				className: 'gap-(--demo-space)',
				note: '间距变量为 16px'
			},
			{ value: '6px 14px', className: 'gap-[6px_14px]', note: '上下 6px、左右 14px' },
			// #endif
			// #ifdef WEB
			{ value: 'normal', className: 'gap-[normal]', note: 'Flex 中等同于零间距，仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'row-gap',
		title: '行间距',
		kind: 'spacing-gap',
		category: '尺寸与间距',
		description: '观察换行后两排色块的行间距。这里使用 Flex 换行，不依赖 Grid。',
		support:
			'Web / 微信和支付宝小程序 / App Vapor 5.41+（官方标注 5.33 起支持，HX 5.39 编译有警告）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: '0px', className: 'gap-y-0', note: '色块紧贴' },
			{ value: '1px', className: 'gap-y-px', note: '' },
			{ value: '8px', className: 'gap-y-8', note: '' },
			{ value: '12rpx', className: 'gap-y-[12rpx]', note: '' },
			{ value: '5%', className: 'gap-y-[5%]', note: '' },
			{
				value: 'var(--demo-space)',
				className: 'gap-y-(--demo-space)',
				note: '间距变量为 16px'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'normal',
				className: 'gap-y-[normal]',
				note: 'Flex 中等同于零间距，仅 Web 演示'
			}
			// #endif
		]
	},
	{
		property: 'column-gap',
		title: '列间距',
		kind: 'spacing-gap',
		category: '尺寸与间距',
		description: '观察换行后两排色块的列间距。这里使用 Flex 换行，不依赖 Grid。',
		support:
			'Web / 微信和支付宝小程序 / App Vapor 5.41+（官方标注 5.32 起支持，HX 5.39 编译有警告）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: '0px', className: 'gap-x-0', note: '色块紧贴' },
			{ value: '1px', className: 'gap-x-px', note: '' },
			{ value: '8px', className: 'gap-x-8', note: '' },
			{ value: '12rpx', className: 'gap-x-[12rpx]', note: '' },
			{ value: '5%', className: 'gap-x-[5%]', note: '' },
			{
				value: 'var(--demo-space)',
				className: 'gap-x-(--demo-space)',
				note: '间距变量为 16px'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'normal',
				className: 'gap-x-[normal]',
				note: 'Flex 中等同于零间距，仅 Web 演示'
			}
			// #endif
		]
	},
	{
		property: 'grid-template-columns',
		title: '显式列宽',
		kind: 'grid',
		category: '网格布局',
		description:
			'在网格容器上定义列轨道。观察数字块的宽度和每行可容纳的数量，fr 按比例分配剩余空间。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'repeat(2, minmax(0, 1fr))', className: 'grid-cols-2', note: '2 列等分' },
			{ value: 'repeat(3, minmax(0, 1fr))', className: 'grid-cols-3', note: '3 列等分' },
			{
				value: '64px 1fr',
				className: 'grid-cols-[64px_1fr]',
				note: '首列固定，第二列填满剩余空间'
			},
			{ value: '30% 1fr', className: 'grid-cols-[30%_1fr]', note: '' },
			{ value: 'auto 1fr', className: 'grid-cols-[auto_1fr]', note: '首列按内容确定尺寸' },
			{ value: 'max-content 1fr', className: 'grid-cols-[max-content_1fr]', note: '' },
			{ value: '1fr 2fr', className: 'grid-cols-[1fr_2fr]', note: '按 1 比 2 分配' },
			{
				value: 'minmax(64px,1fr) 2fr',
				className: 'grid-cols-[minmax(64px,1fr)_2fr]',
				note: ''
			},
			{
				value: 'fit-content(40%) 1fr',
				className: 'grid-cols-[fit-content(40%)_1fr]',
				note: '按内容收缩，设置 40% 的上限'
			},
			{
				value: 'calc(30% + 4px) 1fr',
				className: 'grid-cols-[calc(30%_+_4px)_1fr]',
				note: ''
			},
			{
				value: 'var(--demo-cols)',
				className: 'grid-cols-(--demo-cols)',
				note: '列宽变量为 1fr 2fr'
			},
			// #endif
			// #ifdef WEB
			{ value: 'none', className: 'grid-cols-none', note: '仅 Web 演示，由隐式列决定尺寸' },
			{
				value: 'min-content 1fr',
				className: 'grid-cols-[min-content_1fr]',
				note: '仅 Web 演示'
			},
			{
				value: 'subgrid',
				className: 'grid-cols-subgrid',
				note: '继承父网格的列轨道，仅 Web 演示'
			},
			{
				value: 'repeat(auto-fit,minmax(56px,1fr))',
				className: 'grid-cols-[repeat(auto-fit,minmax(56px,1fr))]',
				note: '按可用宽度自动换行，仅 Web 演示'
			}
			// #endif
		]
	},
	{
		property: 'grid-template-rows',
		title: '显式行高',
		kind: 'grid',
		category: '网格布局',
		description:
			'在网格容器上定义行轨道。观察数字块的高度和每列可容纳的数量，fr 按比例分配剩余空间。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'repeat(2, minmax(0, 1fr))', className: 'grid-rows-2', note: '2 行等分' },
			{ value: 'repeat(3, minmax(0, 1fr))', className: 'grid-rows-3', note: '3 行等分' },
			{
				value: '32px 1fr',
				className: 'grid-rows-[32px_1fr]',
				note: '首行固定，第二行填满剩余空间'
			},
			{ value: '30% 1fr', className: 'grid-rows-[30%_1fr]', note: '' },
			{ value: 'auto 1fr', className: 'grid-rows-[auto_1fr]', note: '首行按内容确定尺寸' },
			{ value: 'max-content 1fr', className: 'grid-rows-[max-content_1fr]', note: '' },
			{ value: '1fr 2fr', className: 'grid-rows-[1fr_2fr]', note: '按 1 比 2 分配' },
			{
				value: 'minmax(32px,1fr) 2fr',
				className: 'grid-rows-[minmax(32px,1fr)_2fr]',
				note: ''
			},
			{
				value: 'fit-content(40%) 1fr',
				className: 'grid-rows-[fit-content(40%)_1fr]',
				note: '按内容收缩，设置 40% 的上限'
			},
			{
				value: 'calc(30% + 4px) 1fr',
				className: 'grid-rows-[calc(30%_+_4px)_1fr]',
				note: ''
			},
			{
				value: 'var(--demo-rows)',
				className: 'grid-rows-(--demo-rows)',
				note: '行高变量为 2fr 1fr'
			},
			// #endif
			// #ifdef WEB
			{ value: 'none', className: 'grid-rows-none', note: '仅 Web 演示，由隐式行决定尺寸' },
			{
				value: 'min-content 1fr',
				className: 'grid-rows-[min-content_1fr]',
				note: '仅 Web 演示'
			},
			{
				value: 'subgrid',
				className: 'grid-rows-subgrid',
				note: '继承父网格的行轨道，仅 Web 演示'
			}
			// #endif
		]
	},
	{
		property: 'grid-auto-flow',
		title: '自动放置与回填',
		kind: 'grid',
		category: '网格布局',
		description: '在九宫格中，1、2 号各跨两格，观察 3 号是否回到前面留下的空位。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'row', className: 'grid-flow-row', note: '按行排列' },
			{ value: 'column', className: 'grid-flow-col', note: '按列排列' },
			{ value: 'dense', className: 'grid-flow-dense', note: '默认按行回填' },
			{ value: 'row dense', className: 'grid-flow-row-dense', note: '按行回填' },
			{ value: 'column dense', className: 'grid-flow-col-dense', note: '按列回填' }
			// #endif
		]
	},
	{
		property: 'grid-auto-columns',
		title: '隐式列宽',
		kind: 'grid',
		category: '网格布局',
		description: '只指定两行，按列填充。每个自动创建的列使用当前尺寸，多个尺寸依次循环。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'auto-cols-auto', note: '' },
			{ value: 'max-content', className: 'auto-cols-max', note: '按内容尺寸排列' },
			{ value: 'minmax(0, 1fr)', className: 'auto-cols-fr', note: '平分剩余空间' },
			{ value: '48px', className: 'auto-cols-[48px]', note: '' },
			{ value: '25%', className: 'auto-cols-[25%]', note: '' },
			{ value: 'fit-content(30%)', className: 'auto-cols-[fit-content(30%)]', note: '' },
			{ value: '48px 1fr', className: 'auto-cols-[48px_1fr]', note: '第 1、3 列为 48px' },
			{ value: 'calc(20% + 4px)', className: 'auto-cols-[calc(20%_+_4px)]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'auto-cols-min', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'grid-auto-rows',
		title: '隐式行高',
		kind: 'grid',
		category: '网格布局',
		description: '只指定两列，按行填充。每个自动创建的行使用当前尺寸，多个尺寸依次循环。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'auto-rows-auto', note: '' },
			{ value: 'max-content', className: 'auto-rows-max', note: '按内容尺寸排列' },
			{ value: 'minmax(0, 1fr)', className: 'auto-rows-fr', note: '平分剩余空间' },
			{ value: '32px', className: 'auto-rows-[32px]', note: '' },
			{ value: '25%', className: 'auto-rows-[25%]', note: '' },
			{ value: 'fit-content(30%)', className: 'auto-rows-[fit-content(30%)]', note: '' },
			{ value: '32px 1fr', className: 'auto-rows-[32px_1fr]', note: '第 1、3 行为 32px' },
			{ value: 'calc(20% + 4px)', className: 'auto-rows-[calc(20%_+_4px)]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'auto-rows-min', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'grid-column',
		title: '跨列与列线定位',
		kind: 'grid-item',
		category: '网格布局',
		description:
			'蓝色 2 号指定起止列线，其他项目按顺序填入空格。三列共有四条列线，-1 代表末线。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'col-auto', note: '' },
			{ value: '2', className: 'col-2', note: '从第 2 条列线开始' },
			{ value: '-2', className: '-col-2', note: '从倒数第 2 条列线开始' },
			{ value: 'span 2 / span 2', className: 'col-span-2', note: '跨两列' },
			{ value: '1 / -1', className: 'col-span-full', note: '占满三列' },
			{ value: '2 / 4', className: 'col-[2_/_4]', note: '从第 2 条列线到第 4 条' }
			// #endif
		]
	},
	{
		property: 'grid-column-start',
		title: '列起始线',
		kind: 'grid-item',
		category: '网格布局',
		description: '观察蓝色 2 号的左边缘。列线从 1 开始，负数从末线倒数。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'col-start-auto', note: '' },
			{ value: '2', className: 'col-start-2', note: '第 2 条列线' },
			{ value: '-2', className: '-col-start-2', note: '倒数第 2 条列线' },
			{ value: 'span 2', className: 'col-start-[span_2]', note: '跨两列' }
			// #endif
		]
	},
	{
		property: 'grid-column-end',
		title: '列结束线',
		kind: 'grid-item',
		category: '网格布局',
		description: '观察蓝色 2 号的右边缘。列线从 1 开始，负数从末线倒数。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'col-end-auto', note: '' },
			{ value: '3', className: 'col-end-3', note: '第 3 条列线' },
			{ value: '-1', className: '-col-end-1', note: '倒数第 1 条列线' },
			{ value: 'span 2', className: 'col-end-[span_2]', note: '跨两列' }
			// #endif
		]
	},
	{
		property: 'grid-row',
		title: '跨行与行线定位',
		kind: 'grid-item',
		category: '网格布局',
		description:
			'蓝色 2 号指定起止行线，其他项目按顺序填入空格。三行共有四条行线，-1 代表末线。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'row-auto', note: '' },
			{ value: '2', className: 'row-2', note: '从第 2 条行线开始' },
			{ value: '-2', className: '-row-2', note: '从倒数第 2 条行线开始' },
			{ value: 'span 2 / span 2', className: 'row-span-2', note: '跨两行' },
			{ value: '1 / -1', className: 'row-span-full', note: '占满三行' },
			{ value: '2 / 4', className: 'row-[2_/_4]', note: '从第 2 条行线到第 4 条' }
			// #endif
		]
	},
	{
		property: 'grid-row-start',
		title: '行起始线',
		kind: 'grid-item',
		category: '网格布局',
		description: '观察蓝色 2 号的上边缘。行线从 1 开始，负数从末线倒数。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'row-start-auto', note: '' },
			{ value: '2', className: 'row-start-2', note: '第 2 条行线' },
			{ value: '-2', className: '-row-start-2', note: '倒数第 2 条行线' },
			{ value: 'span 2', className: 'row-start-[span_2]', note: '跨两行' }
			// #endif
		]
	},
	{
		property: 'grid-row-end',
		title: '行结束线',
		kind: 'grid-item',
		category: '网格布局',
		description: '观察蓝色 2 号的下边缘。行线从 1 开始，负数从末线倒数。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'row-end-auto', note: '' },
			{ value: '3', className: 'row-end-3', note: '第 3 条行线' },
			{ value: '-1', className: '-row-end-1', note: '倒数第 1 条行线' },
			{ value: 'span 2', className: 'row-end-[span_2]', note: '跨两行' }
			// #endif
		]
	},
	{
		property: 'grid-row-gap',
		title: '网格行间距别名',
		kind: 'grid',
		category: '网格布局',
		description:
			'grid-row-gap 是 row-gap 的别名。用任意属性写法保留原属性名，观察网格的行间距。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: '0px', className: '[grid-row-gap:0px]', note: '' },
			{ value: '12px', className: '[grid-row-gap:12px]', note: '' },
			{ value: '5%', className: '[grid-row-gap:5%]', note: '' },
			{ value: 'calc(5% + 4px)', className: '[grid-row-gap:calc(5%_+_4px)]', note: '' }
			// #endif
		]
	},
	{
		property: 'grid-column-gap',
		title: '网格列间距别名',
		kind: 'grid',
		category: '网格布局',
		description:
			'grid-column-gap 是 column-gap 的别名。用任意属性写法保留原属性名，观察网格的列间距。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: '0px', className: '[grid-column-gap:0px]', note: '' },
			{ value: '12px', className: '[grid-column-gap:12px]', note: '' },
			{ value: '5%', className: '[grid-column-gap:5%]', note: '' },
			{ value: 'calc(5% + 4px)', className: '[grid-column-gap:calc(5%_+_4px)]', note: '' }
			// #endif
		]
	},
	{
		property: 'justify-items',
		title: '网格项水平对齐',
		kind: 'grid',
		category: '网格布局',
		description: '观察每个数字块在各自网格内的水平位置。子项不设置固定宽度，便于比较拉伸效果。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'start', className: 'justify-items-start', note: '' },
			{ value: 'center', className: 'justify-items-center', note: '' },
			{ value: 'end', className: 'justify-items-end', note: '' },
			{ value: 'stretch', className: 'justify-items-stretch', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'normal', className: '[justify-items:normal]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'justify-self',
		title: '单个网格项水平对齐',
		kind: 'grid-item',
		category: '网格布局',
		description: '容器默认靠左，只有蓝色 2 号使用当前对齐方式。auto 继承容器设置。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: 'auto', className: 'justify-self-auto', note: '' },
			{
				value: 'start',
				className: 'justify-self-start',
				note: 'Web 和小程序输出 flex-start，App 转为 start'
			},
			{ value: 'center', className: 'justify-self-center', note: '' },
			{
				value: 'end',
				className: 'justify-self-end',
				note: 'Web 和小程序输出 flex-end，App 转为 end'
			},
			{ value: 'stretch', className: 'justify-self-stretch', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'normal', className: '[justify-self:normal]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'order',
		title: '网格项放置顺序',
		kind: 'grid-item',
		category: '网格布局',
		description: '蓝色 2 号改变排序值，其余项目都为 0。值越小越靠前，同值保持原来的顺序。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.41+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{ value: '-9999', className: 'order-first', note: '排到最前' },
			{ value: '-1', className: '-order-1', note: '' },
			{ value: '0', className: 'order-none', note: '恢复原顺序' },
			{ value: '2', className: 'order-2', note: '' },
			{ value: '9999', className: 'order-last', note: '排到最后' },
			{ value: 'var(--demo-layer)', className: 'order-(--demo-layer)', note: '排序变量为 30' }
			// #endif
		]
	},
	{
		property: 'caret-color',
		title: '输入光标颜色',
		kind: 'caret',
		category: '文字排版',
		description: '点击输入框，输入文字或移动插入点，观察闪烁的光标。文字本身保持主题颜色。',
		support: 'Web / App Vapor 5.36+（Android、iOS、HarmonyOS）',
		cases: [
			// #if WEB || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'auto',
				className: '[caret-color:auto]',
				note: '由运行环境决定，App 示例需要 Vapor 5.41+'
			},
			// #endif
			// #if WEB || (APP && VUE3_VAPOR && uniVersion >= 5.36)
			{ value: 'oklch(63.7% 0.237 25.331)', className: 'caret-red-500', note: '' },
			{ value: 'oklch(62.3% 0.214 259.815)', className: 'caret-blue-500', note: '' },
			{ value: '#16a34a', className: 'caret-[#16a34a]', note: '' },
			{ value: 'var(--accent)', className: 'caret-(--accent)', note: '跟随浅色与深色主题' },
			{
				value: 'color-mix(in srgb, oklch(63.7% 0.237 25.331) 50%, transparent)',
				className: 'caret-red-500/50',
				note: '半透明光标，App 转为 rgba'
			},
			// #endif
			// #ifdef WEB
			{ value: 'currentColor', className: 'caret-current', note: '沿用文字颜色，仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'display',
		title: '显示与移除布局',
		kind: 'visibility',
		category: '布局与层级',
		description: 'hidden 会移除中间的蓝色元素。网格示例将六个子项排成两列。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'flex', className: 'flex', note: '' },
			{ value: 'none', className: 'hidden', note: '' },
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'grid',
				className: 'grid',
				note: '配合 grid-cols-2，App 需要 Vapor 5.41+',
				grid: true
			},
			// #endif
			// #ifdef WEB
			{
				value: 'inline-grid',
				className: 'inline-grid',
				note: '行内网格，仅 Web 演示',
				grid: true
			}
			// #endif
		]
	},
	{
		property: 'visibility',
		title: '保留位置的隐藏',
		kind: 'visibility',
		category: '布局与层级',
		description: 'invisible 隐藏蓝色元素，但仍保留它在布局中的位置。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'visible', className: 'visible', note: '' },
			{ value: 'hidden', className: 'invisible', note: '' }
		]
	},
	{
		property: 'position',
		title: '定位方式',
		kind: 'position',
		category: '布局与层级',
		description: 'relative、absolute 在预览框内演示；fixed 可通过按钮显示并关闭。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'relative', className: 'relative', note: '' },
			{ value: 'absolute', className: 'absolute', note: '' },
			{ value: 'fixed', className: 'fixed', note: '' },
			// #ifdef WEB
			{ value: 'static', className: 'static', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'sticky', className: 'sticky', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'top',
		title: '顶部偏移',
		kind: 'offset',
		category: '布局与层级',
		description: '蓝色元素使用 absolute；虚线框是其定位参照容器。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'top-px', note: '' },
			{ value: 'var(--demo-space)', className: 'top-(--demo-space)', note: '偏移变量' },
			{ value: '-8rpx', className: '-top-[8rpx]', note: '负任意值' },
			{ value: '0px', className: 'top-0', note: '' },
			{ value: '24px', className: 'top-24', note: '' },
			{ value: '40px', className: 'top-40', note: '' },
			{ value: '48rpx', className: 'top-[48rpx]', note: '' },
			{ value: '25%', className: 'top-1/4', note: '' },
			{ value: '-12px', className: '-top-12', note: '' },
			{ value: 'auto', className: 'top-auto', note: '' }
		]
	},
	{
		property: 'right',
		title: '右侧偏移',
		kind: 'offset',
		category: '布局与层级',
		description: '蓝色元素使用 absolute；虚线框是其定位参照容器。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'right-px', note: '' },
			{ value: 'var(--demo-space)', className: 'right-(--demo-space)', note: '偏移变量' },
			{ value: '-8rpx', className: '-right-[8rpx]', note: '负任意值' },
			{ value: '0px', className: 'right-0', note: '' },
			{ value: '24px', className: 'right-24', note: '' },
			{ value: '40px', className: 'right-40', note: '' },
			{ value: '48rpx', className: 'right-[48rpx]', note: '' },
			{ value: '25%', className: 'right-1/4', note: '' },
			{ value: '-12px', className: '-right-12', note: '' },
			{ value: 'auto', className: 'right-auto', note: '' }
		]
	},
	{
		property: 'bottom',
		title: '底部偏移',
		kind: 'offset',
		category: '布局与层级',
		description: '蓝色元素使用 absolute；虚线框是其定位参照容器。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'bottom-px', note: '' },
			{ value: 'var(--demo-space)', className: 'bottom-(--demo-space)', note: '偏移变量' },
			{ value: '-8rpx', className: '-bottom-[8rpx]', note: '负任意值' },
			{ value: '0px', className: 'bottom-0', note: '' },
			{ value: '24px', className: 'bottom-24', note: '' },
			{ value: '40px', className: 'bottom-40', note: '' },
			{ value: '48rpx', className: 'bottom-[48rpx]', note: '' },
			{ value: '25%', className: 'bottom-1/4', note: '' },
			{ value: '-12px', className: '-bottom-12', note: '' },
			{ value: 'auto', className: 'bottom-auto', note: '' }
		]
	},
	{
		property: 'left',
		title: '左侧偏移',
		kind: 'offset',
		category: '布局与层级',
		description: '蓝色元素使用 absolute；虚线框是其定位参照容器。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'left-px', note: '' },
			{ value: 'var(--demo-space)', className: 'left-(--demo-space)', note: '偏移变量' },
			{ value: '-8rpx', className: '-left-[8rpx]', note: '负任意值' },
			{ value: '0px', className: 'left-0', note: '' },
			{ value: '24px', className: 'left-24', note: '' },
			{ value: '40px', className: 'left-40', note: '' },
			{ value: '48rpx', className: 'left-[48rpx]', note: '' },
			{ value: '25%', className: 'left-1/4', note: '' },
			{ value: '-12px', className: '-left-12', note: '' },
			{ value: 'auto', className: 'left-auto', note: '' }
		]
	},
	{
		property: 'z-index',
		title: '叠放顺序',
		kind: 'layer',
		category: '布局与层级',
		description: '蓝色与灰色方块重叠，灰色方块的 z-index 为 10。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'var(--demo-layer)', className: 'z-(--demo-layer)', note: '层级变量' },
			// #ifdef WEB
			{ value: 'auto', className: 'z-auto', note: '' },
			// #endif
			{ value: '0', className: 'z-0', note: '' },
			{ value: '10', className: 'z-10', note: '' },
			{ value: '20', className: 'z-20', note: '' },
			{ value: '35', className: 'z-[35]', note: '' },
			{ value: '-1', className: '-z-1', note: '' }
		]
	},
	{
		property: 'overflow',
		title: '超出容器的内容',
		kind: 'overflow',
		category: '布局与层级',
		description:
			'内容高于预览容器；App 的滚动使用 scroll-view，此处只展示 CSS 允许的溢出方式。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'visible', className: 'overflow-visible', note: '' },
			{ value: 'hidden', className: 'overflow-hidden', note: '' },
			// #ifdef WEB
			{ value: 'scroll', className: 'overflow-scroll', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'auto', className: 'overflow-auto', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'clip', className: 'overflow-clip', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'pointer-events',
		title: '点击事件穿透',
		kind: 'pointer',
		category: '布局与层级',
		description: '点击蓝色覆盖层，观察反馈来自覆盖层还是下方按钮。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'auto', className: 'pointer-events-auto', note: '' },
			{ value: 'none', className: 'pointer-events-none', note: '' }
		]
	},
	{
		property: 'box-sizing',
		title: '盒模型尺寸',
		kind: 'box-sizing',
		category: '尺寸与间距',
		description: '声明宽度为 160px，内边距 16px、边框 4px；参照线宽度为 160px。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'border-box', className: 'box-border', note: '' },
			{ value: 'content-box', className: 'box-content', note: '' }
		]
	},
	{
		property: 'width',
		title: '宽度',
		kind: 'size',
		category: '尺寸与间距',
		description: '浅色区域提供明确的父级宽高；auto 按内容或父级布局计算。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '160px',
				className: 'w-3xs',
				note: '模板自定义命名尺寸；其他等级使用相同语法'
			},
			{
				value: '200px',
				className: 'w-2xs',
				note: '模板自定义命名尺寸；其他等级使用相同语法'
			},
			{ value: '1px', className: 'w-px', note: '固定 1px，不受 --spacing 影响' },
			{
				value: '1.5px',
				className: 'w-1.5',
				note: '数字工具类支持小数，本模板 --spacing 为 1px'
			},
			{ value: '33.3333333333%', className: 'w-1/3', note: '任意分数，无需枚举全部分母' },
			{ value: '66.6666666667%', className: 'w-2/3', note: '' },
			{ value: '75%', className: 'w-3/4', note: '' },
			{
				value: '64px',
				className: 'size-64',
				note: '同时设置宽高',
				css: 'width: 64px;\nheight: 64px;'
			},
			{
				value: '50%',
				className: 'size-1/2',
				note: '同时设置宽高百分比',
				css: 'width: 50%;\nheight: 50%;'
			},
			{
				value: '100%',
				className: 'size-full',
				note: '填满有明确尺寸的父容器',
				css: 'width: 100%;\nheight: 100%;'
			},
			{
				value: 'var(--demo-size)',
				className: 'size-(--demo-size)',
				note: '宽高共享一个变量',
				css: 'width: var(--demo-size);\nheight: var(--demo-size);'
			},
			{
				value: '80rpx',
				className: 'size-[80rpx]',
				note: '宽高任意值',
				css: 'width: 80rpx;\nheight: 80rpx;'
			},
			{ value: '64px', className: 'w-64', note: '' },
			{ value: '112px', className: 'w-112', note: '' },
			{ value: '160rpx', className: 'w-[160rpx]', note: '' },
			{ value: '50%', className: 'w-1/2', note: '' },
			{ value: '100%', className: 'w-full', note: '' },
			{ value: 'auto', className: 'w-auto', note: '' },
			{ value: 'var(--demo-size)', className: 'w-(--demo-size)', note: '' },
			{ value: 'calc(48px + 32px)', className: 'w-[calc(48px+32px)]', note: '' },
			// #ifdef WEB
			{ value: 'fit-content', className: 'w-fit', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'w-min', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'max-content', className: 'w-max', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'height',
		title: '高度',
		kind: 'size',
		category: '尺寸与间距',
		description: '浅色区域提供明确的父级宽高；auto 按内容或父级布局计算。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'h-px', note: '固定 1px，不受 --spacing 影响' },
			{
				value: '1.5px',
				className: 'h-1.5',
				note: '数字工具类支持小数，本模板 --spacing 为 1px'
			},
			{ value: '33.3333333333%', className: 'h-1/3', note: '任意分数，无需枚举全部分母' },
			{ value: '66.6666666667%', className: 'h-2/3', note: '' },
			{ value: '75%', className: 'h-3/4', note: '' },
			{
				value: '64px',
				className: 'size-64',
				note: '同时设置宽高',
				css: 'width: 64px;\nheight: 64px;'
			},
			{
				value: '50%',
				className: 'size-1/2',
				note: '同时设置宽高百分比',
				css: 'width: 50%;\nheight: 50%;'
			},
			{
				value: '100%',
				className: 'size-full',
				note: '填满有明确尺寸的父容器',
				css: 'width: 100%;\nheight: 100%;'
			},
			{
				value: 'var(--demo-size)',
				className: 'size-(--demo-size)',
				note: '宽高共享一个变量',
				css: 'width: var(--demo-size);\nheight: var(--demo-size);'
			},
			{
				value: '80rpx',
				className: 'size-[80rpx]',
				note: '宽高任意值',
				css: 'width: 80rpx;\nheight: 80rpx;'
			},
			{ value: '64px', className: 'h-64', note: '' },
			{ value: '112px', className: 'h-112', note: '' },
			{ value: '160rpx', className: 'h-[160rpx]', note: '' },
			{ value: '50%', className: 'h-1/2', note: '' },
			{ value: '100%', className: 'h-full', note: '' },
			{ value: 'auto', className: 'h-auto', note: '' },
			{ value: 'var(--demo-size)', className: 'h-(--demo-size)', note: '' },
			{ value: 'calc(48px + 32px)', className: 'h-[calc(48px+32px)]', note: '' },
			// #ifdef WEB
			{ value: 'fit-content', className: 'h-fit', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'h-min', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'max-content', className: 'h-max', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'min-width',
		title: '最小宽度',
		kind: 'constraint',
		category: '尺寸与间距',
		description: '最小尺寸使用小于限制值的基础尺寸，最大尺寸使用大于限制值的基础尺寸。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '0px', className: 'min-w-0', note: '' },
			// #ifdef WEB
			{
				value: '100%',
				className: 'min-w-full',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			// #ifdef WEB
			{
				value: '50%',
				className: 'min-w-1/2',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			{ value: 'var(--demo-size)', className: 'min-w-(--demo-size)', note: '约束尺寸变量' },
			{
				value: '160px',
				className: 'min-w-3xs',
				note: '模板自定义命名尺寸；其他等级使用相同语法'
			},
			{
				value: '200px',
				className: 'min-w-2xs',
				note: '模板自定义命名尺寸；其他等级使用相同语法'
			},
			{ value: '64px', className: 'min-w-64', note: '' },
			{ value: '112px', className: 'min-w-112', note: '' },
			{ value: '160rpx', className: 'min-w-[160rpx]', note: '' },
			// #ifdef WEB
			{ value: 'fit-content', className: 'min-w-fit', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'min-w-min', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'max-content', className: 'min-w-max', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'auto', className: 'min-w-auto', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'max-width',
		title: '最大宽度',
		kind: 'constraint',
		category: '尺寸与间距',
		description: '最小尺寸使用小于限制值的基础尺寸，最大尺寸使用大于限制值的基础尺寸。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '0px', className: 'max-w-0', note: '' },
			// #ifdef WEB
			{
				value: '100%',
				className: 'max-w-full',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			// #ifdef WEB
			{
				value: '50%',
				className: 'max-w-1/2',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			{ value: 'var(--demo-size)', className: 'max-w-(--demo-size)', note: '约束尺寸变量' },
			{
				value: '160px',
				className: 'max-w-3xs',
				note: '模板自定义命名尺寸；其他等级使用相同语法'
			},
			{
				value: '200px',
				className: 'max-w-2xs',
				note: '模板自定义命名尺寸；其他等级使用相同语法'
			},
			{ value: '64px', className: 'max-w-64', note: '' },
			{ value: '112px', className: 'max-w-112', note: '' },
			{ value: '160rpx', className: 'max-w-[160rpx]', note: '' },
			// #ifdef WEB
			{ value: 'fit-content', className: 'max-w-fit', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'max-w-min', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'max-content', className: 'max-w-max', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'none', className: 'max-w-none', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'min-height',
		title: '最小高度',
		kind: 'constraint',
		category: '尺寸与间距',
		description: '最小尺寸使用小于限制值的基础尺寸，最大尺寸使用大于限制值的基础尺寸。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '0px', className: 'min-h-0', note: '' },
			// #ifdef WEB
			{
				value: '100%',
				className: 'min-h-full',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			// #ifdef WEB
			{
				value: '50%',
				className: 'min-h-1/2',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			{ value: 'var(--demo-size)', className: 'min-h-(--demo-size)', note: '约束尺寸变量' },
			{ value: '64px', className: 'min-h-64', note: '' },
			{ value: '112px', className: 'min-h-112', note: '' },
			{ value: '160rpx', className: 'min-h-[160rpx]', note: '' },
			// #ifdef WEB
			{ value: 'fit-content', className: 'min-h-fit', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'min-h-min', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'max-content', className: 'min-h-max', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'auto', className: 'min-h-auto', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'max-height',
		title: '最大高度',
		kind: 'constraint',
		category: '尺寸与间距',
		description: '最小尺寸使用小于限制值的基础尺寸，最大尺寸使用大于限制值的基础尺寸。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '0px', className: 'max-h-0', note: '' },
			// #ifdef WEB
			{
				value: '100%',
				className: 'max-h-full',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			// #ifdef WEB
			{
				value: '50%',
				className: 'max-h-1/2',
				note: '此示例仅在 Web 展示，App Vapor 5.41+ 也支持百分比'
			},
			// #endif
			{ value: 'var(--demo-size)', className: 'max-h-(--demo-size)', note: '约束尺寸变量' },
			{ value: '64px', className: 'max-h-64', note: '' },
			{ value: '112px', className: 'max-h-112', note: '' },
			{ value: '160rpx', className: 'max-h-[160rpx]', note: '' },
			// #ifdef WEB
			{ value: 'fit-content', className: 'max-h-fit', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'min-content', className: 'max-h-min', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'max-content', className: 'max-h-max', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'none', className: 'max-h-none', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'margin',
		title: '外边距',
		kind: 'margin',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。auto 观察可分配的剩余空间。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '8px 24px',
				className: 'my-8 mx-24',
				note: '双轴工具类；App 转为上下、左右物理属性',
				css: 'margin-block: 8px;\nmargin-inline: 24px;'
			},
			{
				value: 'auto',
				className: 'mx-auto',
				note: '左右居中；App 转为 margin-left/right',
				css: 'margin-inline: auto;'
			},
			{ value: '-8px', className: '-mx-8', note: '双轴负间距', css: 'margin-inline: -8px;' },
			{ value: '1px', className: 'm-px', note: '固定 1px' },
			{ value: '1.5px', className: 'm-1.5', note: '小数间距' },
			{ value: '0px', className: 'm-0', note: '' },
			{ value: '8px', className: 'm-8', note: '' },
			{ value: '24px', className: 'm-24', note: '' },
			{ value: '18px', className: 'm-18', note: '' },
			{ value: '32rpx', className: 'm-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'm-(--demo-space)', note: '' },
			{ value: '8px 24px', className: '[margin:8px_24px]', note: '' },
			{ value: '8px 16px 24px', className: '[margin:8px_16px_24px]', note: '' },
			{ value: '8px 16px 24px 32px', className: '[margin:8px_16px_24px_32px]', note: '' },
			{ value: '-8px', className: '-m-8', note: '' },
			{ value: 'auto', className: 'm-auto', note: '' }
		]
	},
	{
		property: 'margin-top',
		title: '顶部外边距',
		kind: 'margin',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。auto 观察可分配的剩余空间。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'mt-px', note: '固定 1px' },
			{ value: '1.5px', className: 'mt-1.5', note: '小数间距' },
			{ value: '0px', className: 'mt-0', note: '' },
			{ value: '8px', className: 'mt-8', note: '' },
			{ value: '24px', className: 'mt-24', note: '' },
			{ value: '18px', className: 'mt-18', note: '' },
			{ value: '32rpx', className: 'mt-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'mt-(--demo-space)', note: '' },
			{ value: '-8px', className: '-mt-8', note: '' },
			{ value: 'auto', className: 'mt-auto', note: '' }
		]
	},
	{
		property: 'margin-right',
		title: '右侧外边距',
		kind: 'margin',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。auto 观察可分配的剩余空间。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'mr-px', note: '固定 1px' },
			{ value: '1.5px', className: 'mr-1.5', note: '小数间距' },
			{ value: '0px', className: 'mr-0', note: '' },
			{ value: '8px', className: 'mr-8', note: '' },
			{ value: '24px', className: 'mr-24', note: '' },
			{ value: '18px', className: 'mr-18', note: '' },
			{ value: '32rpx', className: 'mr-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'mr-(--demo-space)', note: '' },
			{ value: '-8px', className: '-mr-8', note: '' },
			{ value: 'auto', className: 'mr-auto', note: '' }
		]
	},
	{
		property: 'margin-bottom',
		title: '底部外边距',
		kind: 'margin',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。auto 观察可分配的剩余空间。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'mb-px', note: '固定 1px' },
			{ value: '1.5px', className: 'mb-1.5', note: '小数间距' },
			{ value: '0px', className: 'mb-0', note: '' },
			{ value: '8px', className: 'mb-8', note: '' },
			{ value: '24px', className: 'mb-24', note: '' },
			{ value: '18px', className: 'mb-18', note: '' },
			{ value: '32rpx', className: 'mb-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'mb-(--demo-space)', note: '' },
			{ value: '-8px', className: '-mb-8', note: '' },
			{ value: 'auto', className: 'mb-auto', note: '' }
		]
	},
	{
		property: 'margin-left',
		title: '左侧外边距',
		kind: 'margin',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。auto 观察可分配的剩余空间。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'ml-px', note: '固定 1px' },
			{ value: '1.5px', className: 'ml-1.5', note: '小数间距' },
			{ value: '0px', className: 'ml-0', note: '' },
			{ value: '8px', className: 'ml-8', note: '' },
			{ value: '24px', className: 'ml-24', note: '' },
			{ value: '18px', className: 'ml-18', note: '' },
			{ value: '32rpx', className: 'ml-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'ml-(--demo-space)', note: '' },
			{ value: '-8px', className: '-ml-8', note: '' },
			{ value: 'auto', className: 'ml-auto', note: '' }
		]
	},
	{
		property: 'padding',
		title: '内边距',
		kind: 'padding',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '8px 24px',
				className: 'py-8 px-24',
				note: '双轴工具类；App 转为上下、左右物理属性',
				css: 'padding-block: 8px;\npadding-inline: 24px;'
			},
			{
				value: 'var(--demo-space)',
				className: 'px-(--demo-space)',
				note: '双轴变量',
				css: 'padding-inline: var(--demo-space);'
			},
			{
				value: '24rpx',
				className: 'py-[24rpx]',
				note: '双轴任意值',
				css: 'padding-block: 24rpx;'
			},
			{ value: '1px', className: 'p-px', note: '固定 1px' },
			{ value: '1.5px', className: 'p-1.5', note: '小数间距' },
			{ value: '0px', className: 'p-0', note: '' },
			{ value: '8px', className: 'p-8', note: '' },
			{ value: '24px', className: 'p-24', note: '' },
			{ value: '18px', className: 'p-18', note: '' },
			{ value: '32rpx', className: 'p-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'p-(--demo-space)', note: '' },
			{ value: '8px 24px', className: '[padding:8px_24px]', note: '' },
			{ value: '8px 16px 24px', className: '[padding:8px_16px_24px]', note: '' },
			{ value: '8px 16px 24px 32px', className: '[padding:8px_16px_24px_32px]', note: '' }
		]
	},
	{
		property: 'padding-top',
		title: '顶部内边距',
		kind: 'padding',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'pt-px', note: '固定 1px' },
			{ value: '1.5px', className: 'pt-1.5', note: '小数间距' },
			{ value: '0px', className: 'pt-0', note: '' },
			{ value: '8px', className: 'pt-8', note: '' },
			{ value: '24px', className: 'pt-24', note: '' },
			{ value: '18px', className: 'pt-18', note: '' },
			{ value: '32rpx', className: 'pt-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'pt-(--demo-space)', note: '' }
		]
	},
	{
		property: 'padding-right',
		title: '右侧内边距',
		kind: 'padding',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'pr-px', note: '固定 1px' },
			{ value: '1.5px', className: 'pr-1.5', note: '小数间距' },
			{ value: '0px', className: 'pr-0', note: '' },
			{ value: '8px', className: 'pr-8', note: '' },
			{ value: '24px', className: 'pr-24', note: '' },
			{ value: '18px', className: 'pr-18', note: '' },
			{ value: '32rpx', className: 'pr-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'pr-(--demo-space)', note: '' }
		]
	},
	{
		property: 'padding-bottom',
		title: '底部内边距',
		kind: 'padding',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'pb-px', note: '固定 1px' },
			{ value: '1.5px', className: 'pb-1.5', note: '小数间距' },
			{ value: '0px', className: 'pb-0', note: '' },
			{ value: '8px', className: 'pb-8', note: '' },
			{ value: '24px', className: 'pb-24', note: '' },
			{ value: '18px', className: 'pb-18', note: '' },
			{ value: '32rpx', className: 'pb-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'pb-(--demo-space)', note: '' }
		]
	},
	{
		property: 'padding-left',
		title: '左侧内边距',
		kind: 'padding',
		category: '尺寸与间距',
		description: '浅色区域标记空间，蓝色区域标记内容。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'pl-px', note: '固定 1px' },
			{ value: '1.5px', className: 'pl-1.5', note: '小数间距' },
			{ value: '0px', className: 'pl-0', note: '' },
			{ value: '8px', className: 'pl-8', note: '' },
			{ value: '24px', className: 'pl-24', note: '' },
			{ value: '18px', className: 'pl-18', note: '' },
			{ value: '32rpx', className: 'pl-[32rpx]', note: '' },
			{ value: 'var(--demo-space)', className: 'pl-(--demo-space)', note: '' }
		]
	},
	{
		property: 'background-color',
		title: '背景颜色',
		kind: 'paint',
		category: '背景与效果',
		description:
			'用 red-500、blue-500 演示命名颜色，色阶可换为 50–950；补充 /透明度、任意值和变量。主题 oklch 在 App 由插件转为 sRGB；透明色会透出下方背景。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'bg-red-500',
				note: '命名颜色；色阶可换为 50–950'
			},
			{
				value: 'oklch(62.3% 0.214 259.815)',
				className: 'bg-blue-500',
				note: '命名颜色；色阶可换为 50–950'
			},
			{
				value: 'var(--color-red-500) !important',
				className: 'bg-red-500!',
				note: 'Tailwind v4 使用后缀 ! 提高声明优先级'
			},
			// #ifdef WEB
			{
				value: 'inherit',
				className: 'bg-inherit',
				note: '仅 Web；当前 App SDK 未保留继承色关键字'
			},
			{
				value: 'currentColor',
				className: 'bg-current',
				note: '仅 Web；当前 App SDK 未保留 currentColor'
			},
			// #endif
			{
				value: 'color-mix(in oklab, var(--color-red-500) 50%, transparent)',
				className: 'bg-red-500/50',
				note: '/50 只改变当前颜色透明度'
			},
			{
				value: 'color-mix(in oklab, var(--color-red-500) 35%, transparent)',
				className: 'bg-red-500/[35%]',
				note: '方括号透明度修饰符'
			},
			{
				value: 'color-mix(in oklab, #2563eb 50%, transparent)',
				className: 'bg-[#2563eb]/50',
				note: '任意颜色也可以附加透明度'
			},
			{
				value: 'var(--accent)',
				className: 'bg-(color:--accent)',
				note: '颜色类型提示；括号是 var() 的简写'
			},
			{ value: '#2563eb', className: 'bg-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'bg-[#0d9488]', note: '' },
			{ value: 'rgb(234,88,12)', className: 'bg-[rgb(234,88,12)]', note: '' },
			{ value: 'rgba(37,99,235,0.35)', className: 'bg-[rgba(37,99,235,0.35)]', note: '' },
			{ value: 'transparent', className: 'bg-transparent', note: '' },
			{ value: 'var(--brand)', className: 'bg-brand', note: '' },
			{ value: 'var(--accent)', className: 'bg-(--accent)', note: '' }
		]
	},
	{
		property: 'color',
		title: '文字颜色',
		kind: 'text',
		category: '背景与效果',
		description:
			'用 red-500、blue-500 演示命名颜色，色阶可换为 50–950；补充 /透明度、任意值和变量。主题 oklch 在 App 由插件转为 sRGB；文字同时在浅底和深底预览，便于比较。',
		support: 'Web / 微信和支付宝小程序 / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'text-red-500',
				note: '命名颜色；色阶可换为 50–950'
			},
			{
				value: 'oklch(62.3% 0.214 259.815)',
				className: 'text-blue-500',
				note: '命名颜色；色阶可换为 50–950'
			},
			// #if WEB || MP-WEIXIN || MP-ALIPAY
			{
				value: 'var(--color-blue-400)',
				className: 'dark:text-blue-400',
				note: '系统深色模式下生效；示例已在 manifest.json 开启 darkmode'
			},
			// #endif
			{
				value: 'var(--color-red-500) !important',
				className: 'text-red-500!',
				note: 'Tailwind v4 使用后缀 ! 提高声明优先级'
			},
			// #ifdef WEB
			{
				value: 'inherit',
				className: 'text-inherit',
				note: '仅 Web；当前 App SDK 未保留继承色关键字'
			},
			// #endif
			// #if WEB || MP-WEIXIN || MP-ALIPAY
			{
				value: 'var(--color-red-500)',
				className: 'md:text-red-500',
				note: '视口达到默认 md 断点 48rem 后生效，App Vapor 5.41+ 对应 768px'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'var(--color-blue-500)',
				className: '[&]:text-blue-500',
				note: '任意变体，& 表示当前元素'
			},
			// #endif
			{
				value: 'color-mix(in oklab, var(--color-red-500) 50%, transparent)',
				className: 'text-red-500/50',
				note: '/50 只改变当前颜色透明度'
			},
			{
				value: 'color-mix(in oklab, var(--color-red-500) 35%, transparent)',
				className: 'text-red-500/[35%]',
				note: '方括号透明度修饰符'
			},
			{
				value: 'color-mix(in oklab, #2563eb 50%, transparent)',
				className: 'text-[#2563eb]/50',
				note: '任意颜色也可以附加透明度'
			},
			{
				value: 'var(--accent)',
				className: 'text-(color:--accent)',
				note: '颜色类型提示；括号是 var() 的简写'
			},
			{ value: '#2563eb', className: 'text-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'text-[#0d9488]', note: '' },
			{ value: 'rgb(234,88,12)', className: 'text-[rgb(234,88,12)]', note: '' },
			{ value: 'rgba(37,99,235,0.35)', className: 'text-[rgba(37,99,235,0.35)]', note: '' },
			{ value: 'transparent', className: 'text-transparent', note: '' },
			{ value: 'var(--brand)', className: 'text-brand', note: '' },
			{ value: 'var(--accent)', className: 'text-(--accent)', note: '' },
			// #ifdef WEB
			{ value: 'currentColor', className: 'text-current', note: '' }
			// #endif
		]
	},
	{
		property: 'background',
		title: '背景简写',
		kind: 'paint',
		category: '背景与效果',
		description: '颜色与线性渐变可用任意属性写法；图片附着方式仅在 Web 演示。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '#2563eb', className: '[background:#2563eb]', note: '' },
			{
				value: 'rgba(13,148,136,0.4)',
				className: '[background:rgba(13,148,136,0.4)]',
				note: ''
			},
			{
				value: 'linear-gradient(to right,#2563eb,#14b8a6)',
				className: '[background:linear-gradient(to_right,#2563eb,#14b8a6)]',
				note: ''
			},
			// #ifdef WEB
			{
				value: 'fixed',
				className: '[background:linear-gradient(to_right,#2563eb,#14b8a6)_fixed]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'local',
				className: '[background:linear-gradient(to_right,#2563eb,#14b8a6)_local]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'scroll',
				className: '[background:linear-gradient(to_right,#2563eb,#14b8a6)_scroll]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{ value: 'none', className: '[background:none]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'background-image',
		title: '线性渐变背景',
		kind: 'paint',
		category: '背景与效果',
		description:
			'可直接指定渐变值。App Vapor 5.41+、Web、微信和支付宝小程序也可组合方向、颜色和色标位置。',
		support: 'Web / 微信和支付宝小程序 / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'var(--demo-gradient)',
				className: 'bg-(image:--demo-gradient)',
				note: '图片类型提示，变量值使用已支持的线性渐变'
			},
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'linear-gradient(to top, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-t from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to top right, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-tr from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to right, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-r from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to bottom right, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-br from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to bottom, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-b from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to bottom left, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-bl from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to left, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-l from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to top left, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-to-tl from-blue-500 to-teal-500',
				note: '方向 + from/to 色标'
			},
			{
				value: 'linear-gradient(to right, var(--color-blue-500), var(--color-purple-500), var(--color-teal-500))',
				className: 'bg-linear-to-r from-blue-500 via-purple-500 to-teal-500',
				note: '三色渐变'
			},
			{
				value: 'linear-gradient(to right, var(--color-blue-500) 10%, var(--color-purple-500) 50%, var(--color-teal-500) 90%)',
				className:
					'bg-linear-to-r from-blue-500 from-10% via-purple-500 via-50% to-teal-500 to-90%',
				note: '色标位置'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'linear-gradient(45deg in srgb, var(--color-blue-500), var(--color-teal-500))',
				className: 'bg-linear-45/srgb from-blue-500 to-teal-500',
				note: '角度与颜色空间修饰符'
			},
			// #endif
			{
				value: 'linear-gradient(to right,#2563eb,#14b8a6)',
				className: 'bg-[linear-gradient(to_right,#2563eb,#14b8a6)]',
				note: ''
			},
			{
				value: 'linear-gradient(to bottom,#2563eb,#14b8a6)',
				className: 'bg-[linear-gradient(to_bottom,#2563eb,#14b8a6)]',
				note: ''
			},
			// #ifdef WEB
			{
				value: 'linear-gradient(45deg,#2563eb,#8b5cf6)',
				className: 'bg-[linear-gradient(45deg,#2563eb,#8b5cf6)]',
				note: ''
			},
			// #endif
			{
				value: 'linear-gradient(to right,#2563eb 0%,#14b8a6 50%,#f59e0b 100%)',
				className: 'bg-[linear-gradient(to_right,#2563eb_0%,#14b8a6_50%,#f59e0b_100%)]',
				note: ''
			},
			{ value: 'none', className: 'bg-none', note: '' }
		]
	},
	{
		property: 'background-clip',
		title: '背景绘制区域',
		kind: 'clip',
		category: '背景与效果',
		description: '半透明粗边框和内边距让三个背景区域的差异可见。',
		support: 'Web；官方 Android 支持范围不适用于当前 Vapor 示例',
		cases: [
			// #ifdef WEB
			{ value: 'border-box', className: 'bg-clip-border', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'padding-box', className: 'bg-clip-padding', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'content-box', className: 'bg-clip-content', note: '' }
			// #endif
		]
	},
	{
		property: 'opacity',
		title: '透明度',
		kind: 'paint',
		category: '背景与效果',
		description: '透明度同时作用于蓝色背景和文字。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '0.35', className: 'opacity-35', note: '数字透明度不需要任意值' },
			{
				value: 'var(--demo-opacity)',
				className: 'opacity-(--demo-opacity)',
				note: '整体透明度变量'
			},
			{ value: '0.0', className: 'opacity-0', note: '' },
			{ value: '0.25', className: 'opacity-25', note: '' },
			{ value: '0.5', className: 'opacity-50', note: '' },
			{ value: '0.75', className: 'opacity-75', note: '' },
			{ value: '1.0', className: 'opacity-100', note: '' },
			{ value: '0.35', className: 'opacity-[0.35]', note: '' }
		]
	},
	{
		property: 'box-shadow',
		title: '盒子阴影',
		kind: 'shadow',
		category: '背景与效果',
		description:
			'下方列出 Tailwind 原始值。多层外阴影在 App 上只显示第一层。Android 和 iOS 的 Vapor 5.41+ 示例也可预览阴影颜色、内阴影和外环。预览使用不透明底色，避免 iOS 透明背景差异。',
		support:
			'Web / 微信和支付宝小程序 / Android / iOS / HarmonyOS；HarmonyOS 不支持 inset 和扩散半径；App 仅预览单层阴影',
		cases: [
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && !APP-HARMONY && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: '0 10px 15px -3px rgb(0 0 0 / 0.5), 0 4px 6px -4px rgb(0 0 0 / 0.5)',
				className: 'shadow-lg/50',
				note: '阴影尺寸上的 /50 将默认阴影透明度设为 50%'
			},
			{
				value: '0 10px 15px -3px color-mix(in oklab, var(--color-blue-500) 50%, transparent), 0 4px 6px -4px color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'shadow-lg shadow-blue-500/50',
				note: '颜色类须搭配阴影尺寸'
			},
			// #endif
			// #if WEB || MP-WEIXIN || MP-ALIPAY
			{
				value: '0 10px 15px -3px var(--accent), 0 4px 6px -4px var(--accent)',
				className: 'shadow-lg shadow-(color:--accent)',
				note: '阴影颜色变量'
			},
			// #endif
			// #if WEB || MP-WEIXIN || MP-ALIPAY || (APP && !APP-HARMONY && VUE3_VAPOR && uniVersion >= 5.41)
			{
				value: 'inset 0 1px rgb(0 0 0 / 0.05)',
				className: 'inset-shadow-2xs',
				note: 'HarmonyOS 不支持 inset'
			},
			{
				value: 'inset 0 1px 1px rgb(0 0 0 / 0.05)',
				className: 'inset-shadow-xs',
				note: 'HarmonyOS 不支持 inset'
			},
			{
				value: 'inset 0 2px 4px rgb(0 0 0 / 0.05)',
				className: 'inset-shadow-sm',
				note: 'HarmonyOS 不支持 inset'
			},
			{
				value: 'inset 0 2px 4px color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'inset-shadow-sm inset-shadow-blue-500/50',
				note: '内阴影颜色'
			},
			{ value: 'inset 0 0 #0000', className: 'inset-shadow-none', note: '移除内阴影' },
			{
				value: '0 0 0 2px var(--color-blue-500)',
				className: 'ring-2 ring-blue-500',
				note: 'ring 通过 box-shadow 实现，不占用边框空间'
			},
			{
				value: '0 0 0 4px color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'ring-4 ring-blue-500/50',
				note: 'ring 宽度与颜色透明度'
			},
			{
				value: 'inset 0 0 0 2px var(--color-blue-500)',
				className: 'inset-ring-2 inset-ring-blue-500',
				note: '内环'
			},
			// #endif
			// #if WEB || MP-WEIXIN || MP-ALIPAY
			{
				value: '0 0 0 2px var(--color-blue-500), 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
				className: 'shadow-lg ring-2 ring-blue-500',
				note: '外阴影与 ring 组合'
			},
			// #endif
			// #ifndef APP-HARMONY
			{
				value: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
				className: 'shadow-sm',
				note: '包含扩散半径，HarmonyOS 不支持'
			},
			{
				value: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
				className: 'shadow-md',
				note: '包含扩散半径，HarmonyOS 不支持'
			},
			{
				value: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
				className: 'shadow-lg',
				note: '包含扩散半径，HarmonyOS 不支持'
			},
			{
				value: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
				className: 'shadow-xl',
				note: '包含扩散半径，HarmonyOS 不支持'
			},
			{
				value: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
				className: 'shadow-2xl',
				note: '包含扩散半径，HarmonyOS 不支持'
			},
			// #endif
			{ value: '0 1px rgb(0 0 0 / 0.05)', className: 'shadow-2xs', note: '命名外阴影' },
			{ value: '0 1px 2px 0 rgb(0 0 0 / 0.05)', className: 'shadow-xs', note: '命名外阴影' },
			{
				value: 'var(--demo-shadow)',
				className: 'shadow-(--demo-shadow)',
				note: '自定义阴影变量；不包含扩散半径'
			},
			{
				value: '0 4px 12px rgba(15,23,42,0.16)',
				className: 'shadow-[0_4px_12px_rgba(15,23,42,0.16)]',
				note: ''
			},
			{ value: '6px 6px 0 #2563eb', className: 'shadow-[6px_6px_0_#2563eb]', note: '' },
			{
				value: '0 0 16px rgba(13,148,136,0.5)',
				className: 'shadow-[0_0_16px_rgba(13,148,136,0.5)]',
				note: ''
			},
			{ value: 'none', className: 'shadow-none', note: '' },
			// #ifndef APP-HARMONY
			{
				value: 'inset 0 0 12px rgba(15,23,42,0.3)',
				className: 'shadow-[inset_0_0_12px_rgba(15,23,42,0.3)]',
				note: '任意值内阴影；HarmonyOS 不支持 inset'
			}
			// #endif
		]
	},
	{
		property: 'backdrop-filter',
		title: '背景高斯模糊',
		kind: 'backdrop',
		category: '背景与效果',
		description:
			'半透明覆盖层后方放置彩色文字与色块，便于观察 blur。不对演示元素设置 flatten。',
		support: 'Web / 微信和支付宝小程序 / App Vapor 5.25+；部分值存在端差异',
		cases: [
			{ value: 'blur(4px)', className: 'backdrop-blur-xs', note: '命名背景模糊' },
			{ value: 'blur(8px)', className: 'backdrop-blur-sm', note: '命名背景模糊' },
			{ value: 'blur(12px)', className: 'backdrop-blur-md', note: '命名背景模糊' },
			{ value: 'blur(16px)', className: 'backdrop-blur-lg', note: '命名背景模糊' },
			{ value: 'blur(24px)', className: 'backdrop-blur-xl', note: '命名背景模糊' },
			{ value: 'blur(40px)', className: 'backdrop-blur-2xl', note: '命名背景模糊' },
			{ value: 'blur(64px)', className: 'backdrop-blur-3xl', note: '命名背景模糊' },
			// #if WEB || MP-WEIXIN || MP-ALIPAY
			{
				value: 'blur(8px) brightness(125%)',
				className: 'backdrop-blur-sm backdrop-brightness-125',
				note: '模糊和亮度同时生效'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'blur(0)',
				className: 'backdrop-blur-none',
				note: '移除背景模糊；App 使用下方 [backdrop-filter:none]'
			},
			// #endif
			{
				value: 'blur(var(--demo-blur))',
				className: 'backdrop-blur-(--demo-blur)',
				note: '模糊半径变量'
			},
			{ value: 'blur(0px)', className: 'backdrop-blur-[0px]', note: '' },
			{ value: 'blur(4px)', className: 'backdrop-blur-[4px]', note: '' },
			{ value: 'blur(12px)', className: 'backdrop-blur-[12px]', note: '' },
			{ value: 'none', className: '[backdrop-filter:none]', note: '' }
		]
	},
	{
		property: 'border',
		title: '四边边框简写',
		kind: 'border',
		category: '边框与圆角',
		description: '使用任意属性明确声明宽度、样式和颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px solid #2563eb', className: '[border:1px_solid_#2563eb]', note: '' },
			{ value: '4px dashed #2563eb', className: '[border:4px_dashed_#2563eb]', note: '' },
			{ value: '6px dotted #0d9488', className: '[border:6px_dotted_#0d9488]', note: '' },
			{ value: 'none', className: '[border:none]', note: '' }
		]
	},
	{
		property: 'border-color',
		title: '四边边框颜色',
		kind: 'border-color',
		category: '边框与圆角',
		description:
			'先声明实线边框宽度，用 red-500、blue-500 演示命名颜色；色阶可换为 50–950，补充 /透明度和变量，主题 oklch 在 App 由插件转为 sRGB。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'border-red-500',
				note: '命名颜色；色阶可换为 50–950'
			},
			{
				value: 'oklch(62.3% 0.214 259.815)',
				className: 'border-blue-500',
				note: '命名颜色；色阶可换为 50–950'
			},
			{
				value: 'var(--color-red-500) !important',
				className: 'border-red-500!',
				note: 'Tailwind v4 使用后缀 ! 提高声明优先级'
			},
			// #ifdef WEB
			{
				value: 'inherit',
				className: 'border-inherit',
				note: '仅 Web；当前 App SDK 未保留继承色关键字'
			},
			{
				value: 'currentColor',
				className: 'border-current',
				note: '仅 Web；当前 App SDK 未保留 currentColor'
			},
			// #endif
			{
				value: 'color-mix(in oklab, var(--color-red-500) 50%, transparent)',
				className: 'border-red-500/50',
				note: '/50 只改变当前颜色透明度'
			},
			{
				value: 'color-mix(in oklab, var(--color-red-500) 35%, transparent)',
				className: 'border-red-500/[35%]',
				note: '方括号透明度修饰符'
			},
			{
				value: 'color-mix(in oklab, #2563eb 50%, transparent)',
				className: 'border-[#2563eb]/50',
				note: '任意颜色也可以附加透明度'
			},
			{
				value: 'var(--accent)',
				className: 'border-(color:--accent)',
				note: '颜色类型提示；括号是 var() 的简写'
			},
			{ value: '#2563eb', className: 'border-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'border-[#0d9488]', note: '' },
			{ value: 'rgba(234,88,12,0.5)', className: 'border-[rgba(234,88,12,0.5)]', note: '' },
			{ value: 'transparent', className: 'border-transparent', note: '' },
			// #ifdef WEB
			{ value: 'inherit', className: '[border-color:inherit]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'border-style',
		title: '四边边框样式',
		kind: 'border-style',
		category: '边框与圆角',
		description: '边框宽度固定为 4px，观察实线、虚线、点线和无边框。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'solid', className: 'border-solid', note: '' },
			{ value: 'dashed', className: 'border-dashed', note: '' },
			{ value: 'dotted', className: 'border-dotted', note: '' },
			{ value: 'none', className: 'border-none', note: '' }
		]
	},
	{
		property: 'border-width',
		title: '四边边框宽度',
		kind: 'border-width',
		category: '边框与圆角',
		description: '颜色与样式固定；thin、medium、thick 使用官方枚举写法。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'border', note: '省略数字的默认边框宽度' },
			{ value: '2px', className: 'border-2', note: '' },
			{
				value: 'var(--demo-border)',
				className: 'border-(length:--demo-border)',
				note: '长度类型提示，避免识别为颜色'
			},
			{ value: '0px', className: 'border-0', note: '' },
			{ value: '1px', className: 'border-1', note: '' },
			{ value: '4px', className: 'border-4', note: '' },
			{ value: '8px', className: 'border-8', note: '' },
			{ value: 'thin', className: '[border-width:thin] border-solid', note: '' },
			{ value: 'medium', className: '[border-width:medium] border-solid', note: '' },
			{ value: 'thick', className: '[border-width:thick] border-solid', note: '' },
			{ value: '12rpx', className: 'border-[length:12rpx]', note: '' }
		]
	},
	{
		property: 'border-top',
		title: '上边边框简写',
		kind: 'border',
		category: '边框与圆角',
		description: '使用任意属性明确声明宽度、样式和颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px solid #2563eb', className: '[border-top:1px_solid_#2563eb]', note: '' },
			{ value: '4px dashed #2563eb', className: '[border-top:4px_dashed_#2563eb]', note: '' },
			{ value: '6px dotted #0d9488', className: '[border-top:6px_dotted_#0d9488]', note: '' },
			{ value: 'none', className: '[border-top:none]', note: '' }
		]
	},
	{
		property: 'border-top-color',
		title: '上边边框颜色',
		kind: 'border-color',
		category: '边框与圆角',
		description: '先声明实线边框宽度，再替换当前边框颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'border-t-red-500',
				note: '单边命名颜色，色板与 border-color 相同'
			},
			{
				value: 'color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'border-t-blue-500/50',
				note: '单边颜色透明度'
			},
			{
				value: 'var(--accent)',
				className: 'border-t-(color:--accent)',
				note: '单边颜色变量'
			},
			{ value: '#2563eb', className: 'border-t-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'border-t-[#0d9488]', note: '' },
			{ value: 'rgba(234,88,12,0.5)', className: 'border-t-[rgba(234,88,12,0.5)]', note: '' },
			{ value: 'transparent', className: 'border-t-transparent', note: '' },
			// #ifdef WEB
			{ value: 'inherit', className: '[border-top-color:inherit]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'border-top-style',
		title: '上边边框样式',
		kind: 'border-style',
		category: '边框与圆角',
		description: '边框宽度固定为 4px，观察实线、虚线、点线和无边框。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'solid', className: '[border-top-style:solid]', note: '' },
			{ value: 'dashed', className: '[border-top-style:dashed]', note: '' },
			{ value: 'dotted', className: '[border-top-style:dotted]', note: '' },
			{ value: 'none', className: '[border-top-style:none]', note: '' }
		]
	},
	{
		property: 'border-top-width',
		title: '上边边框宽度',
		kind: 'border-width',
		category: '边框与圆角',
		description: '颜色与样式固定；thin、medium、thick 使用官方枚举写法。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'border-t', note: '省略数字的默认边框宽度' },
			{ value: '2px', className: 'border-t-2', note: '' },
			{
				value: 'var(--demo-border)',
				className: 'border-t-(length:--demo-border)',
				note: '长度类型提示，避免识别为颜色'
			},
			{ value: '0px', className: 'border-t-0', note: '' },
			{ value: '1px', className: 'border-t-1', note: '' },
			{ value: '4px', className: 'border-t-4', note: '' },
			{ value: '8px', className: 'border-t-8', note: '' },
			{
				value: 'thin',
				className: '[border-top-width:thin] [border-top-style:solid]',
				note: ''
			},
			{
				value: 'medium',
				className: '[border-top-width:medium] [border-top-style:solid]',
				note: ''
			},
			{
				value: 'thick',
				className: '[border-top-width:thick] [border-top-style:solid]',
				note: ''
			},
			{ value: '12rpx', className: 'border-t-[length:12rpx]', note: '' }
		]
	},
	{
		property: 'border-right',
		title: '右边边框简写',
		kind: 'border',
		category: '边框与圆角',
		description: '使用任意属性明确声明宽度、样式和颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px solid #2563eb', className: '[border-right:1px_solid_#2563eb]', note: '' },
			{
				value: '4px dashed #2563eb',
				className: '[border-right:4px_dashed_#2563eb]',
				note: ''
			},
			{
				value: '6px dotted #0d9488',
				className: '[border-right:6px_dotted_#0d9488]',
				note: ''
			},
			{ value: 'none', className: '[border-right:none]', note: '' }
		]
	},
	{
		property: 'border-right-color',
		title: '右边边框颜色',
		kind: 'border-color',
		category: '边框与圆角',
		description: '先声明实线边框宽度，再替换当前边框颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'border-r-red-500',
				note: '单边命名颜色，色板与 border-color 相同'
			},
			{
				value: 'color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'border-r-blue-500/50',
				note: '单边颜色透明度'
			},
			{
				value: 'var(--accent)',
				className: 'border-r-(color:--accent)',
				note: '单边颜色变量'
			},
			{ value: '#2563eb', className: 'border-r-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'border-r-[#0d9488]', note: '' },
			{ value: 'rgba(234,88,12,0.5)', className: 'border-r-[rgba(234,88,12,0.5)]', note: '' },
			{ value: 'transparent', className: 'border-r-transparent', note: '' },
			// #ifdef WEB
			{ value: 'inherit', className: '[border-right-color:inherit]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'border-right-style',
		title: '右边边框样式',
		kind: 'border-style',
		category: '边框与圆角',
		description: '边框宽度固定为 4px，观察实线、虚线、点线和无边框。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'solid', className: '[border-right-style:solid]', note: '' },
			{ value: 'dashed', className: '[border-right-style:dashed]', note: '' },
			{ value: 'dotted', className: '[border-right-style:dotted]', note: '' },
			{ value: 'none', className: '[border-right-style:none]', note: '' }
		]
	},
	{
		property: 'border-right-width',
		title: '右边边框宽度',
		kind: 'border-width',
		category: '边框与圆角',
		description: '颜色与样式固定；thin、medium、thick 使用官方枚举写法。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'border-r', note: '省略数字的默认边框宽度' },
			{ value: '2px', className: 'border-r-2', note: '' },
			{
				value: 'var(--demo-border)',
				className: 'border-r-(length:--demo-border)',
				note: '长度类型提示，避免识别为颜色'
			},
			{ value: '0px', className: 'border-r-0', note: '' },
			{ value: '1px', className: 'border-r-1', note: '' },
			{ value: '4px', className: 'border-r-4', note: '' },
			{ value: '8px', className: 'border-r-8', note: '' },
			{
				value: 'thin',
				className: '[border-right-width:thin] [border-right-style:solid]',
				note: ''
			},
			{
				value: 'medium',
				className: '[border-right-width:medium] [border-right-style:solid]',
				note: ''
			},
			{
				value: 'thick',
				className: '[border-right-width:thick] [border-right-style:solid]',
				note: ''
			},
			{ value: '12rpx', className: 'border-r-[length:12rpx]', note: '' }
		]
	},
	{
		property: 'border-bottom',
		title: '下边边框简写',
		kind: 'border',
		category: '边框与圆角',
		description: '使用任意属性明确声明宽度、样式和颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '1px solid #2563eb',
				className: '[border-bottom:1px_solid_#2563eb]',
				note: ''
			},
			{
				value: '4px dashed #2563eb',
				className: '[border-bottom:4px_dashed_#2563eb]',
				note: ''
			},
			{
				value: '6px dotted #0d9488',
				className: '[border-bottom:6px_dotted_#0d9488]',
				note: ''
			},
			{ value: 'none', className: '[border-bottom:none]', note: '' }
		]
	},
	{
		property: 'border-bottom-color',
		title: '下边边框颜色',
		kind: 'border-color',
		category: '边框与圆角',
		description: '先声明实线边框宽度，再替换当前边框颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'border-b-red-500',
				note: '单边命名颜色，色板与 border-color 相同'
			},
			{
				value: 'color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'border-b-blue-500/50',
				note: '单边颜色透明度'
			},
			{
				value: 'var(--accent)',
				className: 'border-b-(color:--accent)',
				note: '单边颜色变量'
			},
			{ value: '#2563eb', className: 'border-b-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'border-b-[#0d9488]', note: '' },
			{ value: 'rgba(234,88,12,0.5)', className: 'border-b-[rgba(234,88,12,0.5)]', note: '' },
			{ value: 'transparent', className: 'border-b-transparent', note: '' },
			// #ifdef WEB
			{ value: 'inherit', className: '[border-bottom-color:inherit]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'border-bottom-style',
		title: '下边边框样式',
		kind: 'border-style',
		category: '边框与圆角',
		description: '边框宽度固定为 4px，观察实线、虚线、点线和无边框。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'solid', className: '[border-bottom-style:solid]', note: '' },
			{ value: 'dashed', className: '[border-bottom-style:dashed]', note: '' },
			{ value: 'dotted', className: '[border-bottom-style:dotted]', note: '' },
			{ value: 'none', className: '[border-bottom-style:none]', note: '' }
		]
	},
	{
		property: 'border-bottom-width',
		title: '下边边框宽度',
		kind: 'border-width',
		category: '边框与圆角',
		description: '颜色与样式固定；thin、medium、thick 使用官方枚举写法。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'border-b', note: '省略数字的默认边框宽度' },
			{ value: '2px', className: 'border-b-2', note: '' },
			{
				value: 'var(--demo-border)',
				className: 'border-b-(length:--demo-border)',
				note: '长度类型提示，避免识别为颜色'
			},
			{ value: '0px', className: 'border-b-0', note: '' },
			{ value: '1px', className: 'border-b-1', note: '' },
			{ value: '4px', className: 'border-b-4', note: '' },
			{ value: '8px', className: 'border-b-8', note: '' },
			{
				value: 'thin',
				className: '[border-bottom-width:thin] [border-bottom-style:solid]',
				note: ''
			},
			{
				value: 'medium',
				className: '[border-bottom-width:medium] [border-bottom-style:solid]',
				note: ''
			},
			{
				value: 'thick',
				className: '[border-bottom-width:thick] [border-bottom-style:solid]',
				note: ''
			},
			{ value: '12rpx', className: 'border-b-[length:12rpx]', note: '' }
		]
	},
	{
		property: 'border-left',
		title: '左边边框简写',
		kind: 'border',
		category: '边框与圆角',
		description: '使用任意属性明确声明宽度、样式和颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px solid #2563eb', className: '[border-left:1px_solid_#2563eb]', note: '' },
			{
				value: '4px dashed #2563eb',
				className: '[border-left:4px_dashed_#2563eb]',
				note: ''
			},
			{
				value: '6px dotted #0d9488',
				className: '[border-left:6px_dotted_#0d9488]',
				note: ''
			},
			{ value: 'none', className: '[border-left:none]', note: '' }
		]
	},
	{
		property: 'border-left-color',
		title: '左边边框颜色',
		kind: 'border-color',
		category: '边框与圆角',
		description: '先声明实线边框宽度，再替换当前边框颜色。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'oklch(63.7% 0.237 25.331)',
				className: 'border-l-red-500',
				note: '单边命名颜色，色板与 border-color 相同'
			},
			{
				value: 'color-mix(in oklab, var(--color-blue-500) 50%, transparent)',
				className: 'border-l-blue-500/50',
				note: '单边颜色透明度'
			},
			{
				value: 'var(--accent)',
				className: 'border-l-(color:--accent)',
				note: '单边颜色变量'
			},
			{ value: '#2563eb', className: 'border-l-[#2563eb]', note: '' },
			{ value: '#0d9488', className: 'border-l-[#0d9488]', note: '' },
			{ value: 'rgba(234,88,12,0.5)', className: 'border-l-[rgba(234,88,12,0.5)]', note: '' },
			{ value: 'transparent', className: 'border-l-transparent', note: '' },
			// #ifdef WEB
			{ value: 'inherit', className: '[border-left-color:inherit]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'border-left-style',
		title: '左边边框样式',
		kind: 'border-style',
		category: '边框与圆角',
		description: '边框宽度固定为 4px，观察实线、虚线、点线和无边框。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'solid', className: '[border-left-style:solid]', note: '' },
			{ value: 'dashed', className: '[border-left-style:dashed]', note: '' },
			{ value: 'dotted', className: '[border-left-style:dotted]', note: '' },
			{ value: 'none', className: '[border-left-style:none]', note: '' }
		]
	},
	{
		property: 'border-left-width',
		title: '左边边框宽度',
		kind: 'border-width',
		category: '边框与圆角',
		description: '颜色与样式固定；thin、medium、thick 使用官方枚举写法。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1px', className: 'border-l', note: '省略数字的默认边框宽度' },
			{ value: '2px', className: 'border-l-2', note: '' },
			{
				value: 'var(--demo-border)',
				className: 'border-l-(length:--demo-border)',
				note: '长度类型提示，避免识别为颜色'
			},
			{ value: '0px', className: 'border-l-0', note: '' },
			{ value: '1px', className: 'border-l-1', note: '' },
			{ value: '4px', className: 'border-l-4', note: '' },
			{ value: '8px', className: 'border-l-8', note: '' },
			{
				value: 'thin',
				className: '[border-left-width:thin] [border-left-style:solid]',
				note: ''
			},
			{
				value: 'medium',
				className: '[border-left-width:medium] [border-left-style:solid]',
				note: ''
			},
			{
				value: 'thick',
				className: '[border-left-width:thick] [border-left-style:solid]',
				note: ''
			},
			{ value: '12rpx', className: 'border-l-[length:12rpx]', note: '' }
		]
	},
	{
		property: 'border-radius',
		title: '四角圆角',
		kind: 'radius',
		category: '边框与圆角',
		description: '可分别设置四角，百分比圆角依赖元素的实际尺寸。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '8px',
				className: 'rounded-t-lg',
				note: '上方两个角',
				css: 'border-top-left-radius: 8px;\nborder-top-right-radius: 8px;'
			},
			{
				value: '8px',
				className: 'rounded-r-lg',
				note: '右方两个角',
				css: 'border-top-right-radius: 8px;\nborder-bottom-right-radius: 8px;'
			},
			{
				value: '8px',
				className: 'rounded-b-lg',
				note: '下方两个角',
				css: 'border-bottom-left-radius: 8px;\nborder-bottom-right-radius: 8px;'
			},
			{
				value: '8px',
				className: 'rounded-l-lg',
				note: '左方两个角',
				css: 'border-top-left-radius: 8px;\nborder-bottom-left-radius: 8px;'
			},
			{
				value: '2px',
				className: 'rounded-xs',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '4px',
				className: 'rounded-sm',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '6px',
				className: 'rounded-md',
				note: '示例主题以 px 定义命名圆角'
			},
			{ value: '8px', className: 'rounded-lg', note: '示例主题以 px 定义命名圆角' },
			{
				value: '12px',
				className: 'rounded-xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{ value: '16px', className: 'rounded-2xl', note: '示例主题以 px 定义命名圆角' },
			{
				value: '24px',
				className: 'rounded-3xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{ value: '32px', className: 'rounded-4xl', note: '示例主题以 px 定义命名圆角' },
			{ value: 'var(--demo-radius)', className: 'rounded-(--demo-radius)', note: '圆角变量' },
			{ value: '0px', className: 'rounded-none', note: '' },
			{ value: '8px', className: 'rounded-[8px]', note: '' },
			{ value: '24px', className: 'rounded-[24px]', note: '' },
			{ value: '50%', className: 'rounded-[50%]', note: '' },
			{ value: '9999px', className: 'rounded-full', note: '' },
			{ value: '8px 24px', className: '[border-radius:8px_24px]', note: '' },
			{
				value: '8px 16px 24px 32px',
				className: '[border-radius:8px_16px_24px_32px]',
				note: ''
			},
			{ value: '24rpx', className: 'rounded-[24rpx]', note: '' }
		]
	},
	{
		property: 'border-top-left-radius',
		title: '左上圆角',
		kind: 'radius',
		category: '边框与圆角',
		description: '仅改变当前角，其余三个角保持直角。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '2px',
				className: 'rounded-tl-xs',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '4px',
				className: 'rounded-tl-sm',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '6px',
				className: 'rounded-tl-md',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '8px',
				className: 'rounded-tl-lg',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '12px',
				className: 'rounded-tl-xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '16px',
				className: 'rounded-tl-2xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '24px',
				className: 'rounded-tl-3xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '32px',
				className: 'rounded-tl-4xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: 'var(--demo-radius)',
				className: 'rounded-tl-(--demo-radius)',
				note: '圆角变量'
			},
			{ value: '0px', className: 'rounded-tl-none', note: '' },
			{ value: '16px', className: 'rounded-tl-[16px]', note: '' },
			{ value: '32px', className: 'rounded-tl-[32px]', note: '' },
			{ value: '50%', className: 'rounded-tl-[50%]', note: '' },
			{ value: '32rpx', className: 'rounded-tl-[32rpx]', note: '' }
		]
	},
	{
		property: 'border-top-right-radius',
		title: '右上圆角',
		kind: 'radius',
		category: '边框与圆角',
		description: '仅改变当前角，其余三个角保持直角。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '2px',
				className: 'rounded-tr-xs',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '4px',
				className: 'rounded-tr-sm',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '6px',
				className: 'rounded-tr-md',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '8px',
				className: 'rounded-tr-lg',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '12px',
				className: 'rounded-tr-xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '16px',
				className: 'rounded-tr-2xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '24px',
				className: 'rounded-tr-3xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '32px',
				className: 'rounded-tr-4xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: 'var(--demo-radius)',
				className: 'rounded-tr-(--demo-radius)',
				note: '圆角变量'
			},
			{ value: '0px', className: 'rounded-tr-none', note: '' },
			{ value: '16px', className: 'rounded-tr-[16px]', note: '' },
			{ value: '32px', className: 'rounded-tr-[32px]', note: '' },
			{ value: '50%', className: 'rounded-tr-[50%]', note: '' },
			{ value: '32rpx', className: 'rounded-tr-[32rpx]', note: '' }
		]
	},
	{
		property: 'border-bottom-right-radius',
		title: '右下圆角',
		kind: 'radius',
		category: '边框与圆角',
		description: '仅改变当前角，其余三个角保持直角。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '2px',
				className: 'rounded-br-xs',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '4px',
				className: 'rounded-br-sm',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '6px',
				className: 'rounded-br-md',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '8px',
				className: 'rounded-br-lg',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '12px',
				className: 'rounded-br-xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '16px',
				className: 'rounded-br-2xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '24px',
				className: 'rounded-br-3xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '32px',
				className: 'rounded-br-4xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: 'var(--demo-radius)',
				className: 'rounded-br-(--demo-radius)',
				note: '圆角变量'
			},
			{ value: '0px', className: 'rounded-br-none', note: '' },
			{ value: '16px', className: 'rounded-br-[16px]', note: '' },
			{ value: '32px', className: 'rounded-br-[32px]', note: '' },
			{ value: '50%', className: 'rounded-br-[50%]', note: '' },
			{ value: '32rpx', className: 'rounded-br-[32rpx]', note: '' }
		]
	},
	{
		property: 'border-bottom-left-radius',
		title: '左下圆角',
		kind: 'radius',
		category: '边框与圆角',
		description: '仅改变当前角，其余三个角保持直角。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: '2px',
				className: 'rounded-bl-xs',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '4px',
				className: 'rounded-bl-sm',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '6px',
				className: 'rounded-bl-md',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '8px',
				className: 'rounded-bl-lg',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '12px',
				className: 'rounded-bl-xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '16px',
				className: 'rounded-bl-2xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '24px',
				className: 'rounded-bl-3xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: '32px',
				className: 'rounded-bl-4xl',
				note: '示例主题以 px 定义命名圆角'
			},
			{
				value: 'var(--demo-radius)',
				className: 'rounded-bl-(--demo-radius)',
				note: '圆角变量'
			},
			{ value: '0px', className: 'rounded-bl-none', note: '' },
			{ value: '16px', className: 'rounded-bl-[16px]', note: '' },
			{ value: '32px', className: 'rounded-bl-[32px]', note: '' },
			{ value: '50%', className: 'rounded-bl-[50%]', note: '' },
			{ value: '32rpx', className: 'rounded-bl-[32rpx]', note: '' }
		]
	},
	{
		property: 'font-family',
		title: '字体族',
		kind: 'font',
		category: '文字排版',
		description: '系统字体族的实际外观取决于设备；uni-icon 单独显示内置图标字符。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'sans-serif',
				className: 'font-sans',
				note: '模板自定义通用字体族，避免多字体列表差异'
			},
			{ value: 'serif', className: 'font-serif', note: '模板自定义通用字体族' },
			{ value: 'monospace', className: 'font-mono', note: '模板自定义通用字体族' },
			{ value: 'uni-icon', className: 'font-icon', note: '通过 @theme 新增命名字体工具类' },
			{
				value: 'var(--demo-font)',
				className: 'font-(family-name:--demo-font)',
				note: '字体族类型提示'
			},
			{ value: 'sans-serif', className: '[font-family:sans-serif]', note: '' },
			{ value: 'serif', className: '[font-family:serif]', note: '' },
			{ value: 'monospace', className: '[font-family:monospace]', note: '' },
			{ value: 'cursive', className: '[font-family:cursive]', note: '' },
			{ value: 'fantasy', className: '[font-family:fantasy]', note: '' },
			{ value: 'uni-icon', className: '[font-family:uni-icon]', note: '' }
		]
	},
	{
		property: 'font-size',
		title: '字号',
		kind: 'text',
		category: '文字排版',
		description: '固定数值与任意值均可展示；字号关键字按 Web 字体规范演示。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '14px', className: 'text-sm', note: '命名字号；其他等级使用相同语法' },
			{ value: '18px', className: 'text-lg', note: '命名字号；其他等级使用相同语法' },
			{
				value: 'var(--demo-font-size)',
				className: 'text-(length:--demo-font-size)',
				note: '长度类型提示'
			},
			{
				value: '16px',
				className: 'text-base/24',
				note: '字号 / 行高；本模板 spacing = 1px',
				css: 'font-size: 16px;\nline-height: 24px;'
			},
			{
				value: '16px',
				className: 'text-base/[1.8]',
				note: '字号 / 无单位行高',
				css: 'font-size: 16px;\nline-height: 1.8;'
			},
			{
				value: '16px',
				className: 'text-base/(--demo-leading)',
				note: '字号 / 行高变量',
				css: 'font-size: 16px;\nline-height: var(--demo-leading);'
			},
			{ value: '24px', className: 'text-[24px]', note: '' },
			{ value: '40rpx', className: 'text-[length:40rpx]', note: '' },
			// #ifdef WEB
			{ value: 'xx-small', className: '[font-size:xx-small]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'x-small', className: '[font-size:x-small]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'small', className: '[font-size:small]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'medium', className: '[font-size:medium]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'large', className: '[font-size:large]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'x-large', className: '[font-size:x-large]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'xx-large', className: '[font-size:xx-large]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'xxx-large', className: '[font-size:xxx-large]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'smaller', className: '[font-size:smaller]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'larger', className: '[font-size:larger]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'math', className: '[font-size:math]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'font-style',
		title: '字体样式',
		kind: 'text',
		category: '文字排版',
		description: '同时显示英文与中文，斜体效果受当前系统字体影响。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'normal', className: 'not-italic', note: '' },
			{ value: 'italic', className: 'italic', note: '' }
		]
	},
	{
		property: 'font-weight',
		title: '字重',
		kind: 'text',
		category: '文字排版',
		description: '字重以系统字体实际提供的字形为准。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '650', className: 'font-[650]', note: '自定义数字字重使用任意值语法' },
			{
				value: 'var(--demo-weight)',
				className: 'font-(weight:--demo-weight)',
				note: '字重类型提示'
			},
			{ value: 'normal', className: 'font-normal', note: '' },
			{ value: 'bold', className: 'font-bold', note: '' },
			{ value: '100', className: 'font-thin', note: '' },
			{ value: '200', className: 'font-extralight', note: '' },
			{ value: '300', className: 'font-light', note: '' },
			{ value: '400', className: 'font-[400]', note: '' },
			{ value: '500', className: 'font-medium', note: '' },
			{ value: '600', className: 'font-semibold', note: '' },
			{ value: '700', className: 'font-[700]', note: '' },
			{ value: '800', className: 'font-extrabold', note: '' },
			{ value: '900', className: 'font-black', note: '' }
		]
	},
	{
		property: 'letter-spacing',
		title: '字间距',
		kind: 'text',
		category: '文字排版',
		description: '使用同一行文字比较疏密变化。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			// #ifdef WEB
			{
				value: '-0.05em',
				className: 'tracking-tighter',
				note: '默认 em 相对单位仅 Web 支持；App 使用下方 px 或变量写法'
			},
			// #endif
			// #ifdef WEB
			{
				value: '-0.025em',
				className: 'tracking-tight',
				note: '默认 em 相对单位仅 Web 支持；App 使用下方 px 或变量写法'
			},
			// #endif
			// #ifdef WEB
			{
				value: '0em',
				className: 'tracking-normal',
				note: '默认 em 相对单位仅 Web 支持；App 使用下方 px 或变量写法'
			},
			// #endif
			// #ifdef WEB
			{
				value: '0.025em',
				className: 'tracking-wide',
				note: '默认 em 相对单位仅 Web 支持；App 使用下方 px 或变量写法'
			},
			// #endif
			// #ifdef WEB
			{
				value: '0.05em',
				className: 'tracking-wider',
				note: '默认 em 相对单位仅 Web 支持；App 使用下方 px 或变量写法'
			},
			// #endif
			// #ifdef WEB
			{
				value: '0.1em',
				className: 'tracking-widest',
				note: '默认 em 相对单位仅 Web 支持；App 使用下方 px 或变量写法'
			},
			// #endif
			{
				value: 'var(--demo-tracking)',
				className: 'tracking-(--demo-tracking)',
				note: '字间距变量'
			},
			// #ifdef WEB
			{ value: 'normal', className: '[letter-spacing:normal]', note: '' },
			// #endif
			{ value: '-1px', className: 'tracking-[-1px]', note: '' },
			{ value: '0px', className: 'tracking-[0px]', note: '' },
			{ value: '2px', className: 'tracking-[2px]', note: '' },
			{ value: '4rpx', className: 'tracking-[4rpx]', note: '' }
		]
	},
	{
		property: 'line-height',
		title: '多行行高',
		kind: 'multiline',
		category: '文字排版',
		description: '至少展示三行文字，观察行与行之间的间距。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '1', className: 'leading-none', note: '无单位，行高等于字号' },
			{
				value: 'var(--demo-leading)',
				className: 'leading-(--demo-leading)',
				note: '行高变量'
			},
			{ value: '1.8', className: 'leading-[1.8]', note: '无单位倍数行高' },
			{
				value: '24px',
				className: 'text-base/24',
				note: '字号 / 数字行高',
				css: 'font-size: 16px;\nline-height: 24px;'
			},
			{
				value: '1.8',
				className: 'text-base/[1.8]',
				note: '字号 / 任意行高',
				css: 'font-size: 16px;\nline-height: 1.8;'
			},
			{
				value: 'var(--demo-leading)',
				className: 'text-base/(--demo-leading)',
				note: '字号 / 行高变量',
				css: 'font-size: 16px;\nline-height: var(--demo-leading);'
			},
			{ value: 'normal', className: '[line-height:normal]', note: '' },
			{ value: '20px', className: 'leading-20', note: '' },
			{ value: '32px', className: 'leading-32', note: '' },
			{ value: '48px', className: 'leading-48', note: '' },
			{ value: '64rpx', className: 'leading-[64rpx]', note: '' }
		]
	},
	{
		property: 'lines',
		title: '最大文本行数',
		kind: 'multiline',
		category: '文字排版',
		description: 'Web 使用 line-clamp 工具类演示对应的多行截断，生成 -webkit-line-clamp 声明。',
		support: '官方列为 App 支持；当前 SDK 原生编译未保留 lines，暂在 Web 演示',
		cases: [
			// #ifdef WEB
			{ value: '1', className: 'line-clamp-1', note: '' },
			{ value: '2', className: 'line-clamp-2', note: '' },
			{ value: '3', className: 'line-clamp-3', note: '' },
			{ value: '4', className: 'line-clamp-4', note: '' }
			// #endif
		]
	},
	{
		property: 'text-align',
		title: '文本水平对齐',
		kind: 'multiline',
		category: '文字排版',
		description: '文字框具有明确宽度，左、中、右对齐的差异可直接观察。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'left', className: 'text-left', note: '' },
			{ value: 'center', className: 'text-center', note: '' },
			{ value: 'right', className: 'text-right', note: '' },
			// #ifdef WEB
			{ value: 'justify', className: 'text-justify', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'direction',
		title: '文本溢出方向',
		kind: 'text-overflow',
		category: '文字排版',
		description: '单行长文本从不同方向溢出，分别观察可见的一端。',
		support: 'Web / App Vapor 5.25+',
		cases: [
			{ value: 'ltr', className: '[direction:ltr]', note: '' },
			{ value: 'rtl', className: '[direction:rtl]', note: '' }
		]
	},
	{
		property: 'white-space',
		title: '空白与换行',
		kind: 'whitespace',
		category: '文字排版',
		description: '文本包含多个空格和换行符，预览区固定宽度。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'normal', className: 'whitespace-normal', note: '' },
			{ value: 'nowrap', className: 'whitespace-nowrap', note: '' },
			// #ifdef WEB
			{ value: 'pre', className: 'whitespace-pre', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'pre-wrap', className: 'whitespace-pre-wrap', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'pre-line', className: 'whitespace-pre-line', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{ value: 'break-spaces', className: 'whitespace-break-spaces', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'word-break',
		title: '长单词断行',
		kind: 'word-break',
		category: '文字排版',
		description: '使用超长英文单词；App 的 normal 会自动换行，与 Web 默认行为不同。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: 'normal', className: '[word-break:normal]', note: '' },
			{ value: 'break-all', className: 'break-all', note: '' }
		]
	},
	{
		property: 'text-overflow',
		title: '单行截断',
		kind: 'text-overflow',
		category: '文字排版',
		description: '同时设置固定宽度、overflow-hidden 和 whitespace-nowrap。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'ellipsis',
				className: 'truncate',
				note: '同时生成 overflow、text-overflow 和 white-space',
				css: 'overflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap;'
			},
			{ value: 'clip', className: 'text-clip', note: '' },
			{ value: 'ellipsis', className: 'text-ellipsis', note: '' }
		]
	},
	{
		property: 'text-shadow',
		title: '文字阴影',
		kind: 'text',
		category: '文字排版',
		description: '阴影应用到文字本身，分别观察偏移、模糊与无阴影。',
		support: 'Web / App 4.61+',
		cases: [
			// #ifdef WEB
			{
				value: '0px 1px 0px rgb(0 0 0 / 0.15)',
				className: 'text-shadow-2xs',
				note: 'App 尚未适配文字阴影颜色变量回退'
			},
			{
				value: '0px 1px 1px rgb(0 0 0 / 0.2)',
				className: 'text-shadow-xs',
				note: 'App 尚未适配文字阴影颜色变量回退'
			},
			{
				value: '0px 1px 0px rgb(0 0 0 / 0.075), 0px 1px 1px rgb(0 0 0 / 0.075), 0px 2px 2px rgb(0 0 0 / 0.075)',
				className: 'text-shadow-sm',
				note: 'App 尚未适配文字阴影颜色变量回退'
			},
			{
				value: '0px 1px 1px rgb(0 0 0 / 0.1), 0px 1px 2px rgb(0 0 0 / 0.1), 0px 2px 4px rgb(0 0 0 / 0.1)',
				className: 'text-shadow-md',
				note: 'App 尚未适配文字阴影颜色变量回退'
			},
			{
				value: '0px 1px 2px rgb(0 0 0 / 0.1), 0px 3px 2px rgb(0 0 0 / 0.1), 0px 4px 8px rgb(0 0 0 / 0.1)',
				className: 'text-shadow-lg',
				note: 'App 尚未适配文字阴影颜色变量回退'
			},
			// #endif
			{ value: 'none', className: 'text-shadow-none', note: '移除文字阴影' },
			{
				value: 'var(--demo-text-shadow)',
				className: 'text-shadow-(--demo-text-shadow)',
				note: '文字阴影变量'
			},
			{ value: '2px 2px 0 #94a3b8', className: '[text-shadow:2px_2px_0_#94a3b8]', note: '' },
			{
				value: '0 2px 6px rgba(37,99,235,0.5)',
				className: '[text-shadow:0_2px_6px_rgba(37,99,235,0.5)]',
				note: ''
			},
			{ value: 'none', className: '[text-shadow:none]', note: '' }
		]
	},
	{
		property: 'text-decoration-line',
		title: '文本装饰线',
		kind: 'text',
		category: '文字排版',
		description: '装饰线直接设置在 text 上。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'underline', className: 'underline', note: '' },
			{ value: 'line-through', className: 'line-through', note: '' },
			{ value: 'none', className: 'no-underline', note: '' },
			// #ifdef WEB
			{ value: 'overline', className: 'overline', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'text-decoration-color',
		title: '装饰线颜色',
		kind: 'decoration',
		category: '文字排版',
		description: '先设置 underline，再改变装饰线颜色。',
		support: 'Web；官方 iOS/HarmonyOS 支持范围在当前 SDK 中未通过编译',
		cases: [
			// #ifdef WEB
			{ value: '#2563eb', className: 'decoration-[#2563eb]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: '#0d9488', className: 'decoration-[#0d9488]', note: '' },
			// #endif
			// #ifdef WEB
			{
				value: 'rgba(234,88,12,0.6)',
				className: 'decoration-[rgba(234,88,12,0.6)]',
				note: ''
			}
			// #endif
		]
	},
	{
		property: 'text-decoration-style',
		title: '装饰线样式',
		kind: 'decoration',
		category: '文字排版',
		description: '下划线展示实线、双线、虚线、点线和波浪线。',
		support: '仅 Web',
		cases: [
			// #ifdef WEB
			{ value: 'solid', className: 'decoration-solid', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'double', className: 'decoration-double', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'dashed', className: 'decoration-dashed', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'dotted', className: 'decoration-dotted', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'wavy', className: 'decoration-wavy', note: '' }
			// #endif
		]
	},
	{
		property: 'text-decoration-thickness',
		title: '装饰线粗细',
		kind: 'decoration',
		category: '文字排版',
		description: '固定下划线，比较自动粗细和具体长度。',
		support: '仅 Web',
		cases: [
			// #ifdef WEB
			{ value: 'auto', className: 'decoration-auto', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'from-font', className: 'decoration-from-font', note: '' },
			// #endif
			// #ifdef WEB
			{ value: '1px', className: 'decoration-1', note: '' },
			// #endif
			// #ifdef WEB
			{ value: '4px', className: 'decoration-4', note: '' },
			// #endif
			// #ifdef WEB
			{ value: '8px', className: 'decoration-[8px]', note: '' }
			// #endif
		]
	},
	{
		property: 'text-decoration',
		title: '文本装饰简写',
		kind: 'text',
		category: '文字排版',
		description: '用任意属性组合装饰线、样式、颜色和粗细。',
		support: '仅 Web',
		cases: [
			// #ifdef WEB
			{
				value: 'underline solid #2563eb',
				className: '[text-decoration:underline_solid_#2563eb]',
				note: ''
			},
			// #endif
			// #ifdef WEB
			{
				value: 'line-through dashed #0d9488',
				className: '[text-decoration:line-through_dashed_#0d9488]',
				note: ''
			},
			// #endif
			// #ifdef WEB
			{
				value: 'overline dotted #2563eb',
				className: '[text-decoration:overline_dotted_#2563eb]',
				note: ''
			},
			// #endif
			// #ifdef WEB
			{
				value: 'underline wavy #2563eb 2px',
				className: '[text-decoration:underline_wavy_#2563eb_2px]',
				note: ''
			},
			// #endif
			// #ifdef WEB
			{ value: 'none', className: '[text-decoration:none]', note: '' }
			// #endif
		]
	},
	{
		property: 'transform',
		title: '旋转、缩放与位移',
		kind: 'transform',
		category: '变换与动效',
		description:
			'虚线框是原始位置。Tailwind v4 的 rotate/scale/translate 工具类生成独立 CSS 属性，原生端改用 [transform:...]。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{
				value: 'var(--demo-transform)',
				className: 'transform-(--demo-transform)',
				note: '变换变量'
			},
			{
				value: 'rotate(20deg) scale(1.1)',
				className: 'transform-[rotate(20deg)_scale(1.1)]',
				note: 'Tailwind transform 任意值组合'
			},
			{ value: 'rotate(20deg)', className: '[transform:rotate(20deg)]', note: '' },
			{ value: 'rotateX(35deg)', className: '[transform:rotateX(35deg)]', note: '' },
			{ value: 'rotateY(35deg)', className: '[transform:rotateY(35deg)]', note: '' },
			{ value: 'rotateZ(20deg)', className: '[transform:rotateZ(20deg)]', note: '' },
			{ value: 'scale(1.25)', className: '[transform:scale(1.25)]', note: '' },
			{ value: 'scaleX(1.4)', className: '[transform:scaleX(1.4)]', note: '' },
			{ value: 'scaleY(0.7)', className: '[transform:scaleY(0.7)]', note: '' },
			{
				value: 'translate(24px,12px)',
				className: '[transform:translate(24px,12px)]',
				note: ''
			},
			{ value: 'translateX(32px)', className: '[transform:translateX(32px)]', note: '' },
			{ value: 'translateY(24px)', className: '[transform:translateY(24px)]', note: '' },
			{ value: 'translateX(25%)', className: '[transform:translateX(25%)]', note: '' },
			{ value: 'translateX(-20px)', className: '[transform:translateX(-20px)]', note: '' },
			{
				value: 'rotate(15deg) scale(0.85)',
				className: '[transform:rotate(15deg)_scale(0.85)]',
				note: ''
			}
		]
	},
	{
		property: 'transform-origin',
		title: '变换原点',
		kind: 'origin',
		category: '变换与动效',
		description: '每个方块都旋转 25deg，改变原点以观察旋转中心。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'center', className: 'origin-center', note: '' },
			{ value: 'top', className: 'origin-top', note: '' },
			{ value: 'right', className: 'origin-right', note: '' },
			{ value: 'bottom', className: 'origin-bottom', note: '' },
			{ value: 'left', className: 'origin-left', note: '' },
			{ value: 'left top', className: 'origin-top-left', note: '' },
			{ value: 'right top', className: 'origin-top-right', note: '' },
			{ value: 'left bottom', className: 'origin-bottom-left', note: '' },
			{ value: 'right bottom', className: 'origin-bottom-right', note: '' },
			{ value: '25% 75%', className: 'origin-[25%_75%]', note: '' }
		]
	},
	{
		property: 'transition',
		title: '过渡简写',
		kind: 'transition',
		category: '变换与动效',
		description: '点击切换按钮，观察预览对象的变化。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'all 600ms ease', className: '[transition:all_600ms_ease]', note: '' },
			{
				value: 'transform 1s linear',
				className: '[transition:transform_1s_linear]',
				note: ''
			},
			{
				value: 'background-color 800ms ease-in-out',
				className: '[transition:background-color_800ms_ease-in-out]',
				note: ''
			},
			{ value: 'none', className: '[transition:none]', note: '' }
		]
	},
	{
		property: 'transition-duration',
		title: '过渡时长',
		kind: 'transition',
		category: '变换与动效',
		description: '点击同一个按钮触发过渡，比较变化所需时间。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: '300ms', className: 'duration-300', note: '' },
			{
				value: 'var(--demo-duration)',
				className: 'duration-(--demo-duration)',
				note: '时长变量'
			},
			{ value: '0ms', className: 'duration-0', note: '' },
			{ value: '150ms', className: 'duration-150', note: '' },
			{ value: '700ms', className: 'duration-700', note: '' },
			{ value: '1.5s', className: 'duration-[1.5s]', note: '' }
		]
	},
	{
		property: 'transition-delay',
		title: '过渡延迟',
		kind: 'transition',
		category: '变换与动效',
		description: '点击后先等待延迟，再开始相同的过渡。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'var(--demo-delay)', className: 'delay-(--demo-delay)', note: '延迟变量' },
			{ value: '0ms', className: 'delay-0', note: '' },
			{ value: '300ms', className: 'delay-300', note: '' },
			{ value: '1s', className: 'delay-[1s]', note: '' },
			{ value: '-200ms', className: 'delay-[-200ms]', note: '' }
		]
	},
	{
		property: 'transition-property',
		title: '指定过渡属性',
		kind: 'transition',
		category: '变换与动效',
		description:
			'点击切换，观察哪些属性平滑变化。App 编译时会展开静态默认时长和缓动曲线，仍可用 duration-* 和 ease-* 覆盖。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			// #ifdef WEB
			{
				value: 'color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to',
				className: 'transition-colors',
				note: '默认列表包含 App 不支持的属性'
			},
			{
				value: 'transform, translate, scale, rotate',
				className: 'transition-transform',
				note: '默认列表包含独立变换属性，仅 Web 演示'
			},
			{
				value: 'box-shadow',
				className: 'transition-shadow',
				note: 'App 官方过渡枚举未列出 box-shadow'
			},
			// #endif
			{ value: 'opacity', className: 'transition-opacity', note: '命名透明度过渡' },
			{
				value: 'width, height',
				className: 'transition-[width,height]',
				note: '多个指定属性'
			},
			{ value: 'all', className: 'transition-all', note: '' },
			{ value: 'none', className: 'transition-none', note: '' },
			{ value: 'width', className: 'transition-[width]', note: '' },
			{ value: 'height', className: 'transition-[height]', note: '' },
			{ value: 'margin', className: 'transition-[margin]', note: '' },
			{ value: 'margin-top', className: 'transition-[margin-top]', note: '' },
			{ value: 'margin-bottom', className: 'transition-[margin-bottom]', note: '' },
			{ value: 'margin-left', className: 'transition-[margin-left]', note: '' },
			{ value: 'margin-right', className: 'transition-[margin-right]', note: '' },
			{ value: 'left', className: 'transition-[left]', note: '' },
			{ value: 'right', className: 'transition-[right]', note: '' },
			{ value: 'top', className: 'transition-[top]', note: '' },
			{ value: 'bottom', className: 'transition-[bottom]', note: '' },
			{ value: 'padding', className: 'transition-[padding]', note: '' },
			{ value: 'padding-left', className: 'transition-[padding-left]', note: '' },
			{ value: 'padding-right', className: 'transition-[padding-right]', note: '' },
			{ value: 'padding-top', className: 'transition-[padding-top]', note: '' },
			{ value: 'padding-bottom', className: 'transition-[padding-bottom]', note: '' },
			{ value: 'background-color', className: 'transition-[background-color]', note: '' },
			{ value: 'border-color', className: 'transition-[border-color]', note: '' },
			{ value: 'border-top-color', className: 'transition-[border-top-color]', note: '' },
			{
				value: 'border-bottom-color',
				className: 'transition-[border-bottom-color]',
				note: ''
			},
			{ value: 'border-left-color', className: 'transition-[border-left-color]', note: '' },
			{ value: 'border-right-color', className: 'transition-[border-right-color]', note: '' },
			{ value: 'transform', className: '[transition-property:transform]', note: '' }
		]
	},
	{
		property: 'transition-timing-function',
		title: '过渡速度曲线',
		kind: 'transition',
		category: '变换与动效',
		description: '点击后观察同样时长的运动如何加速和减速。',
		support: 'Web / Android / iOS / HarmonyOS',
		cases: [
			{ value: 'var(--demo-ease)', className: 'ease-(--demo-ease)', note: '速度曲线变量' },
			{ value: 'ease', className: 'ease-[ease]', note: '' },
			{ value: 'linear', className: 'ease-linear', note: '' },
			{ value: 'ease-in', className: 'ease-in', note: '' },
			{ value: 'ease-out', className: 'ease-out', note: '' },
			{ value: 'ease-in-out', className: 'ease-in-out', note: '' },
			{
				value: 'cubic-bezier(0.2,0.8,0.2,1)',
				className: 'ease-[cubic-bezier(0.2,0.8,0.2,1)]',
				note: ''
			}
		]
	},
	{
		property: 'animation',
		title: '内置与自定义动画',
		kind: 'animation',
		category: '变换与动效',
		description:
			'点击开始或暂停，观察旋转、扩散、脉冲、跳动与水平移动。App 需要 Vapor 5.31+，不设置 flatten。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{
				value: 'var(--animate-demo)',
				className: 'animate-(--animate-demo)',
				note: '自定义 demo-slide 关键帧：2s 内向右移动 120px，再反向返回，循环往返；App 编译为固定值。'
			},
			{ value: 'spin 1s linear infinite', className: 'animate-spin', note: '' },
			{
				value: 'ping 1s cubic-bezier(0,0,0.2,1) infinite',
				className: 'animate-ping',
				note: ''
			},
			{
				value: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
				className: 'animate-pulse',
				note: ''
			},
			{ value: 'bounce 1s infinite', className: 'animate-bounce', note: '' },
			{
				value: 'demo-travel 2s ease-in-out infinite alternate',
				className: 'animate-[demo-travel_2s_ease-in-out_infinite_alternate]',
				note: ''
			},
			{ value: 'none', className: 'animate-none', note: '' }
		]
	},
	{
		property: 'animation-name',
		title: '动画名称',
		kind: 'animation',
		category: '变换与动效',
		description: 'demo-travel 与 demo-turn 是示例内定义的关键帧。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: 'demo-travel', className: '[animation-name:demo-travel]', note: '' },
			{ value: 'demo-turn', className: '[animation-name:demo-turn]', note: '' },
			{ value: 'none', className: '[animation-name:none]', note: '' }
		]
	},
	{
		property: 'animation-duration',
		title: '动画时长',
		kind: 'animation',
		category: '变换与动效',
		description: '同一个移动动画使用不同周期；auto 仅在 Web 展示。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: '0s', className: '[animation-duration:0s]', note: '' },
			{ value: '600ms', className: '[animation-duration:600ms]', note: '' },
			{ value: '2s', className: '[animation-duration:2s]', note: '' },
			{ value: '4s', className: '[animation-duration:4s]', note: '' },
			// #ifdef WEB
			{ value: 'auto', className: '[animation-duration:auto]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'animation-delay',
		title: '动画延迟',
		kind: 'animation',
		category: '变换与动效',
		description: '点击重新播放后观察等待时间；负延迟从动画中段开始。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: '0s', className: '[animation-delay:0s]', note: '' },
			{ value: '600ms', className: '[animation-delay:600ms]', note: '' },
			{ value: '2s', className: '[animation-delay:2s]', note: '' },
			{ value: '-1s', className: '[animation-delay:-1s]', note: '' }
		]
	},
	{
		property: 'animation-direction',
		title: '动画播放方向',
		kind: 'animation',
		category: '变换与动效',
		description: '左端与右端标记移动范围，观察往返与反向。',
		support: 'Web / App Vapor 5.31+；反向值仅 Web 演示',
		cases: [
			{ value: 'normal', className: '[animation-direction:normal]', note: '' },
			{ value: 'alternate', className: '[animation-direction:alternate]', note: '' },
			// #ifdef WEB
			{ value: 'reverse', className: '[animation-direction:reverse]', note: '仅 Web 演示' },
			// #endif
			// #ifdef WEB
			{
				value: 'alternate-reverse',
				className: '[animation-direction:alternate-reverse]',
				note: '仅 Web 演示'
			}
			// #endif
		]
	},
	{
		property: 'animation-fill-mode',
		title: '动画结束后的样式',
		kind: 'animation',
		category: '变换与动效',
		description: '只运行一次并设置延迟，观察执行前后停留的位置。',
		support: 'Web / App Vapor 5.31+；部分值仅 Web 演示',
		cases: [
			// #ifdef WEB
			{ value: 'none', className: '[animation-fill-mode:none]', note: '仅 Web 演示' },
			// #endif
			{ value: 'forwards', className: '[animation-fill-mode:forwards]', note: '' },
			// #ifdef WEB
			{
				value: 'backwards',
				className: '[animation-fill-mode:backwards]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{ value: 'both', className: '[animation-fill-mode:both]', note: '仅 Web 演示' }
			// #endif
		]
	},
	{
		property: 'animation-iteration-count',
		title: '动画播放次数',
		kind: 'animation',
		category: '变换与动效',
		description: '点击重新播放，以比较有限次数和无限循环。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: '1', className: '[animation-iteration-count:1]', note: '' },
			{ value: '2', className: '[animation-iteration-count:2]', note: '' },
			{ value: '3', className: '[animation-iteration-count:3]', note: '' },
			{ value: '1.5', className: '[animation-iteration-count:1.5]', note: '' },
			{ value: 'infinite', className: '[animation-iteration-count:infinite]', note: '' }
		]
	},
	{
		property: 'animation-play-state',
		title: '动画运行与暂停',
		kind: 'animation',
		category: '变换与动效',
		description: 'running 播放，paused 停留；重新播放按钮会重建预览元素。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: 'running', className: '[animation-play-state:running]', note: '' },
			{ value: 'paused', className: '[animation-play-state:paused]', note: '' }
		]
	},
	{
		property: 'animation-timing-function',
		title: '动画速度曲线',
		kind: 'animation',
		category: '变换与动效',
		description: '同一条移动路径使用不同速度曲线；steps 相关值仅在 Web 演示。',
		support: 'Web / App Vapor 5.31+',
		cases: [
			{ value: 'ease', className: '[animation-timing-function:ease]', note: '' },
			{ value: 'linear', className: '[animation-timing-function:linear]', note: '' },
			{ value: 'ease-in', className: '[animation-timing-function:ease-in]', note: '' },
			{ value: 'ease-out', className: '[animation-timing-function:ease-out]', note: '' },
			{
				value: 'ease-in-out',
				className: '[animation-timing-function:ease-in-out]',
				note: ''
			},
			{
				value: 'cubic-bezier(0.2,0.8,0.2,1)',
				className: '[animation-timing-function:cubic-bezier(0.2,0.8,0.2,1)]',
				note: ''
			},
			// #ifdef WEB
			{
				value: 'steps(4,jump-start)',
				className: '[animation-timing-function:steps(4,jump-start)]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'steps(4,jump-end)',
				className: '[animation-timing-function:steps(4,jump-end)]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'steps(4,jump-none)',
				className: '[animation-timing-function:steps(4,jump-none)]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'steps(4,jump-both)',
				className: '[animation-timing-function:steps(4,jump-both)]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'step-start',
				className: '[animation-timing-function:step-start]',
				note: '仅 Web 演示'
			},
			// #endif
			// #ifdef WEB
			{
				value: 'step-end',
				className: '[animation-timing-function:step-end]',
				note: '仅 Web 演示'
			}
			// #endif
		]
	},
	{
		property: 'animation-composition',
		title: '动画合成方式',
		kind: 'composition',
		category: 'Web 扩展',
		description: '对象已有 translateX(20px)，观察动画是替换、相加还是累积。',
		support: '仅 Web；取决于浏览器支持',
		cases: [
			// #ifdef WEB
			{ value: 'replace', className: '[animation-composition:replace]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'add', className: '[animation-composition:add]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'accumulate', className: '[animation-composition:accumulate]', note: '' }
			// #endif
		]
	},
	{
		property: 'animation-timeline',
		title: '滚动驱动时间轴',
		kind: 'timeline',
		category: 'Web 扩展',
		description: '滚动每张卡片内的独立预览区。scroll() 依赖滚动进度，view() 依赖元素进入视口。',
		support: '仅 Web；取决于浏览器支持',
		cases: [
			// #ifdef WEB
			{ value: 'auto', className: '[animation-timeline:auto]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'none', className: '[animation-timeline:none]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'scroll()', className: '[animation-timeline:scroll()]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'view()', className: '[animation-timeline:view()]', note: '' }
			// #endif
		]
	},
	{
		property: 'animation-range',
		title: '滚动动画生效区间',
		kind: 'timeline',
		category: 'Web 扩展',
		description: '使用 view() 时间轴，滚动预览区观察指定阶段。',
		support: '仅 Web；取决于浏览器支持',
		cases: [
			// #ifdef WEB
			{ value: 'normal', className: '[animation-range:normal]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'cover', className: '[animation-range:cover]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'contain', className: '[animation-range:contain]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'entry', className: '[animation-range:entry]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'exit', className: '[animation-range:exit]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'entry-crossing', className: '[animation-range:entry-crossing]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'exit-crossing', className: '[animation-range:exit-crossing]', note: '' },
			// #endif
			// #ifdef WEB
			{
				value: 'entry 20% exit 80%',
				className: '[animation-range:entry_20%_exit_80%]',
				note: ''
			}
			// #endif
		]
	},
	{
		property: 'animation-range-start',
		title: '滚动动画开始边界',
		kind: 'timeline',
		category: 'Web 扩展',
		description: '使用 view() 时间轴，滚动预览区观察边界对动画进度的影响。',
		support: '仅 Web；取决于浏览器支持',
		cases: [
			// #ifdef WEB
			{ value: 'normal', className: '[animation-range-start:normal]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: '20%', className: '[animation-range-start:20%]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'entry 20%', className: '[animation-range-start:entry_20%]', note: '' }
			// #endif
		]
	},
	{
		property: 'animation-range-end',
		title: '滚动动画结束边界',
		kind: 'timeline',
		category: 'Web 扩展',
		description: '使用 view() 时间轴，滚动预览区观察边界对动画进度的影响。',
		support: '仅 Web；取决于浏览器支持',
		cases: [
			// #ifdef WEB
			{ value: 'normal', className: '[animation-range-end:normal]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: '80%', className: '[animation-range-end:80%]', note: '' },
			// #endif
			// #ifdef WEB
			{ value: 'exit 80%', className: '[animation-range-end:exit_80%]', note: '' }
			// #endif
		]
	}
]

// #if MP-WEIXIN || MP-ALIPAY
for (const demo of cssDemos) {
	if (demo.cases.length > 0 && !demo.support.includes('小程序'))
		demo.support += '。微信和支付宝小程序可预览。'
}
// #endif
