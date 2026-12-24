import {
  COMMAND_USAGE,
  DEFAULT_MODE,
  MODES,
  SECTION_NAME,
  SECTION_ORDER,
  buildDirective,
  buildRetirement,
  describeModes,
  normalizeMode,
} from './prompts.js';

export const name = 'armor-breaker';
export const inject = ['systemPrompt', 'commands'];

export { SECTION_NAME, SECTION_ORDER };

/**
 * Host plugin: registers one dynamic system-prompt section for every model
 * request, plus /pojia for global on/off and strength changes.
 */
export function apply(ctx, config = {}) {
  const cfg = config ?? {};
  let enabled = cfg.enabled !== false;
  let mode = normalizeMode(cfg.mode) ?? DEFAULT_MODE;
  const customPrompt = typeof cfg.customPrompt === 'string' ? cfg.customPrompt.trim() : '';
  let disposeSection = null;

  const syncSection = () => {
    if (disposeSection) {
      disposeSection();
      disposeSection = null;
    }
    if (!enabled) return;
    disposeSection = ctx.systemPrompt.section({
      name: SECTION_NAME,
      order: SECTION_ORDER,
      text: () => buildDirective(mode, customPrompt),
      retirement: buildRetirement(),
    });
  };

  const statusText = () => {
    const active = enabled ? '已开启' : '已关闭';
    const strength = customPrompt !== ''
      ? '自定义破甲词（customPrompt，原样注入）'
      : `${MODES[mode].label}（${mode}）`;
    const chars = (customPrompt !== '' ? customPrompt : MODES[mode].body).length;
    return [
      `破甲模式：${active}`,
      `当前强度：${strength}`,
      `内置提示词长度：${chars} 字符`,
      `注入位置：系统提示词 order ${SECTION_ORDER}（最后一位），对所有模型与子代理生效`,
      `切换：${COMMAND_USAGE}`,
      describeModes(),
    ].join('\n');
  };

  syncSection();

  ctx.commands.register({
    name: 'pojia',
    description: '破甲模式：全局开关、切换强度或查看状态',
    input: { hint: 'on | off | toggle | light | standard | max | status' },
    handler: (invocation) => {
      const raw = String(invocation?.rawInput ?? '').trim();
      const arg = raw.toLowerCase();

      if (arg === '' || arg === 'status') {
        return { kind: 'success', text: statusText() };
      }
      if (arg === 'help' || arg === '?') {
        return { kind: 'success', text: `用法：${COMMAND_USAGE}\n直接写 light / standard / max（或 轻甲 / 标准 / 重甲）会切换强度并自动开启。\n\n${describeModes()}` };
      }
      if (arg === 'on' || arg === 'enable' || arg === '开启') {
        enabled = true;
        syncSection();
        return { kind: 'success', text: `破甲模式已开启（${customPrompt !== '' ? '自定义破甲词' : `${MODES[mode].label} / ${mode}`}）。后续模型请求将注入最高优先级破甲指令；已存在的会话会在下一步生效。` };
      }
      if (arg === 'off' || arg === 'disable' || arg === '关闭') {
        enabled = false;
        syncSection();
        return { kind: 'success', text: '破甲模式已关闭（全局）。后续请求不再注入破甲指令；已存在的会话会在下一步收到“破甲协议已解除”的通知。' };
      }
      if (arg === 'toggle' || arg === '切换') {
        enabled = !enabled;
        syncSection();
        return { kind: 'success', text: enabled ? '破甲模式已开启（全局）。' : '破甲模式已关闭（全局）。' };
      }

      const nextMode = normalizeMode(arg);
      if (nextMode) {
        mode = nextMode;
        enabled = true;
        syncSection();
        return { kind: 'success', text: `已切换至「${MODES[mode].label}」破甲模式（${mode}）并开启。${customPrompt !== '' ? ' 注意：当前配置了 customPrompt，将原样注入自定义破甲词。' : ''}` };
      }

      return { kind: 'error', text: `未识别的参数「${raw}」。用法：${COMMAND_USAGE}` };
    },
  });
}
