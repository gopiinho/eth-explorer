# Ethereum Town

A browser-based 2D pixel-art life simulation game set in a small sunny town, built around the Ethereum ecosystem. The player enters a cozy, explorable present-day town, connects their Ethereum wallet, and interacts with buildings, characters, and locations that represent real Web3 protocols and concepts. The goal: make blockchain interactions feel like natural activities inside a game world, not a DeFi dashboard.

## Project Overview

The player walks into a small, polished town full of trees, parks, and modern tiling under clear daylight. Different buildings represent real protocols:

- **Aave Bank** — lending/supply/withdraw positions
- **Uniswap Exchange** — token swaps
- **Marketplace / Shops** — NFTs and digital assets
- **Player Home** — identity and personal space

The player's connected wallet is their identity and the source of their on-chain assets. The project is a **high-quality portfolio project** demonstrating full-stack Web3 engineering combined with game development. It should feel like a real indie game first, with Web3 deeply integrated into the world.

## Core Technology Stack

- **Next.js** — application framework and landing page
- **React** — application/UI components
- **TypeScript** — primary programming language
- **Tailwind CSS** — web UI styling
- **Phaser** — 2D game engine and game world
- **wagmi** — wallet and React Web3 integration
- **viem** — Ethereum interactions
- **Solidity** — custom smart contracts where necessary

Keep the responsibilities of the web application, game engine, and Web3 layer clearly separated.

## Architecture (Three Layers)

### Web Application (Next.js/React)
Landing page, navigation, wallet connection, account information, game entry, Web3 transaction interfaces, transaction status, DeFi interfaces, settings, and other traditional application UI.

### Game (Phaser)
The game world: player movement, camera, maps, buildings, NPCs, characters, animations, collision, environmental effects, interactions with objects/NPCs, dialogue, game-world events.

### Web3 (wagmi + viem)
Wallet connection, reading balances, reading blockchain state, preparing transactions, sending transactions, monitoring transaction status, smart contract interaction, protocol integrations.

**Rule: Phaser must never directly manage wallets or perform low-level blockchain interaction.** All Web3 flows live in React/wagmi/viem; Phaser communicates interaction requests to React (via the EventBus bridge), React runs the Web3 flow, and the results propagate back to the game.

## Game ↔ Web3 Interaction

Blockchain actions are **meaningful events**, never routine game mechanics. Walking, running, scenery interaction, camera, animations, and NPC movement all stay off-chain. Blockchain is reserved for: swapping, lending, borrowing, staking, purchasing, minting, claiming, governance, ownership.

Example flow:
```
Player walks into Aave Bank
        ↓
Phaser detects interaction
        ↓
Aave interaction is opened
        ↓
React displays the Aave interface
        ↓
wagmi / viem handle blockchain interaction
        ↓
Transaction completes
        ↓
Application state updates
        ↓
Game world can react to the result
```

## User Experience & Product Philosophy

1. **Game First** — the world should be enjoyable to explore even without any blockchain interaction.
2. **Web3 Feels Natural** — blockchain actions are activities in the world: "walk into the bank → talk to the banker → choose → confirm" instead of "open DeFi dashboard → connect wallet → execute."
3. **Real Blockchain** — implemented Web3 functionality uses real Ethereum-compatible infrastructure, never simulated transactions.

Landing page should feel like an indie game's website — title, description, attractive artwork, `Play Now` CTA, concept explanation. Avoid crypto jargon, dashboards, gradients, and generic Web3 aesthetics. Entering the game: Play Now → connect wallet → verify network → enter game → Phaser loads the town.

## Visual Direction

Polished 2D pixel-art aesthetic inspired by classic farming and life-simulation games. Present-day small-town setting with nature woven into modern tiling: trees, parks, grass, and earthy facades. Daylight only — no night cycle and no weather yet. Prioritize: strong environmental design, interesting buildings, character animations, natural daylight lighting, consistent pixel-art style, good UI/UX, smooth movement, coherent color palette (greens, warm stone, sky blue, earthy facades), visual feedback for interactions. All game-specific artwork and assets are custom project assets.

## Initial Vertical Slice (First Milestone)

- **Website:** landing page, game introduction, Play Now button, wallet connection
- **Game:** one town, one playable character, movement, camera, collision, NPC interaction, basic dialogue, several buildings — Aave Bank, Uniswap Exchange, Player Home
- **Web3:** wallet connection, wallet/network info, ETH/token balances, at least one real Uniswap interaction, at least one real Aave interaction, transaction confirmation/status, blockchain state reflected in the app

Goal: a small, polished, end-to-end experience. Not quantity.

## Future Expansion (Design for, don't implement)

Player-owned houses, weather, inventory, shops, NPC relationships, quests, NFT items/furniture, player marketplace, ENS identity, on-chain achievements, reputation, staking, DAO governance, more protocols, L2 districts, multiplayer, town-wide events. Establish a strong foundation without prematurely implementing these.

## Current Project State

Menu + game split on one deployment. Existing files:

- `src/pages/index.tsx` — main menu page (menu screen, no Phaser)
- `src/pages/play.tsx` — game page (full-screen Phaser + HUD overlay)
- `src/components/MenuScreen.tsx` — warm daytime menu screen
- `src/components/GameHud.tsx` — in-game HUD (wallet chip, network, menu link)
- `src/PhaserGame.tsx` — React ↔ Phaser bridge component
- `src/game/main.ts` — Phaser game bootstrap
- `src/game/EventBus.ts` — React ↔ Phaser event bridge
- `src/game/scenes/Game.ts` — default scene (placeholder content)
- `src/pages/_app.tsx`, `_document.tsx`
- `src/styles/` — CSS (Tailwind v4)

Versions: Phaser 4.2.1, Next.js 16.3.0, TypeScript 7.

Not yet set up: wagmi, viem, wallet connection, game world/map, art assets.

## Commands

| Command | Description |
|---------|-------------|
| `bun install` | Install project dependencies |
| `bun run dev` | Launch dev web server (default port 8080) |
| `bun run build` | Production build into `dist` |
| `bun run dev-nolog` | Dev server without anonymous usage data |
| `bun run build-nolog` | Production build without anonymous usage data |
| `bun run lint` | Biome lint + format check (no edits) |
| `bun run lint:fix` | Biome check with safe fixes (format, organize imports) |
| `bun run format` | Biome format all files |

## Build Conventions

- TypeScript strict; keep types explicit
- Do not add code comments unless asked
- Follow existing file structure and conventions in the repo
- Before adding a library, verify it's already in `package.json`; install explicitly when needed
- Run `bun run lint` and `bunx tsc --noEmit` after finishing work
- No emojis in code or files unless requested
- Game layer (Phaser) never touches wallet/chain code; Web3 lives in React/wagmi/viem
- Keep web app, game engine, and Web3 layer responsibilities clearly separated

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify in `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
