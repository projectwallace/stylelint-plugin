import stylelint from 'stylelint'
import type { Root, Container } from 'postcss'
import { get_definitions } from '../../utils/function-mixin.js'
import { is_custom } from '@projectwallace/css-parser/string-utils'
import { define_rule } from '../../utils/define-rule.js'

const { utils } = stylelint

const rule_name = 'projectwallace/no-shadowed-parameters'

const messages = utils.ruleMessages(rule_name, {
	rejected: (name: string, owner: string) =>
		`Unexpected local variable "${name}" that shadows a parameter of ${owner}`,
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

		function check(
			container: Container,
			{ kind, name }: ReturnType<typeof get_definitions>[number],
			names: Set<string>,
		) {
			container.walkDecls((declaration) => {
				if (is_custom(declaration.prop) && names.has(declaration.prop)) {
					report(declaration, messages.rejected(declaration.prop, `@${kind} ${name}`), {
						word: declaration.prop,
					})
				}
			})
		}

		for (const definition of get_definitions(root)) {
			const names = new Set(definition.params.map((parameter) => parameter.name))
			if (names.size === 0) {
				continue
			}
			if (definition.kind === 'function') {
				check(definition.node, definition, names)
			} else {
				// In a mixin only @private properties shadow a parameter
				definition.node.walkAtRules(/^private$/i, (at_rule) => check(at_rule, definition, names))
			}
		}
	}
}

const plugin: stylelint.Plugin = define_rule(rule_name, ruleFunction, messages)

export default plugin
