# pawnschess — Complete App Copywriting & Text Guide

This document lists **every visible text string, label, button, heading, subtitle, placeholder, coach template, bot bio, avatar name, and error message** in **pawnschess**, organized by screen and feature so you can review and edit copy easily.

---

## 1. Brand, SEO & App Metadata

| Key / Element | Current Copy | Purpose | File |
|---|---|---|---|
| App Name (`<title>`, `og:title`, `metadata.json`) | `pawnschess` | Browser tab title, social share title, app registry name | `index.html`, `metadata.json` |
| Wordmark (`BrandMark`) | `pawnschess` | Primary top-bar & sidebar text logo (`pawns` + orange `chess`) | `src/components/BrandMark.tsx` |
| SEO & Meta Description | `Minimal orange-and-black chess platform to play friends online, challenge Stockfish AI, and analyze games.` | Search engine snippet and social link preview | `index.html`, `metadata.json` |

---

## 2. Landing / Login & Sign Up Screen

File: `src/components/OnboardingFlow.tsx`

### Header
| Element | Current Copy | Purpose |
|---|---|---|
| Theme Toggle (Compact tooltip / `aria-label`) | `Switch to light theme` / `Switch to dark theme` | Accessibility label & hover tooltip for Light/Dark toggle |
| Top Right Secondary Button | `Log In` | Opens Google sign-in flow |
| Top Right Primary CTA | `Sign Up` | Opens Google sign-in / registration flow |

### Hero & Auth Card
| Element | Current Copy | Purpose |
|---|---|---|
| Main Headline (`<h1>`) | `Play chess with friends & Stockfish` | Primary landing headline (`Stockfish` highlighted in orange) |
| Subheadline | `Clean orange-and-ivory or obsidian chess. Challenge Play Coach, master bots, invite friends, or review every move.` | Summarizes core game modes and visual themes |
| Avatar Picker Label | `Choose your profile picture` | Prompts player to pick an avatar before continuing |
| Avatar Picker Live Name | *Selected avatar name (e.g. `Grandmaster`)* | Displays currently selected preset avatar title |
| Card Left Button | `Log In` (busy: `Please wait...`) | Main sign-in button |
| Card Right Button | `Sign Up` (busy: `Please wait...`) | Main sign-up button |
| Guest Link | `Continue without signing in →` | Skips login and enters Dashboard as Guest |
| Fallback Auth Error | `Google sign-in was cancelled or blocked.` | Shown when popup login fails or is closed |

### Footer
| Element | Current Copy | Purpose |
|---|---|---|
| Footer Left | `pawnschess` | Brand signature |
| Footer Right | `Built for Play Coach, friends & Stockfish review` | Tagline summarizing core capabilities |

---

## 3. Preset Chess Avatars

File: `src/chess/avatars.tsx`

| Avatar ID | Current Display Label | `aria-label` Template | Purpose |
|---|---|---|---|
| `preset:crown` | `Grandmaster` | `Choose Grandmaster avatar` | Crown orange badge |
| `preset:swords` | `Tactician` | `Choose Tactician avatar` | Crossed swords dark badge |
| `preset:bolt` | `Speed Blitzer` | `Choose Speed Blitzer avatar` | Lightning bolt orange badge |
| `preset:shield` | `Solid Defender` | `Choose Solid Defender avatar` | Shield charcoal badge |
| `preset:flame` | `Gambit Attack` | `Choose Gambit Attack avatar` | Flame deep-orange badge |
| `preset:target` | `Endgame Sniper` | `Choose Endgame Sniper avatar` | Target slate badge |
| `preset:trophy` | `Club Champ` | `Choose Club Champ avatar` | Trophy amber badge |
| `preset:sparkles` | `Brilliant Mind` | `Choose Brilliant Mind avatar` | Sparkles cyan badge |

---

## 4. Theme Toggle Control

File: `src/components/ThemeToggleButton.tsx`

| State | Button Text | Tooltip / `aria-label` | Purpose |
|---|---|---|---|
| Dark Mode Active | `Light` | `Switch to light theme` | Switches app from Obsidian Dark to Ivory Light theme |
| Light Mode Active | `Dark` | `Switch to dark theme` | Switches app from Ivory Light to Obsidian Dark theme |

---

## 5. Profile Dashboard

File: `src/components/ProfileDashboard.tsx` (plus `experienceLabel` in `src/components/BrandMark.tsx`)

### Top Navigation Bar
| Element | Current Copy | Purpose |
|---|---|---|
| Nav Link 1 | `Play Coach` | Opens Coach difficulty setup modal |
| Nav Link 2 | `Play Bots` | Launches quick match vs Elena (1250 Elo) |
| Nav Link 3 | `Friends` | Opens online Friend Lobby modal |
| Nav Link 4 | `Custom Challenge` | Opens Custom Challenge modal |
| Nav Link 5 | `Analysis` | Opens Stockfish Analysis Board |
| Auth CTA (Signed out) | `Connect Google` | Starts Google account connection |
| Auth Button (Signed in) | `Sign Out` | Logs user out to landing screen |

### Player Card & Stats
| Element | Current Copy | Purpose |
|---|---|---|
| Fallback Guest Username | `Guest` / `Player` | Default display name if not signed in |
| Rating Suffix | `{rating} Elo` | Numeric player rating badge |
| Experience Labels (`BrandMark.tsx`) | `New to Chess` · `Weekend Blitzer` · `Club Tactician` · `Endgame Grinder` | Subtitle tag for player skill level |
| Default Style / Pace Tags | `Sharp 1. e4` · `Blitz 3 \| 2` | Subtitle profile tags |
| Avatar Button | `Avatar` (tooltip: `Change profile picture`) | Toggles inline avatar picker drawer |
| Avatar Drawer Heading | `Pick Profile Picture` | Drawer title for switching preset avatars |
| Name Edit Controls | `Edit Name` / `Save` / `Cancel` | Inline username editor |
| Stat Labels | `Games` · `Wins` · `Losses` · `Draws` | 4-column record summary |

### Quick-Launch Mode Tiles
| Tile | Title | Subtitle | Purpose |
|---|---|---|---|
| Primary Orange Tile | `Play Coach` | `Live move symbols & tips` | Opens Play with Coach setup |
| Friends Tile | `Play a Friend` | `Invite link & clocks` | Opens real-time friend match lobby |
| Custom Tile | `Custom Challenge` | `Side, clock & FEN` | Opens custom bot/friend match builder |
| Analysis Mini-Tile | `Analysis Board` | `Stockfish Multi-PV` | Opens free analysis workspace |
| Local Mini-Tile | `Pass & Play` | `2 players local` | Opens 2-player same-screen board |

### Play With Coach Section
| Element | Current Copy | Purpose |
|---|---|---|
| Section Heading | `Play With Coach` | Introduces the 4 Coach tiers |
| Section Subtitle | `Choose your level for live Chess.com-style move classifications (!!, !, ★, ?!, ?, ??) and coaching tips.` | Explains what Play Coach does |
| Section Link | `Custom Coach Setup →` | Opens Coach modal for side & clock customization |
| Card CTA Template | `Start {tier.name} Coach →` | Quick-launches selected Coach tier |

### Challenge Master Bots Section
| Element | Current Copy | Purpose |
|---|---|---|
| Section Heading | `Challenge Master Bots` | Introduces built-in AI personalities + slider |
| Section Subtitle | `Pick a Chess.com-style personality like Magnus or Speedy Naka, or tune Stockfish manually.` | Explains bot selection |
| Bot Card CTA | `Play {bot.name} →` | Launches match against that bot |
| Custom Bot Card Title | `Custom Bot` | Adjustable Stockfish opponent card |
| Custom Bot Sliders | `Skill Level` (`{customSkill}/20`) · `Search Depth` (`d{customDepth}`) | Controls engine strength and depth |
| Custom Bot Button | `Play Custom ({customElo})` | Starts match at chosen Elo slider |

### Friend Rooms & Recent Games Panels
| Element | Current Copy | Purpose |
|---|---|---|
| Panel 1 Heading | `Friend Rooms` | Lists user's online matches |
| Panel 1 Action | `Create or Join →` | Opens Friend Lobby modal |
| Signed-Out Prompt | `Connect Google to host invite-only live rooms with synced clocks.` + `Login with Google` | Prompts sign-in to play friends online |
| Empty Rooms State | `No active friend rooms yet. Create an invite code to start playing.` | Shown when user has 0 active rooms |
| Room Row Format | `vs {opp}` · `{code} · {status} · {moveCount} moves` · `Open` | Active/past friend match summary |
| Panel 2 Heading | `Recent Games` + helper `Click to analyze` | Lists completed matches |
| Empty History State | `Finish a game against Coach, Magnus, or a friend to run a Stockfish Game Review here.` | Encourages finishing a match |
| History Row Format | `{RESULT} vs {opponentName}` · `{resultReason} · {moveCount} plies` · `Analyze` | Loads saved game into Analysis/Review |

---

## 6. Play Coach Tiers & Bot Profiles

File: `src/chess/types.ts` (and custom generator in `src/chess/engine.ts`)

### Coach Tiers (`COACH_TIERS`)
| Tier | Elo | Subtitle | Guidance Note |
|---|---|---|---|
| `Beginner` | `650` | `Learning fundamentals` | `Spots hanging pieces, basic mates, and gentle move coaching.` |
| `Intermediate` | `1150` | `Building tactics` | `Coaches forks, pins, center control, and tactical alertness.` |
| `Advanced` | `1600` | `Club competitor` | `Sharper positional plans, pawn breaks, and endgame technique.` |
| `Master` | `2150` | `Serious sparring` | `High-precision sparring with strict inaccuracy & blunder alerts.` |

### Personality Bots (`BOT_PROFILES`)
| Bot | Elo | Title | Style Note |
|---|---|---|---|
| `Jimmy` | `700` | `Pawn Star Rookie` | `Plays fast, misses tactics, and keeps games relaxed.` |
| `Elena` | `1250` | `Club Tactician` | `Hunts forks and pins in sharp central positions.` |
| `Speedy Naka` | `2150` | `GM Blitz Style` | `Creative sidelines, knight traps, and relentless blitz pressure.` |
| `Magnus` | `2820` | `GM World Champ` | `Universal Carlsen-style precision that squeezes every endgame edge.` |
| `Stockfish ({rating})` *(Custom)* | `450–2950` | `Custom · Lvl {skill}` | `Adjustable engine set to Skill {skill}/20 at depth {depth}.` |

---

## 7. Time Controls

File: `src/chess/types.ts`

| Label | Category | Purpose |
|---|---|---|
| `1 min` | `Bullet` | 60s, no increment |
| `3 min` | `Blitz` | 3m, no increment |
| `3 \| 2` | `Blitz` | 3m + 2s/move increment |
| `5 min` | `Blitz` | 5m, no increment |
| `10 min` | `Rapid` | 10m, no increment |
| `15 \| 10` | `Rapid` | 15m + 10s/move increment |
| `No Clock` | `Untimed` | Casual / unclocked play |

---

## 8. Game Workspace (Left Rail, Player Bars, Board)

Files: `src/App.tsx`, `src/components/PlayerBar.tsx`, `src/components/ChessBoard.tsx`, `src/components/EvalBar.tsx`

### Navigation Rail (Desktop & Mobile)
| Item | Desktop Label | Mobile Label | Purpose |
|---|---|---|---|
| AI Mode | `Bots & AI` | `Bots` | Starts or configures Stockfish bot game |
| Coach Mode | `Play Coach` | `Coach` | Opens Play with Coach setup |
| Friend Mode | `Friends` | `Friends` | Opens online Friend Lobby |
| Analysis Mode | `Analysis` | `Analysis` | Opens free analysis board |
| Local Mode | `Pass & Play` | `Local` | Starts 2-player local board |
| Custom Button | `Custom` | *(Icon)* | Opens Custom Challenge modal |
| Utilities | `Flip` · Mute/Unmute · Board Theme · `Light`/`Dark` · `Sign In` / `Sign Out` · `Dashboard` | *(Compact icons)* | Workspace controls |

### Board Themes (`BOARD_THEMES`)
| ID | Display Name | Purpose |
|---|---|---|
| `obsidian` | `Obsidian & Ivory` | Default dark-brown & warm ivory board |
| `ember` | `Ember & Charcoal` | High-contrast orange-brown & cream board |
| `slate` | `Carbon Slate` | Cool gray & silver board |

### Player Bar & Board Labels
| Element | Current Copy | Purpose |
|---|---|---|
| Turn Status | `Thinking` / `To move` | Indicates active clock/engine turn |
| Untimed Tag | `White` / `Black` | Side indicator when `No Clock` or `Analysis` |
| Opponent Names | `Coach {tier.name}` · `Waiting for White` · `Waiting for Black` · `Player 1 (White)` · `Player 2 (Black)` | Dynamic player/opponent labels |
| Promotion Modal | `Choose promotion piece` · `Cancel` | Shown when pawn reaches 8th rank |
| Eval Bar `aria-label` | `Engine evaluation {display}` | Screen-reader score announcement |

---

## 9. Right Sidebar Panel & Live Coach Controls

File: `src/components/SidebarPanel.tsx`

### Mode Headers
| Mode | Copy | Purpose |
|---|---|---|
| Bots & AI | `Bot Opponent` · `{rating} Elo` · `Custom` (`Skill {n}/20`) · `Play White` / `Play Black` | Selects opponent, color, and clock |
| Play Coach | `Coach · {tier.name}` · `{rating} Elo` · `Coach is evaluating your move...` | Live tier switcher & move evaluation status |
| Play Coach Prompt | `{guidanceNote} Play a move to receive instant move symbols and feedback.` | Initial hint before first move |
| Play Coach Actions | `Coach Hint` · `Take Back` | Draws best-move arrow or rewinds to human's previous turn |
| Friend Match | `Friend Match Code` · `Copy Invite` / `Copied Link` · `Waiting for your friend to join with code {code}.` | Room sharing & join status |
| Friend Draw Offer | `Opponent offered a draw` · `Accept` · `Decline` | Interactive draw offer banner |
| Friend No Room | `Create or join an invite room to play friends in real time.` · `Open Lobby` | Fallback CTA if no room active |
| Pass & Play | `Pass & Play` · `Offline 2-player board` | Local header + clock dropdown |
| Analysis Board | `Analysis Board` · `Free move exploration & Stockfish` · `Load FEN/PGN` · placeholder `Paste FEN or PGN moves...` · `Cancel` · `Load Position` | Position/PGN importer |

### Stockfish Engine Panel
| Element | Current Copy | Purpose |
|---|---|---|
| Title | `Stockfish Engine` · `d{depth}` · `calculating` | Engine header & search depth |
| Controls | `Arrow On` / `Arrow Off` · `Analyze` / `On` | Toggles hint arrow & live evaluation |
| Loading Line | `Evaluating position...` | Shown before first line arrives |
| Friend Fair-Play Notice | `Engine disabled during live friend game` · `Fair Play` | Prevents cheating during active friend games |

### Move History & Preview Navigation (Undo/Redo View)
| Element | Current Copy | Purpose |
|---|---|---|
| Empty Move List | `Make a move to begin notation` | Shown before move 1 |
| Live Preview Banner | `Viewing move {viewPly}/{moves.length} (game unchanged)` · `Back to Live` | Alerts player they are inspecting an older ply without altering the live game |
| Stepper Tooltips | `Start position` · `Previous move (ArrowLeft)` · `Next move (ArrowRight)` · `Jump to latest move` | Non-destructive history navigation |
| Copy Buttons | `PGN` / `FEN` (after copy: `Copied`) | Copies game notation or position |

### Bottom Match Action Bar
| Button | Current Copy | Purpose |
|---|---|---|
| Friend Active | `Offer Draw` / `Draw Offered` · `Resign` | In-game friend actions |
| Active Non-Friend | `New Game` · `Resign` | Reset or resign |
| Completed Game | `New Game` · `Full Analysis` | Starts fresh game or opens Analysis Board |
| Analysis Mode | `New Game` · `Play a Friend` | Resets board or opens friend lobby |

---

## 10. Move Classifications, Coach Feedback & Post-Game Review

Files: `src/chess/review.ts`, `src/components/GameReviewPanel.tsx`, `src/components/GameOverModal.tsx`

### Chess.com-Style Move Symbols (`CLASSIFICATION_META`)
| Classification | Symbol | Label | Coach Note Template (`generateCoachFeedback`) |
|---|---|---|---|
| `brilliant` | `!!` | `Brilliant` | `{san} is Brilliant! A sharp, high-impact sacrifice that powers your initiative.` |
| `great` | `!` | `Great` | `{san} is a Great move! You found a crucial turning point in the position.` |
| `best` | `★` | `Best` | `{san} is the Best engine move—keeping maximum control.` |
| `excellent` | `✓` | `Excellent` | `{san} is Excellent—nearly identical to Stockfish's top choice.` |
| `good` | `•` | `Good` | `{san} is a solid Good move that maintains your edge.` / `{san} is a steady Good move keeping the position playable. Best was {bestSan}.` |
| `inaccuracy` | `?!` | `Inaccuracy` | `{san} is an Inaccuracy—lets a bit of tension slip. Best was {bestSan}.` |
| `mistake` | `?` | `Mistake` | `{san} is a Mistake—gives up key ground or misses a cleaner continuation. Best was {bestSan}.` |
| `blunder` | `??` | `Blunder` | `{san} is a Blunder—drops major material or opens a decisive tactic. Best was {bestSan}.` |

### Game Review Panel (`GameReviewPanel.tsx`)
| Element | Current Copy | Purpose |
|---|---|---|
| Header | `Game Review` + progress `{done}/{total}` | Section title & progress counter |
| Action Button | `Run Game Review` / `Re-analyze` | Triggers full-game Stockfish pass |
| Accuracy Cards | `White Accuracy` (`%`) · `Black Accuracy` (`%`) | Overall move precision scores |
| Eval Chart `aria-label` | `Evaluation advantage chart` | Advantage sparkline over plies |
| Move Card Header | `{san} is {label}` · `Best: {bestSan}` | Selected move verdict & best-move button |
| Key Moment Jump | `Next key moment →` | Steps directly to next mistake/blunder/inaccuracy |

### Game Over Modal (`GameOverModal.tsx`)
| Element | Current Copy | Purpose |
|---|---|---|
| Result Headline | `Game Drawn` / `{whiteName} Wins` / `{blackName} Wins` | Outcome banner |
| Default Reason Fallback | `Match completed` | Shown if no specific termination reason |
| Termination Reasons (`engine.ts` / `App.tsx`) | `checkmate` · `stalemate` · `threefold repetition` · `insufficient material` · `50-move rule` · `time expired` · `resignation` · `mutual agreement` | Match end subtitle |
| Summary Stats | `Total Moves` · `Mode` (`Play Coach` / `Stockfish AI` / `Friend Match` / `Pass & Play`) · `White Accuracy` · `Black Accuracy` | Match metrics |
| Primary CTA | `Analyzing Moves...` / `Open Game Review` / `Review Game with Stockfish` | Opens or runs Game Review |
| Secondary CTAs | `Play Again` · `Analysis Board` | Rematch or free analysis |

---

## 11. Setup & Lobby Modals

### Coach Setup Modal (`src/components/CoachSetupModal.tsx`)
| Element | Current Copy | Purpose |
|---|---|---|
| Modal Title | `Play with Coach` | Modal heading |
| Modal Subtitle | `Live move feedback, hints, takebacks, and classification badges` | Explains Coach features |
| Step Labels | `Choose Your Level` · `Play As` (`White` / `Random` / `Black`) · `Time Control` | Configuration steps |
| Footer Buttons | `Cancel` · `Start Coach Session` | Dismisses or begins session |

### Custom Challenge Modal (`src/components/CustomChallengeModal.tsx`)
| Element | Current Copy | Purpose |
|---|---|---|
| Modal Title | `Custom Challenge` | Modal heading |
| Opponent Tabs | `Play a Bot` · `Invite a Friend` | Switches between AI and friend room creation |
| Bot Controls | `Choose Bot Opponent` · `Custom Slider` · `Skill` (`{n}/20`) · `Depth` (`d{n}`) | Bot selection |
| Match Settings | `Play As` (`White` / `Random` / `Black`) · `Time Control` | Side & clock options |
| Custom Position Field | `Custom Starting FEN (optional)` · placeholder `Leave blank for standard opening` | Optional custom board setup |
| Validation Error | `Invalid custom FEN string. Clear it or paste a valid FEN.` | Shown on malformed FEN |
| Footer Buttons | `Cancel` · `Create Invite Room` / `Creating Room...` / `Start Custom Match` | Submits custom challenge |

### Friend Lobby Modal (`src/components/FriendLobbyModal.tsx`)
| Element | Current Copy | Purpose |
|---|---|---|
| Modal Title | `Play With Friends` | Modal heading |
| Signed-Out Gate Heading | `Sign in to create or join online friend rooms` | Explains login requirement |
| Signed-Out Gate Body | `Google sign-in links your player rating, live Firebase match rooms, and saved game archive across devices.` | Explains cloud sync |
| Sign-In CTA | `Continue with Google` (busy: `Signing in...`) | Google OAuth button |
| Guest Fallback Prompt | `Friends not available right now? Jump straight into a game without signing in:` · `Play Stockfish AI` · `Pass & Play Locally` | Offline alternatives |
| Modal Tabs | `New / Join` · `Rooms ({count})` · `Archive` | Switches between room creation, active rooms, and history |
| Create Room Section | `Create Invite Room` · `Create Friend Room` (busy: `Creating room...`) · `Share this code with your friend` · `Copy Link` / `Copied URL` · `Enter Match Board` | Room creation & sharing |
| Join Room Section | `Join with Invite Code` · placeholder `PAWN-7K2M` · `Join Room` | Joins friend room by code |
| Join Errors | `Enter a valid invite code like PAWN-7K2M.` · `Could not join room.` | Code validation errors |
| Empty States | `No active or recent friend rooms yet.` · `Completed games you play while signed in appear here.` | Empty list messages |
| Fallback Opponent Label | `Waiting for friend` | Shown before second player joins |

---

## 12. Engine & Utility Error Messages

File: `src/chess/engine.ts`

| Condition | Current Copy | File |
|---|---|---|
| Empty FEN/PGN input | `Enter a FEN or PGN string.` | `src/chess/engine.ts` |
| Invalid FEN/PGN input | `Invalid FEN or PGN notation.` | `src/chess/engine.ts` |
| Empty/blank username | `Player` | `src/chess/engine.ts` |
