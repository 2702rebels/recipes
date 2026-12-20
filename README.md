# 💎 Recipes for FRC 🤖

[Recipes for FRC](https://recipes.2702rebels.com/) is Team 2702's guide to programming and tuning a competition robot. The examples use our hardware and software. The interactive models run in your browser.

## Where to start

For the 2027 season, see [SystemCore in 2027](https://recipes.2702rebels.com/docs/practices/software#systemcore-in-2027). The Java examples follow the [WPILib 2027 beta](https://github.com/wpilibsuite/allwpilib/releases/tag/v2027.1-1.0-beta). Team 2702's earlier robots and tuning values are labeled by season.

- **New to the team?** Try the [training exercises](https://recipes.2702rebels.com/docs/training), then read our [software practices](https://recipes.2702rebels.com/docs/practices/software).
- **Building a robot?** Explore [mechanisms](https://recipes.2702rebels.com/docs/mechanisms), [homing](https://recipes.2702rebels.com/docs/homing), and [swerve drive](https://recipes.2702rebels.com/docs/swerve-drive).
- **Tuning on the robot?** Choose a [Phoenix 6 control mode](https://recipes.2702rebels.com/docs/guides/ctre) for a Kraken X60 or X44, print a [tuning procedure](https://recipes.2702rebels.com/docs/guides/ctre/procedures), or follow [Swerve Tuning](https://recipes.2702rebels.com/docs/guides/swerve).
- **Working with cameras?** Use [Vision](https://recipes.2702rebels.com/docs/vision) for AprilTags, [Object Detection](https://recipes.2702rebels.com/docs/object-detection) for game pieces, and [Localization](https://recipes.2702rebels.com/docs/localization) to combine vision and odometry.

## Working on the site

Use Node.js 24 or newer and the pnpm version in `package.json`.

The site is built with [Fumadocs](https://fumadocs.dev) on Next.js and deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

```bash
pnpm install
pnpm dev     # http://localhost:3000
```

Run both checks before submitting a change.

```bash
pnpm lint    # ESLint, route types, and TypeScript
pnpm build   # static export to out/
```

| Path                      | What it holds                                                              |
| ------------------------- | -------------------------------------------------------------------------- |
| `content/docs/`           | The pages, as MDX. Folders and `meta.json` drive the sidebar.              |
| `components/interactive/` | Interactive widgets used inside pages.                                     |
| `components/diagrams/`    | Static diagrams for the guides.                                            |
| `lib/`                    | Shared models and calculations, including Kraken constants in `motors.ts`. |
| `app/`                    | Next.js routes: landing page, docs layout, search index.                   |

See the [Contributing](https://recipes.2702rebels.com/docs/contributing) page for how to add pages, math, and components.
