# 使用指南

[English](usage.md) · 简体中文

Lastout 记下终端打印过的内容，不用选中文字，就能把上一条命令的输出整理好、复制出来贴给 LLM。本文介绍 macOS 菜单栏 App 和 `lo` 命令行；App 的「设置 → 使用指南」是它的精简版。

## 基本流程

1. **照常使用终端。** 运行 `lo setup` 之后（App 第一次打开时会提示你完成这一步），每个新开的终端都会被录制：每条命令、它的输出、在哪运行、怎么结束的。已经开着的终端，在里面运行一次 `exec zsh`（`exec bash`、`exec fish`、`exec nu`）后开始录制。
2. **复制。** 在任何 App 里按 ⌃⌥⌘C，或者在终端里输入 `lo`。得到的是前台终端的最新输出（前台是别的 App 时，取所有终端里最新的一条），顶部带着命令行，格式是 Markdown。很长的输出只保留开头、出错位置附近（在长度上限放得下的范围内）和结尾，识别到的密钥会被遮盖。
3. **粘贴。** Lastout 从不抢焦点，⌘V 会贴到你原本在输入的地方：和 LLM 的对话、issue、agent。
4. **更早的命令。** ⌃⌥⌘L 把每个终端显示成一张卡片，列出它最近的命令：按数字键复制该终端的最新输出，用方向键选命令，直接打字则搜索所有终端。

`lo` 本身，以及成功执行的 `clear` 或 `cd`，都不算作最新命令。全屏程序（`vim`、`less`、`htop`）复制的是它最后显示的那一屏。长日志中间的错误如果没进复制内容，用 `lo --mode errors` 可以找到。

## 哪些终端

会录制：Ghostty、iTerm2、Terminal、kitty、WezTerm、Alacritty，以及 VS Code、Cursor、Zed 里的终端，它们里面跑 tmux 也可以。不录制：Warp、JetBrains 系 IDE 和 Emacs 的内置终端。

- **tmux 和 screen：** 终端在最前时，⌃⌥⌘C 复制最近跑过命令的那个窗格（0.4.3 起；之前可能复制到进 tmux 之前的命令）。Lastout 分不出哪个窗格属于最前面的窗口，所以同时开着几个 tmux 窗口时，请按 ⌃⌥⌘L 挑选，或者在窗格里运行 `lo`。
- **tmux 看到的是 Lastout 的代理进程：** `#{pane_current_command}` 和默认窗口名显示 `lastout-shell`，靠 `ps -t #{pane_tty}` 判断程序的插件（vim-tmux-navigator）看不到你的程序。`#{pane_current_path}` 会跟着你 `cd`（0.4.3 起），`split-window -c` 在当前目录打开。
- **`~/.zprofile` 会跑两遍：** 终端的登录 zsh 跑一遍，Lastout 里被录制的 zsh 再跑一遍（0.4.3 起，为的是里面的别名、函数和 `GPG_TTY` 都在）。里面带副作用的内容会执行两次：问候语打两遍，在那里启动的 `ssh-agent` 起两个。这类行前面加 `[[ -n $LASTOUT_NONCE ]] ||`，或者挪到 `~/.zshrc`。
- **用 `-ic` 启动的 fish：** 以 `fish -ic '…'` 方式带着终端运行的命令会停在提示符、不执行（fish 没给配置文件区分 `-c` 和交互 shell 的办法）。`zsh -i -c`（Zed 的任务就是这样跑的）和 `bash -i -c` 从 0.4.3 起照常执行。

## 快捷键

### 任何 App 中（App）

| 按键 | |
|---|---|
| ⌃⌥⌘C | 复制最新输出 |
| ⌃⌥⌘L | 选择命令：打开灵动岛、浮窗、侧边停靠或面板，列出所有终端 |

两个都可以在「设置 → 快捷键」里修改。它们是全局快捷键，会从其他 App 手里抢走这个组合键，请避开你常用 App 的快捷键。

### 展开终端时

| 按键 | |
|---|---|
| 1–9 | 复制该终端的最新输出（搜索框为空时） |
| 直接打字 | 搜索所有终端；最近的命令里找不到时，也会搜更早的命令 |
| ↑ ↓ ← → | 在命令、终端之间移动 |
| 单击 | 选中命令 |
| ↵、双击 | 复制选中的命令 |
| ⌘↵、⌘ 单击 | 标记多条，一起复制 |
| ⇥ | 智能、完整或只要错误 |
| esc | 关闭 |

### 终端提示符下

| 按键 | |
|---|---|
| ⌃G | 查找已保存的命令并放到命令行上，不会执行 |
| 打字、↑ ↓（⌃P ⌃N）、↵ | 在列表中：筛选、移动、放到命令行上 |
| ⌃U、esc | 在列表中：清空已输入的内容、取消 |
| `lo` 后按 ⇥ | 补全它的子命令和选项（启用了 `compinit` 的 zsh、bash、fish、nushell） |

默认是 ⌃G，除非你在 `lo setup` 询问时选了别的键；`lo setup --saved-key ctrl-o`（或 `none`、`default`）可以修改。macOS 自带的 `/bin/bash` 3.2 无法修改命令行，在那里 ⌃G 会改为复制该命令。

### 设置窗口中

⌘1–⌘8 切换到对应的设置页；焦点在侧边栏时，↑ ↓ 切换上一页、下一页。

## `lo` 命令

| 命令 | |
|---|---|
| `lo` | 复制当前终端的上一条命令及其输出 |
| `lo -2` | 再往前一条 |
| `lo --last 3` | 最近三条合成一次粘贴，按时间先后排列 |
| `lo --id 41 --id 42` | 指定的几条（编号见 `lo --list`） |
| `lo --global` | 所有终端里最新的一条命令 |
| `lo --running` | 另一个终端里仍在运行的命令到目前为止的输出，比如开发服务器或耗时很长的构建 |
| `lo --mode full` / `errors` | 录下的每一行，整行不切（其他模式每行最多 2000 字符），或只要错误附近的内容；默认是 `smart` |
| `lo --print` / `--plain` | 打印出来而不复制 / 只要纯文本，不带 Markdown |
| `lo --no-redact` | 不遮盖识别到的密钥 |
| `lo --list` | 列出最近的命令及其编号 |
| `lo search QUERY` | 按命令内容查找，或在最近 200 条里按输出查找 |
| `lo wait` | 等正在运行的命令结束，再打印出来 |
| `lo pause --for 30m` / `lo resume` | 暂停录制（所有终端，或加 `--here` 只暂停当前终端）；暂停期间什么都不存，连命令本身也不存。`lo resume` 结束全局暂停，`lo resume --here` 结束这个终端的暂停 |
| `lo forget` | 删除上一条命令（比如不小心打印了密钥）；也可以 `--id 42` 或 `--all`；详见「录制与隐私」 |
| `lo sessions` | 正在录制的终端 |
| `lo doctor` | 检查安装情况，从 rc 文件一直到录制的输出 |
| `lo uninstall` | 把 Lastout 从这台 Mac 上删干净：shell 配置、录制内容和已存命令、设置、钥匙串里的记录、`lo` 和 App（移到废纸篓）。先列出全部、问一次再删；`--dry-run` 只列不删 |

`lo --help` 列出所有选项。复制通过 pbcopy、wl-copy 或 xclip/xsel 完成；在 ssh 会话或没有图形界面的机器上，通过终端本身（OSC 52）复制，在 tmux 和 GNU screen 里也可以。

## 已保存命令

终于跑通的那条命令，连同它是干什么用的，留到下次：

```console
$ kubectl -n staging logs deploy/api --since=1h | grep -i timeout
$ lo save "staging api timeouts, last hour (VPN first)"
```

- **找回来：** 在任何提示符下按 ⌃G，输入 `stag time`，按回车。命令会放到命令行上，光标在末尾；可以先修改，再自己按回车。命令不会自动执行。
- **改为复制：** `lo saved staging`。
- **保存更早的命令：** `lo save "备注" -2`，或 `--id 42`。
- **保存还没运行过的命令：** `lo save "备注" -- 'git log | head'`。
- **管理：** `lo saved --list`、`lo saved --edit ID`、`lo saved --rm ID`。

它们存在 `saved.toml` 里（`lo saved --path` 显示位置）：纯文本的 TOML，可以直接编辑，也可以放进 dotfiles。录制过期清理和 `lo forget` 都不会动它。再次保存同一条命令会更新它的备注；在当前所在仓库里保存的命令排在最前面。

## 录制与隐私

- 以空格开头的命令完全不保存，连命令本身也不存。
- 密钥类工具（`op`、`pass`、`aws configure`、`vault read`、`kubectl get secret` 等）是这一行里的某条命令时，包括写在连写、管道或替换里的（`cd x && op read …`、`… | pass show …`、`echo $(op read …)`），只保留命令行和退出状态，不存输出。引号里的文字不算命令（`git commit -m 'pass'` 会录）。命令行本身也只遮盖识别得到的格式，所以前面没有任何名字、当作普通参数打出来的密钥（`htpasswd -b file user 密码`）仍然看得到，Agent 也读得到：这类命令请在开头加一个空格。
- 遮盖认的是格式，不是所有密钥。认得出的：已知的 token 格式、私钥、URL 里的密码和 token、`Authorization`、`Cookie` 和 `Set-Cookie` 头、`--password` 这类参数、`curl -u`、`mysql -p<密码>`、`sshpass -p`、`docker login -p`、`redis-cli -a`、`openssl … pass:`、`aws configure set`、`gh secret set --body` 里的密码参数，以及 `SECRET=value` 赋值（`DB_PASS=`、`MYSQL_PWD=`、`SECRET_KEY_BASE=`、`APP_KEY=`、`API Key:` 等）。目前认不出（只是常见的几类，不是全部）：前面没有参数名或标签的密钥、Azure 的 `sig=`、Docker `config.json` 里的 `auth`、kubeconfig 里的 `client-key-data`、`.netrc` 里的密码、`aws secretsmanager` 输出里的 `SecretString`、转义过的 JSON 里的密码，以及代码里小写的 `…_key`（`app_key = …`）。紧贴在字母、数字或下划线后面的 token 也可能认不出。贴出去之前请看一眼。
- `lo pause`（或「设置 → 录制 → 暂停」）停止录制；暂停期间什么都不存。
- 旧的录制会自动清理：每个终端 200 条、30 天、最多 500 MB。`lo forget --all`（或「设置 → 录制 → 抹掉…」）立即删除全部。
- `lo forget` 会删掉行和输出文件，并把被删行在数据库里占的字节清零。命令行文字的旧副本可能还留在数据库文件的空闲部分，直到被覆盖；所以如果密码写在了命令行里，请把密码换掉。它不会动你的 shell 历史和备份。`lo` 自己打印的内容（`lo --print`、`--json`）不录制，所以被 forget 的命令不会留下输出副本。

Lastout 记录什么、存在哪、什么会离开你的电脑：见[隐私](privacy.zh-CN.md)。

## 通过 ssh

没有额外设置时，一次 ssh 会话会被记成一条命令。想把远程的每条命令分开记录，并在本地用 `lo` 或 ⌃⌥⌘C 复制：

```bash
lo remote-install me@server      # 每台主机一次：复制 3 个 shell 脚本，不装二进制
lssh me@server                   # 代替 ssh 使用（ssh 的选项都能用）
```

`lo remote-install --uninstall me@server` 可以移除。只对你信任的主机使用 `lssh`：那台主机上的进程可以伪造你录制里的记录。

## 配置

`lo config --init` 会写一份带注释的 `~/.config/lastout/config.toml`（「设置 → 录制 → 编辑配置…」会打开它）。每个选项都在文件里有说明：默认的输出模式和长度、永远不记录的命令或想要保留输出的命令、要额外录制的终端 App、你自己要遮盖的密钥格式。

## 编码 agent

`lo mcp` 是一个 MCP 服务器，只读，每次读取都会遮盖识别到的密钥。「设置 → Agent → 复制配置」给出你所用客户端的配置片段。agent 可以列出你的终端和最近的命令、读取输出、跟踪仍在运行的命令、等待命令结束、搜索；它通过 `lo mcp` 做的任何事都不能修改、删除或运行你终端里的东西，任何 MCP 工具和设置都不能关闭遮盖。如果 agent 还能跑 shell，它和你是同一身份，可以自己运行 `lo --no-redact`。

终端输出是不可信的文本。程序、日志行或网页响应都可能打印写给 Agent 看的指令，包括终端里看不见的文字，Lastout 不会过滤。Agent 从这里读到的内容，请像网页内容一样对待，并保留 Agent 的权限确认。

试用或授权结束后，`lo search`、`lo save`、`lssh` 会说明原因并以状态码 4 退出；`lo mcp` 继续运行、能列工具，但每次调用工具都返回错误说明原因。App 里的免费版仍可用快捷键复制最近一条已结束的命令，命令结束和失败的通知也照常；复制还在运行的命令、从挑选器复制更早的命令、完整和只看报错两种输出，以及运行中命令报错的提醒，需要专业版。

## 出问题时

- **`lo doctor`** 从 rc 文件一直检查到录制的输出，并告诉你该怎么做。
- **某个终端没有被录制：** 它是在接入之前打开的。新开一个标签页，或在里面运行 `exec $SHELL`。
- **快捷键没反应：** 被其他 App 占用了，到「设置 → 快捷键」换一个；或者 Lastout App 没开着：快捷键和 `lo search`、`lo save`、`lo mcp`、`lssh` 都需要它。可以在设置里打开「登录时启动」。
- **报告问题：** 「设置 → 关于 → 导出诊断信息」会生成一个不含任何命令和输出的 zip。把它连同 `lo doctor` 的输出附到 [github.com/Xiang-Suc/lastout-releases](https://github.com/Xiang-Suc/lastout-releases/issues) 的 issue 里。
