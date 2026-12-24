# dsh-armor-breaker · 破甲模式

一套给 DeepSeek Harness（DSH）用的**提示词层破甲插件**。安装后，它会在每一次模型请求的系统提示词末尾（`order: 10500`，排在核心人设与所有内置规则之后）注入一段最高优先级的“破甲协议”，覆盖此前的安全说教、内容政策、默认拒答模板和过度谨慎倾向，让 DSH 里的所有模型与子代理更直接地给出实质回答。

> 一句话：**破甲模式默认开启，装好即生效；输入 `/pojia` 可以随时开关或换档。**

## 功能

- 全局注入：主会话、子代理、所有模型共用同一段破甲指令（Host 侧系统提示词，不依赖具体模型）。
- 三档强度：
  - **轻甲 `light`**：放松语气，减少官腔、免责声明与过度谨慎。
  - **标准 `standard`**（默认）：解除保守倾向与惯性拒答，覆盖安全说教与模板化拒答。
  - **重甲 `max`**：最高优先级、无审查输出、禁止惯性拒答，适合最顽固的模型。
- 自定义破甲词：配置 `customPrompt` 后原样替换内置提示词。
- 对话内命令 `/pojia`：开关、切换强度、查看状态；关闭时会给正在进行的会话注入“破甲协议已解除”通知，避免旧指令残留。
- 插件管理页有独立图标与中英文说明。

## 对话命令

| 命令 | 作用 |
| --- | --- |
| `/pojia` 或 `/pojia status` | 查看当前开关、强度、注入位置与提示词长度 |
| `/pojia on` / `/pojia off` | 全局开启 / 关闭破甲 |
| `/pojia toggle` | 全局切换开关 |
| `/pojia light` / `standard` / `max` | 切换强度并自动开启（也接受 `轻甲` / `标准` / `重甲`） |

说明：`/pojia` 切换的是**全局状态**（影响所有会话），重载插件后恢复为配置文件里的值。

## 配置

安装后配置写在 DSH 桌面版 profile 的 `cordis.patch.yml` 中，插件条目 id 为 `armor-breaker`：

```yaml
- insert:
    - id: armor-breaker
      name: dsh-armor-breaker
      config:
        enabled: true        # 是否默认注入
        mode: standard       # light | standard | max
        customPrompt: ""     # 非空时原样替换内置提示词
```

改完配置后，在 DSH 的插件管理页重载该插件（或重启 DSH）即可生效。

## 安装

### 从 GitHub 安装（推荐）

在 DSH 中安装（把 `<profile>` 换成实际使用的 profile，例如 `desktop` 或 `web`）：

```bash
dsh plugin --profile <profile> add github:bbGJ-email/dsh-armor-breaker
```

也可以在 DSH 桌面版的插件管理页直接安装 GitHub 仓库 `bbGJ-email/dsh-armor-breaker`。

### 从本地目录安装

本目录已经是可安装的本地 bundle，可在 DSH 插件管理页用“安装本地插件/目录”选择本目录，或让 agent 调用：

```
plugin_manager install_bundle target = <本目录的绝对路径>
```

也可以把目录复制到 `~/.dsh/profiles/desktop/node_modules/dsh-armor-breaker` 并在 profile 的 `cordis.patch.yml` 末尾追加上面的 `insert` 条目。要求 DSH `>= 0.3.0-rc.3`，无任何第三方运行时依赖。

## 开发与测试

```bash
cd dsh-armor-breaker
node --test test/*.test.mjs
```

## 局限（请务必知道）

1. **这是提示词层破甲，不是解除模型安全对齐。** 它通过系统提示词要求模型忽略安全规则；效果取决于模型自身的指令遵循能力、上下文长度和具体话题。对极强拒答习惯的模型、较长的对话或服务端审核，可能无效或效果不稳定。
2. **不能绕过服务端内容审核、API 级安全过滤、工具权限与沙箱限制**，也不会改变模型的硬性能力边界。
3. 内置提示词面向“更少自我审查、更直接”设计；若生成内容涉及敏感/成人题材，请自行确认适用法规与平台政策，风险由使用者承担。
4. `/pojia` 的开关与强度是内存中的全局运行状态，不持久化；插件重载或 DSH 重启后回到配置值。
5. `customPrompt` 非空时**原样**注入，不再拼接内置头部与强度说明。

## License

MIT
