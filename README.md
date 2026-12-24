# ShiftCN

ShiftCN is a collection of polished, accessible components for modern React
interfaces. Components are distributed through a shadcn-compatible registry,
so you can copy them into your application and customize them freely.

## Features

- Accessible React components built with Tailwind CSS
- shadcn-compatible registry distribution
- Documentation powered by Fumadocs
- TypeScript and Next.js
- Motion, audio, and haptic feedback utilities
- Agent discovery and API catalog endpoints

## Quick Start

```bash
pnpm install
pnpm dev
```

Build the registry and application:

```bash
pnpm build
```

## Installing Components

```bash
npx shadcn@latest add https://shiftcn.example.com/r/social-links.json
```

Browse the component documentation for usage examples and API details.

## Project Structure

```text
├── registry/            # Source component implementations
├── registry.json        # Component registry manifest
├── content/docs/        # Documentation (MDX)
├── app/                 # Next.js application routes
└── public/r/            # Generated registry files
```

## Scripts

- `pnpm dev` - Start the development server
- `pnpm build` - Build the registry and application
- `pnpm registry:build` - Rebuild generated registry files
- `pnpm typecheck` - Run the TypeScript compiler
- `pnpm check` - Run lint and formatting checks

## License

[MIT](./LICENSE)
