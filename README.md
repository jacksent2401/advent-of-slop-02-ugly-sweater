# Ugly sweater

Day 2 of [Advent of AI Slop](https://advent-of-slop.quesma.com): a generator for procedurally rendered ugly Christmas sweaters.

- Every sweater is a fresh random seed — base hue, motifs, pilling, distortion.
- **Ugliness level 1–5**: more motifs, more sparkle, more hue clash.
- An **ugliness meter** scores the result from 0 to 100, with a verdict ranging from *Tasteful* to *A crime against Christmas*.
- **Download** the sweater as a PNG.

Pure canvas 2D, no libraries, no external assets — every motif (reindeer, snowflake, tree, snowman, candy cane, bell, Santa, text) is drawn with paths.

## Sources

None. Everything is drawn procedurally in the browser.

## How it was made

Built with Qwen 3.8 27B (smtek/Qwen3.8-27B:Q3_K_M) driving a coding agent (pi), on a Vite + TypeScript + pnpm starter.
No external assets: the whole sweater is generated and drawn at runtime.
