# DESIGN.md

The living design record for parth's terminal portfolio. Update it whenever a decision changes.

## Design read

A developer portfolio for recruiters and engineers, written as terminal output. It is dark-first, monospaced, and quiet, built with native CSS and vanilla JS. Most visitors only scroll, and the page must work for them. The shell is an extra for people who want to poke around.

Dials: `DESIGN_VARIANCE 5 / MOTION_INTENSITY 4 / VISUAL_DENSITY 4`.
Variance stays low because a terminal is a single column of text. The layout gets its variety from what each section's command prints, not from a grid.

## Reference, and where we differ

Reference: https://mahmad.me/themes/terminal. It's one scrolling column with `$ cat file` section headers, an ASCII portrait, a GitHub heatmap, and khaki text on `#0d0e0f` in JetBrains Mono.

What we keep: the scrolling column, commands as section headers, the ASCII portrait with its pointer-repel effect, and coloured skill chips (Parth asked for both).

What we change on purpose:

| Reference | Here | Why |
|---|---|---|
| Khaki/amber everywhere | Neutral greys and one mint accent. The only multi-colour area is the skill chips | Our own identity. The colour stays where it helps scanning |
| JetBrains Mono | Geist Mono (self-hosted) | Doesn't look like a copy |
| GitHub heatmap | Advent of Code calendar (`ps aux \| grep advent`) | The heatmap is sparse (60 public contributions) and would hurt the page. The AoC grid is real and updates itself |
| Search box (Ctrl K) | A real shell overlay (`/` or Ctrl K) | Gives the terminal theme an actual use |
| One flat cloud of chips | `ls ~/stack/*`: chips grouped under `languages:`, `backend:` and so on, with dashed chips for familiar or learning | Easier to scan, and the honest skill levels stay visible |
| Experience log | `git log --graph` milestones | Parth has no job history yet. Milestones are true |

## Tokens

All colours are CSS variables in `css/style.css` (`:root` is dark; `[data-theme="light"]` is light).

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#0c0d0e` | `#f2f4f5` | page |
| `--surface` | `#131517` | `#e8ebed` | shell overlay, code blocks |
| `--line` | `#25282b` | `#cdd2d6` | hairlines, 1px borders |
| `--text` | `#d5d6d1` | `#1b1e21` | body |
| `--dim` | `#a2a59f` | `#474d53` | secondary text, comments |
| `--faint` | `#7a7e7c` | `#646b70` | prompts, meta text (AA 4.5:1 on `--bg` in both themes) |
| `--accent` | `#7fdcb1` | `#0b7552` | the single accent: prompt user, links, stars, focus |

The page has no pure black and no pure white, and only one accent. Status labels like `[live]` and `[experiment]` use the accent or dim text.

**Deliberate exception: the skill chips.** Parth asked for coloured chips like the reference, so the stack section uses a six-colour chip palette (`--c1` to `--c6`). `--c1` is the accent, and the others are sand, salmon, rose, sage and orange. Every one passes AA on its chip background in both themes (dark 8.4 to 11.3:1, light 4.8 to 5.2:1). Colours follow a fixed irregular sequence so neighbouring chips rarely match. Don't use these colours anywhere else.

Theme: follows `prefers-color-scheme` on the first visit. The `theme` command and the top-bar toggle save the choice in `localStorage`.

## Type

- Geist Mono variable, `assets/fonts/geist-mono-latin-wght-normal.woff2`, `font-display: swap`. Fallbacks: `ui-monospace, SFMono-Regular, Menlo, monospace`.
- Base size is 15px on desktop and 14px on mobile, with line-height 1.65.
- Hierarchy comes from weight and colour rather than size. The only large text is the name (`clamp(28px, 5vw, 40px)`, weight 600).
- Lowercase everywhere except proper nouns in prose (PyTorch, FastAPI, JETNR), as in a shell.

## Shape

- Square corners: radius `0` on everything except `2px` on the focus ring, and the keyboard keys (`kbd`) use `3px`.
- Use 1px `--line` borders. No shadows, except the shell overlay, which gets a tinted backdrop.

## Layout

- One column, `max-width: 860px`, gutter `24px` (`16px` under 640px).
- Hero: ASCII avatar on the left, `whoami` block on the right. Below 768px they stack and the ASCII shrinks to fit the width.
- Every section starts with a `.cmd` line (`$ ls ~/projects`), which acts as the heading (`<h2>`). There are no other eyebrows.
- Each section prints a different shape:
  - `ls` → expandable folder tree (`<details>`)
  - `cat research.md` → bordered note
  - `ps aux` → process row plus a 25-day grid
  - `ls ~/stack/*` → grouped chip cloud (solid means used in projects, dashed means familiar or learning)
  - `git log --graph` → graph rail with commits
  - `mail` → contact line
- Section spacing is `72px` (`56px` on mobile).

## Motion

The intensity is low, and every animation has a reason.

1. **Boot:** the hero prints one line at a time (stagger about 60ms, 700ms total). It tells the visitor this is a terminal.
2. **Section reveal:** when a section scrolls into view, its command line types out quickly (about 18ms per character) and then the output fades up 6px. It shows that output follows a command. Uses IntersectionObserver and runs once.
3. **Cursor blink:** only on the active prompt, as feedback that you can type there.
4. **Folder expand:** native `<details>`, with the chevron rotating (transform only).
5. **ASCII portrait repel** (`js/ascii.js`): the portrait is redrawn on a canvas with each character as a spring particle. Characters within 30px of the pointer are pushed to the edge of that circle, which forms a ring. They brighten while displaced, trail behind a moving pointer, and spring back (spring 0.11, damping 0.74). It's feedback: the avatar reacts when you touch it. The RAF loop only runs while the pointer is over it or particles are still settling. It recolours on theme change and re-lays itself out on resize. The `<pre>` stays as the layout box and the fallback (reduced motion, or no JS).

`prefers-reduced-motion: reduce` turns all of it off, and content shows instantly. There are no scroll listeners. Only `transform` and `opacity` are animated.

## Shell overlay

Open it with `/` or Ctrl/Cmd K, or by clicking `>_ shell` in the top bar. Close it with Esc or `exit`.
Commands: `help whoami ls cat open projects aoc stack contact mail github linkedin resume theme neofetch history date echo clear sudo exit`.
It has tab completion and ↑/↓ history. Unknown commands print `command not found` with a hint. Output is plain text and links.

## Content rules (also in memory)

- Never invent features or metrics. The JETNR paper is "accepted", not "published".
- Docker and MLOps are only listed under `learning`.
- The adversarial project is presented as an experiment with its actual results.
- The AI agent is tagged `learning` and called a toy. Its path check is described as a guardrail, never as a sandbox.
- Contact shown on the page is email only. The downloadable resume does include the phone number (Parth's choice).
- Don't host third-party copyrighted images, such as NST content photos.

## Open items

- [x] Kidney stone repo now links to `elatedblade/kidney-stone-detection` (Parth's own). The page shows 97% test accuracy on 346 images, taken from its README.
- [x] `virtual-paint` is left off (unmodified fork).
- [x] Neural style transfer: linked, with the style image and the output in `assets/nst/`. The original content photo (Albert Watson's Steve Jobs portrait) is **not** hosted because it's copyrighted. Re-running with Parth's own photo would let all three be shown.
- [x] Resume: `assets/Parth_Sharma_Resume.pdf` (a copy of `Master_Resume.pdf`), downloaded from the hero button and the shell `resume` command. Parth chose this knowing the PDF contains his phone number. **Re-copy it whenever the master resume changes.**
- [x] ASCII avatar: pointer-repel effect added (2026-12-06).
- [ ] Digital attendance, BLUNT, FastMCP calculator, OpenClaw: no repos, so no links.
- [ ] Unstop round 2 result.

## Files

```
index.html          all content (works without JS)
css/style.css       tokens, layout, motion
js/main.js          theme, boot, section reveal, copy email
js/aoc.js           Advent of Code grid (live GitHub tree, with a snapshot fallback)
js/shell.js         shell overlay
js/ascii.js         interactive canvas ASCII portrait
assets/fonts/       Geist Mono (OFL)
assets/nst/         style transfer images (style + output only)
assets/Parth_Sharma_Resume.pdf   resume download
DESIGN.md           this file
tools/qa.js         Playwright QA: dark, light, mobile, shell and AoC screenshots into tools/shots/, plus console errors
tools/ascii.js      regenerates the ASCII portrait from an image (flood-fill background removal, luminance ramp)
tools/ascii-hover.js  QA: frames of the repel effect in both themes, in tools/shots/
```

## Workflow

```
npm install            # Playwright only, for QA
npm run serve          # http://localhost:4173
npm run qa             # in a second terminal
npm run ascii -- path/to/photo.png   # new portrait, writes tools/ascii-*.txt
```

Before shipping: `npm run qa` prints no errors, and the page has no em or en dashes (`grep -c '—\|–' index.html js/*.js` returns 0). Also check both themes and the 390px width.

## Deployment

- Repo: https://github.com/elatedblade/elatedblade.github.io (public). Every commit is authored by Parth only, with no co-author trailer.
- Hosting: GitHub Pages from `main` at the root, live at https://elatedblade.github.io. Every push to `main` redeploys in under a minute.
- `.nojekyll` makes Pages serve files as they are.
- Social preview: `assets/og.png` (1200x630) and favicons (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`). Regenerate with `node tools/og.js` after the name, tagline or avatar changes. The OG tags use absolute `https://elatedblade.github.io/` URLs, so update them if a custom domain is added.
- Run QA against production with `URL=https://elatedblade.github.io/ npm run qa`.

## Changelog

- 2026-12-05: first version.
- 2026-12-05: ASCII portrait rebuilt with background removal. `--dim` and `--faint` raised to pass AA. On mobile the portrait moves below the CTAs, the TOML wraps, the ps table drops the user column, and the shell hint says "tap" on touch devices.
- 2026-12-06: Linked Parth's own kidney stone repo and added its real test metrics. Style transfer linked, with images. Hero CTAs are now mail me, resume (download), github. The shell `resume` command downloads the PDF.
- 2026-12-06: The ASCII portrait now reacts to the pointer (canvas particles, as in the reference). Skills changed from `.stack.toml` to grouped coloured chips (`ls ~/stack/*`), with dashed chips for familiar or learning.
- 2026-12-06: The AoC viewer now closes with a close button, Esc (unless the shell is open), or a second click on the open day. Focus goes back to that day. Leading blank lines in solutions are trimmed.
- 2026-12-06: Deployed to GitHub Pages. Added the favicon set, the OG/Twitter preview image and meta tags, a README and `tools/og.js`.
- 2026-12-25: Added `ai-agent-cli` to the projects, fourth in the list. The order of `PROJECTS` in `js/shell.js` must match the order of the cards in `index.html`.
