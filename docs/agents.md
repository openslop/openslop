# Agents

<p align="center">
  <img src="../assets/features/agents-mcp-light.svg#gh-light-mode-only" alt="OpenSlop is added to Claude Code as an MCP server and allowed in the browser. A prompt's tool calls travel over MCP into the open project: a title, then a script of speech, image and video, which Generate renders" width="100%">
  <img src="../assets/features/agents-mcp-dark.svg#gh-dark-mode-only" alt="OpenSlop is added to Claude Code as an MCP server and allowed in the browser. A prompt's tool calls travel over MCP into the open project: a title, then a script of speech, image and video, which Generate renders" width="100%">
</p>

Your own coding agent can work in OpenSlop: Claude Code, Codex, Cursor or any other app that speaks MCP. It edits the project you have open with Sloppy's tools, on its own sign-in, and you watch the changes land.

## Connect

Add OpenSlop as an MCP server in your agent. **Settings > MCP** has a **Connect via MCP** section with a tab for each agent: Claude Code, Codex, Cursor, Claude, ChatGPT, VS Code, Gemini CLI and Grok. Each tab gives you the command or URL to copy, a one-click link where the agent has one, and what to do next. For example, in Claude Code:

```bash
claude mcp add --transport http --scope user openslop https://app.openslop.ai/api/mcp
```

For any other coding agent, the **All coding agents** tab runs [`add-mcp`](https://github.com/neon-solutions/add-mcp), which finds the agents on your computer and adds OpenSlop to the ones you pick. **Other tools** gives the bare URL for anything that takes a remote (streamable HTTP) MCP server. The commands are the same on macOS, Linux and Windows.

In [local mode](local-mode.md), the tabs use `http://localhost:3000/api/mcp` instead. The Claude, ChatGPT and Grok web apps connect from their own servers and can't reach `localhost`, so those tabs are hidden there. The first time, your agent opens a browser to sign in to OpenSlop and asks you to allow it. Below the tabs, **Connected agents** lists the agents you've allowed so you can disconnect them.

Then open a project in OpenSlop, or ask the agent for a new slop and open the link it gives you. The agent works on the project you opened last, and its edits show up as it makes them. OpenSlop's working rules and skills come with the server, so the agent writes scripts the way Sloppy does.

Your agent can generate too, at the same cost as pressing Generate. It does so only when you ask, or without asking when the project's YOLO mode is on, as it is by default.

## How it works

The MCP endpoint lists Sloppy's tools. Your agent signs in through Supabase Auth's OAuth server and calls them as you. Each call goes over a private Supabase Realtime channel to your newest open project tab, which runs it the way Sloppy would and sends back the result. `new_slop` runs on the server instead, so it works with no project open.
