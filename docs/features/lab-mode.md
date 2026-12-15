# Lab mode

An optional WebGPU layer the reader turns on with a switch. Off by default. The plain site is the product; Lab mode adds to a page and never replaces anything on it.

## Rules

1. **Off costs nothing.** With the switch off, no Lab code is downloaded: the piece is a separate chunk imported only when the switch is on and `navigator.gpu` exists. Check with the network panel: `timeline-field` must not be requested.
2. **The page underneath is unchanged.** A piece draws on a canvas that takes no pointer events and is hidden from assistive technology. Links, text and layout stay as they are, so the page works the same with Lab mode on, off, unsupported, or after the GPU device is lost.
3. **A piece has to show something.** It draws from the page's own data and adds a reading the static page does not have. Decoration that could sit on any site does not qualify.
4. **Motion is the reader's choice twice over.** The switch is the first choice. Under `prefers-reduced-motion: reduce` a piece renders one still frame and does not animate.
5. **It runs only when seen.** A piece pauses when it is off screen or the tab is hidden.
6. **Article text stays still.** No piece runs behind or beside running text.

## The switch

[`LabSwitch.astro`](../../src/components/lab/LabSwitch.astro): a checkbox with `role="switch"`, in the footer of every page and in the legend of the series timeline. The choice is stored in `localStorage` (`hunbot.lab`). Without JavaScript the switch is not shown. Without WebGPU it is shown disabled with the reason.

## Piece 1: the timeline as a density field

[`src/lab/timeline-field.js`](../../src/lab/timeline-field.js), mounted on the series timeline (home page and Explore).

The static timeline shows when each post was written. The piece adds how much was written and in what bursts: for each row, a kernel density estimate of its posts over time, weighted by reading minutes (between 1 and 3), drawn as a hairline ridge above the row and filled with grains that drift along it. A grain moves slowly where the row is dense and quickly where nothing was written, so the number of grains at a point is the density. The pointer parts the grains and they settle back.

- One compute shader moves the grains (about 2.6 per CSS pixel of track, at most 36,000); one pass draws them and the ridges. Colours are the page's ink, read from `--ink`, so both themes work.
- Row positions are read from the rendered HTML, so the piece follows the timeline's layout at every width.
- Density is scaled against the densest point of any row and shown as its square root, so a row with one post stays visible. The ridge is an overview, not a measurement: the legend says what it encodes.

## Why not Rust and WebAssembly, yet

WebGPU does the heavy work in WGSL on the GPU, and the JavaScript around it only fills buffers. Rust compiled to WebAssembly would speed up CPU-side work, and this piece has almost none.

It also has a cost here. The site's Content-Security-Policy has no `'wasm-unsafe-eval'` in `script-src`, and browsers refuse to compile WebAssembly without it. Adding it weakens the policy, which needs explicit approval (`AGENTS.md` §6), and the build would gain a Rust toolchain or a committed binary.

Use it when a piece is CPU-bound: a signal-processing figure that runs an FFT on audio, a layout over thousands of nodes, a parser. Decide then, with the piece in hand.

## Browser support

WebGPU is in Chrome and Edge 113+, Safari 26, and Firefox 141+ on Windows (145+ on Apple-silicon macOS); Firefox on Linux and Android was still in progress as of the [web.dev note of November 2025](https://web.dev/blog/webgpu-supported-major-browsers). Elsewhere the switch is disabled and the site is unchanged.

## Next pieces

Candidates, in the order they seem worth building:

1. **Figures inside posts** for topics where moving a parameter teaches something: a signal and its spectrum, a convolution, an attention pattern. An MDX component with a static image as its fallback, live only in Lab mode.
2. **The relationship map on Explore**, once enough posts declare `informedBy` for a force layout to have something to show.

## Verification

- Switch off: no `timeline-field` request; canvas hidden.
- Switch on: canvas visible, no console error, no horizontal overflow, at 390px and 1440px, light and dark.
- `prefers-reduced-motion: reduce`: one frame, no animation loop.
