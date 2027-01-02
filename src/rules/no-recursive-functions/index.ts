import stylelint from 'stylelint'
import type { Root } from 'postcss'
import { get_definitions, walk_function_calls } from '../../utils/function-mixin.js'
import { define_rule } from '../../utils/define-rule.js'
import { get_value_offset } from '../../utils/offsets.js'

const { utils } = stylelint

const rule_name = 'projectwallace/no-recursive-functions'

const messages = utils.ruleMessages(rule_name, {
	rejected: (name: string) => `Unexpected recursive call of @function "${name}" in its own body`,
})

function ruleFunction(primaryOption: true) {
	return (root: Root, result: stylelint.PostcssResult) => {
		const validOptions = utils.validateOptions(result, rule_name, {
			actual: primaryOption,
			possible: [true],
		})

		if (!validOptions) {
			return
		}

		function report(
			node: Parameters<typeof utils.report>[0]['node'],
			message: string,
			location: { word?: string; index?: number; endIndex?: number } = {},
		) {
			return utils.report({ result, ruleName: rule_name, message, node, ...location })
		}

		// referenceRoots is available in stylelint >=17.9.0; undefined in older versions

		for (const definition of get_definitions(root, 'function')) {
			definition.node.walkDecls((declaration) => {
				// A call in a conditional rule might never be evaluated, so only look at the top level
				if (declaration.parent !== definition.node) {
					return
				}
				walk_function_calls(declaration, (name, node) => {
					if (name === definition.name) {
						const index = get_value_offset(declaration) + node.start
						report(declaration, messages.rejected(name), { index, endIndex: index + name.length })
					}
				})
			})
		}
	}
}

const plugin: stylelint.Plugin = define_rule(rule_name, ruleFunction, messages)

export default plugin
