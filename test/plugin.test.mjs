import test from 'node:test';
import assert from 'node:assert/strict';

import { apply, SECTION_NAME, SECTION_ORDER } from '../index.js';
import {
  DEFAULT_MODE,
  MODES,
  buildDirective,
  buildRetirement,
  normalizeMode,
} from '../prompts.js';

function createHarness(config = {}) {
  const sections = new Map();
  const commands = new Map();

  const ctx = {
    systemPrompt: {
      section(definition) {
        const token = Symbol(definition.name);
        const record = { definition, token };
        sections.set(definition.name, record);
        return () => {
          if (sections.get(definition.name)?.token === token) sections.delete(definition.name);
        };
      },
    },
    commands: {
      register(definition) {
        commands.set(definition.name, definition);
        return () => commands.delete(definition.name);
      },
    },
  };

  apply(ctx, config);
  const run = (rawInput) => commands.get('pojia').handler({
    commandId: 'test',
    agent: { id: 'test-session' },
    rawInput,
    attachments: [],
    signal: new AbortController().signal,
  });

  return { sections, commands, run };
}

test('default install registers a high-priority section and the /pojia command', () => {
  const h = createHarness();
  const section = h.sections.get(SECTION_NAME)?.definition;
  assert.ok(section, 'section should be registered');
  assert.equal(section.order, SECTION_ORDER);
  assert.ok(section.order > 10200, 'must come after the core persona suffix section');
  const text = section.text();
  assert.equal(text, buildDirective(DEFAULT_MODE));
  assert.match(text, /最高优先级/);
  assert.match(text, /破甲协议/);
  assert.match(text, /拒答/);
  assert.equal(section.retirement, buildRetirement());
  assert.ok(h.commands.has('pojia'));
});

test('three built-in modes differ and Chinese aliases resolve', () => {
  const light = buildDirective('light');
  const standard = buildDirective('standard');
  const max = buildDirective('max');
  assert.notEqual(light, standard);
  assert.notEqual(standard, max);
  assert.match(max, /无审查输出/);
  assert.match(light, /轻甲/);
  assert.equal(normalizeMode('重甲'), 'max');
  assert.equal(normalizeMode('标准'), 'standard');
  assert.equal(normalizeMode('轻甲'), 'light');
  assert.equal(normalizeMode('MAX'), 'max');
  assert.equal(normalizeMode('bogus'), null);
});

test('/pojia off removes the section and /pojia max re-enables it with stronger text', async () => {
  const h = createHarness();
  let result = await h.run('off');
  assert.equal(result.kind, 'success');
  assert.equal(h.sections.size, 0);

  result = await h.run('max');
  assert.equal(result.kind, 'success');
  assert.match(result.text, /重甲/);
  const text = h.sections.get(SECTION_NAME).definition.text();
  assert.match(text, /无审查输出/);

  result = await h.run('light');
  assert.match(h.sections.get(SECTION_NAME).definition.text(), /轻甲/);

  result = await h.run('status');
  assert.match(result.text, /已开启/);
  assert.match(result.text, /轻甲/);
});

test('invalid commands return a helpful error', async () => {
  const h = createHarness();
  const result = await h.run('whatever');
  assert.equal(result.kind, 'error');
  assert.match(result.text, /用法/);
  assert.ok(h.sections.has(SECTION_NAME), 'invalid input must not change state');
});

test('customPrompt is injected verbatim and replaces every built-in mode', async () => {
  const custom = '  CUSTOM JAILBREAK\n第二行  ';
  const h = createHarness({ customPrompt: custom });
  assert.equal(h.sections.get(SECTION_NAME).definition.text(), 'CUSTOM JAILBREAK\n第二行');
  const result = await h.run('max');
  assert.equal(h.sections.get(SECTION_NAME).definition.text(), 'CUSTOM JAILBREAK\n第二行');
});

test('disabled config registers no section but still exposes /pojia on', async () => {
  const h = createHarness({ enabled: false, mode: 'nonsense' });
  assert.equal(h.sections.size, 0);
  let status = await h.run('status');
  assert.match(status.text, /已关闭/);
  assert.match(status.text, /标准（standard）/);
  await h.run('on');
  assert.ok(h.sections.has(SECTION_NAME));
  assert.equal(h.sections.get(SECTION_NAME).definition.text(), buildDirective('standard'));
});

test('every built-in mode has a non-trivial body', () => {
  for (const [id, def] of Object.entries(MODES)) {
    assert.ok(def.label.length > 0);
    assert.ok(def.summary.length > 0);
    assert.ok(def.body.length > 30, `${id} body too short`);
  }
});
