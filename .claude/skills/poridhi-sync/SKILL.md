---
name: poridhi-sync
description: >-
  Crawl poridhi.io's "MASTERING AWS & DEVOPS SEASON 4" course via the Playwright
  MCP browser tool, diff it against the last known structure, and for every
  newly-unlocked Live/Class/Lab/Interview item automatically build the matching
  lesson (.md), lab exam (.labexam.json), quiz bank, and any new shell-simulator
  capability it needs — end to end, no manual screenshot/PDF hand-off required.
  Trigger this with "notun poridhi content check koro" / "poridhi sync koro" or
  whenever the user says a new module/milestone unlocked on Poridhi.
---

# Poridhi sync — auto-detect new course content and build lessons

This replaces the old manual workflow (user screenshots a Poridhi page → pastes
it in chat). Instead: drive the real, authenticated poridhi.io site with the
Playwright MCP browser tool, detect what's new, and run the exact same
lesson-building pipeline used for `wv0`/`wv1` this project — autonomously.

Read this whole file before starting. It encodes hard-won lessons from the
first manual crawl (2026-08-09) — skipping steps here reproduces bugs that were
already found and fixed once.

## 0. Prerequisites (one-time, already done for this repo)

- `.mcp.json` at the repo root registers the `playwright` MCP server, pointed at
  a Node 20+ binary explicitly (this machine's default `node` is v18, which
  `@playwright/mcp` refuses to run under — see the `env.PATH` override in
  `.mcp.json`). If MCP tools named `mcp__playwright__*` aren't showing up via
  ToolSearch, tell the user to reload the VS Code window — don't re-diagnose
  the Node version issue from scratch, it's already solved.
- Chromium is downloaded to `~/Library/Caches/ms-playwright/`. If a fresh
  machine reports `Chromium distribution ... is not found`, run the exact
  command the error suggests (`npx @playwright/mcp install-browser <name>` or
  `npx playwright install chromium`) via Bash with the same `PATH` override.
- The persistent browser profile is already authenticated to poridhi.io as the
  user (`habibur-nobel`). Do not attempt to log in — if a page redirects to
  `/login`, stop and tell the user the session expired; do not ask for
  credentials.

## 1. Crawl and diff

1. `browser_navigate` to `https://poridhi.io/course-content/v3/69a090fa3a34cc047c253fb7`
   (the course root). Confirm you're still authenticated (page shows
   `habibur-nobel` / a real progress %, not a login redirect).
2. Read the current structure from `docs/research/poridhi-season4-structure.md`
   — this is the source of truth for "what we already know about". It records,
   per milestone, which modules are locked (🔒) vs. have content, and per
   module the exact item list with type (Live/Class/Lab/Interview).
3. For each milestone, click into it and run this extraction snippet via
   `browser_evaluate` to get the module list:
   ```js
   () =>
     Array.from(document.querySelector("main").querySelectorAll("h4")).map(
       (h) => h.textContent.trim(),
     );
   ```
4. For each module that the doc marked 🔒 locked, re-check it: click the module
   name (find it in the sidebar `aside` by exact text, click its
   `closest('[class*="cursor-pointer"]')` ancestor — see the click snippet in
   step 5). If the URL changes and item rows appear, it just unlocked. If the
   URL stays put, it's still locked — skip it silently, don't re-report it as
   "still locked" every run unless the user asks for a full status dump.
5. For each module that already had content, re-open it and re-run the item
   extractor (below) to catch a module gaining NEW items without unlocking as
   a whole (e.g. an 11th item added to a 10-item module).

### Click-by-text helper (avoids stale `ref=` ids across snapshots)

```js
() => {
  const container =
    document.querySelector('aside, [role="complementary"]') || document;
  const els = Array.from(container.querySelectorAll("*")).filter(
    (el) => el.children.length === 0 && el.textContent.trim() === TEXT_HERE,
  );
  if (!els.length) return "not found";
  (els[0].closest('[class*="cursor-pointer"]') || els[0]).click();
  return { clicked: true, url: location.href };
};
```

### Item-list extractor (per module, run via `browser_evaluate` after clicking in)

```js
() => {
  const STATUS_ICONS = new Set([
    "circle-check-big",
    "chevron-down",
    "chevron-up",
    "lock",
    "panel-left-close",
    "panel-left-open",
    "arrow-left",
    "zoom-out",
    "zoom-in",
    "maximize",
    "layers",
  ]);
  const aside = document.querySelector('aside, [role="complementary"]');
  const rows = new Map();
  document.querySelectorAll('main svg[class*="lucide-"]').forEach((svg) => {
    if (aside && aside.contains(svg)) return; // skip sidebar duplicates
    const m = (svg.getAttribute("class") || "").match(/lucide-([a-z-]+)/);
    const icon = m ? m[1] : null;
    if (!icon || STATUS_ICONS.has(icon)) return;
    const row = svg.closest("div");
    if (!row) return;
    const text = row.textContent.trim();
    if (
      !text ||
      text.length > 150 ||
      /\d+(Lab|Live|Interview|Class)/.test(text)
    )
      return;
    const key = icon + "::" + text; // compound key!
    if (!rows.has(key)) rows.set(key, { text, icon });
  });
  return Array.from(rows.values());
};
```

**Two bugs already found and fixed here, don't reintroduce them:**

- Dedup key MUST be `icon + '::' + text`, not `text` alone. A Class item and
  its paired Lab item often share the exact same title — deduping by text
  alone silently drops half the items (verified: this dropped 7 of 16 items
  in the "Mininet" module on first pass).
- Wait for React to actually render after a click before extracting — a
  single combined `async () => { click(); await sleep(700); return extract(); }`
  call returned an empty array once (React hadn't committed yet inside the
  same `evaluate` tick). Always do click and extract as **two separate**
  `browser_evaluate` calls.

Icon → type map: `radio` = Live, `circle-play` = recorded Class, `flask-conical`
= Lab, `brain` = Interview Test. A module's badge (e.g. "9 Lab · 3 Live ·
1 Interview") is the checksum — if your extracted counts don't match it,
something was missed; re-run before trusting the diff.

6. Compute the diff: new modules unlocked, new items inside already-open
   modules, or (rare) new milestones. If nothing changed, say so and stop —
   don't rebuild anything that already exists.

## 2. For each newly-found item, gather source content

**Live class / recorded Class item:** No video transcript is available and
none should be attempted. Per the user's standing rule, the lesson is built
from **the topic name alone** (plus the sibling Lab's content once you have
it) — comprehensive, A-Z, beginner-to-pro-in-depth, with real-life analogies,
exactly like `wv1l1`–`wv1l4` were built. Do not try to scrape video content.

**Interview Test item:** Just a title; build the quiz-only mock lesson the
same way `wv0l13` / `wv1l10` were built (no labexam.json, `type: mock`,
`passPercent: 85`, ~24 questions spanning the whole module).

**Lab item — the part that costs real quota, read this carefully:**

The pre-launch Lab page (`?type=lab`) only shows a **generic** boilerplate
overview ("fresh Ubuntu VM, VS Code pre-installed...") — never the actual
step-by-step lab guide. The real instructions only appear _inside_ the live
lab environment after clicking **Start**, and starting a lab spends from a
**shared, finite quota** shown on that same page ("Total Hour" / "Remaining" /
"Lab Count X/20"). The user has explicitly approved spending this quota for
sync runs (decided 2026-08-10) — but spend it carefully:

1. Before clicking Start, read and log the current "Remaining" hours so you
   can report spend afterward.
2. Click `Start`. Wait for the environment to finish booting (poll with
   `browser_wait_for` rather than a fixed sleep — the VM provisioning time is
   unknown and probably not instant).
3. **This exact extraction flow inside the live lab UI has not been mapped
   yet** (no real lab has been started as of 2026-08-10). On the very first
   real run: take a `browser_snapshot` of the booted environment, locate
   whichever panel holds the written instructions (likely a side panel next
   to the VS Code/terminal view, possibly in an iframe), and extract its text.
   **Update this section of the skill file with the concrete selector/steps
   once you've seen it once** — don't re-discover it from scratch on every
   run.
4. As soon as the instructions text is captured, **stop/exit the lab
   session immediately** (the sidebar's stop/exit icon, per the overview
   text) to stop burning quota. Do not leave a lab running after you've
   extracted what you need.
5. Report hours spent (before vs. after) alongside the sync summary.

If at any point remaining quota looks low (say, under 2 hours) or a Start
click fails, stop and ask the user before proceeding to the next lab — don't
silently drain the account.

## 3. Build the lesson (same pipeline as wv0/wv1)

This is unchanged from how `wv0`/`wv1` were built this session — follow it
exactly, module by module, item by item:

1. Content files live at `apps/frontend/content/worlds/<worldId>/<lessonId>.md`
   (+ `.labexam.json` for labs, optional `.commands.json` for lecture command
   panels), quiz banks at
   `apps/backend/src/curriculum/data/quizzes/<lessonId>.json`, and the tree
   lives in `apps/backend/src/curriculum/data/worlds.json`.
2. A new Poridhi _module_ = a new `world` entry (`wv<n>`, next available
   number). Its Live/Class items map to `type: "lesson"`, Lab items to
   `type: "workshop"` (each gets a `.labexam.json`), and its Interview item to
   a trailing `type: "mock"` lesson.
3. **Before writing a lab's `.labexam.json`**, check whether
   `apps/frontend/src/lib/lab-exam/engine.ts` already simulates every command
   the real lab needs (e.g. a new lab teaching `kubectl` or `terraform` will
   need brand-new simulator support — this engine currently only covers
   Linux/bash/grep/sed/awk/pipes/permissions/sudo/systemd/perf/logging). If a
   needed command is missing:
   - Extend `engine.ts` with the new command, following the existing
     `executeOne` switch-case pattern (see how `sort`/`uniq` or the generic
     `>`/`>>`/`<`/`2>`/`2>&1`/`/dev/null` redirection layer were added this
     session for the exact shape to follow).
   - `npx tsc --noEmit` in `apps/frontend` after every engine change — it must
     stay clean.
   - Bundle for testing: `npx esbuild src/lib/lab-exam/engine.ts --bundle
--platform=node --format=cjs --outfile=/tmp/engine-test.cjs` from
     `apps/frontend`, then smoke-test the new command directly against a
     temp Node script (not inline `node -e` — nested `$`/backtick escaping
     between bash and JS breaks silently; always write the answers to a
     `.js` file in the scratchpad dir and `node` it).
4. Write the lesson prompts so the **student never sees the literal
   command to type** — lecture `.md` may show commands in prose/a commands
   panel, but lab tasks must describe _what_ to achieve, never _how_, and any
   `hints[]` should nudge syntax without spelling out the exact answer when
   avoidable.
5. Known `LabExamCheck` authoring traps to avoid (all discovered and fixed
   this session — see `docs/research/` history if you need the postmortems):
   - Never use a task whose "correct answer" naturally errors (`ctx.result.error`
     auto-fails every check) — move such demonstrations to an unscored bonus
     note in the `.md` instead.
   - `check.ref` re-runs the reference command on **pre-task state** — only
     valid for read-only/inspection commands. Never use `ref` to validate a
     mutating command (`rm`, `mkdir`, `sed -i`, `>`/`>>` redirects, `tee`); use
     a `paths`/`pathModes`/`usersState` structural check or a follow-up
     read-only `cat`/`wc` task instead.
   - Every `paths`/`targets` entry needs an explicit `"type": "file"` or
     `"dir"` — omitting it makes the check always fail (`undefined !== "file"`).
   - In awk command strings, never backslash-escape `$` (write `$3`, not
     `\$3`) — the sim's tokenizer doesn't support escaped characters inside
     quotes, and `\$3` silently breaks the awk transpiler while the engine
     reports a generic parse error string instead of a hard failure, which
     can make a broken check look like it "passes" if both sides of a `ref`
     comparison are equally broken. Use single-quote-outer / double-quote-inner
     for any awk program that itself needs an embedded string literal
     (`awk -F',' '$3 == "Engineering" {...}'`), never backslash-escaped quotes
     inside a single quoting style — the tokenizer has no escape support at
     all.
6. Multi-line file content in a task can only be built as a sequence of
   single-line `echo >`/`echo >>` tasks (the terminal input is single-line) —
   never assume heredoc/multi-line paste is possible.
7. Write the quiz bank: 14–24 questions depending on lesson vs. mock type,
   `easy`/`medium`/`hard` split, matching the Bengali tone and trap-question
   style already established (see any `wv1l*.json` quiz file for the pattern).
8. **Round-trip test every labexam.json before marking it done**: bundle the
   engine, script the exact "correct" answer sequence through
   `execute()`/`evaluateCheck()` per task, and require **100/100**. Don't skip
   this — every subtle bug found this session (backslash-escaping, missing
   `type: file`, `ref` on mutations, `sort -n` on non-leading-numeric input,
   unstable `sort -r`) was only caught by actually running this test, not by
   reading the JSON.
9. Flip `contentReady: true` in `worlds.json` only after the round-trip test
   passes.

## 4. Report, don't auto-ship

After a sync run, summarize for the user (in Bengali, per their established
preference) — don't just silently commit:

- What's new since the last known structure (milestones/modules/items).
- What was built (lesson/lab/quiz counts) and each lab's round-trip score.
- Any new simulator capability added to `engine.ts` and what it now supports.
- Lab quota spent this run (hours before → after) and how much remains.
- Anything skipped or blocked (locked module, Start failed, quota too low,
  extraction pattern for a new tool/environment not yet mapped).

Update `docs/research/poridhi-season4-structure.md` with the new structure so
the next sync run's diff is accurate. Leave the actual `git commit` to the
user unless they've explicitly asked this skill to commit on their behalf.
