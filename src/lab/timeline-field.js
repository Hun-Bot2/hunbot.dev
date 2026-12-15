// Lab mode, piece 1: the series timeline as a density field (WebGPU).
//
// The static timeline shows *when* each post was written. This adds *how much,
// and in what bursts*: for every row a kernel density estimate of its posts over
// time (weighted by reading minutes) is drawn as a ridge above the row's line,
// and filled with grains that drift along it. A grain moves slowly where the
// row is dense and quickly where nothing was written, so the grain count at any
// point is itself the density (a moving stipple plot).
//
// Imported as its own chunk only when the reader turns Lab mode on and the
// browser has WebGPU (src/components/lab/LabSwitch.astro). The HTML timeline underneath is
// untouched: its dots stay links, and it is what everyone else sees.
// No dependency, no WASM: the simulation is one compute shader.
// docs/features/lab-mode.md

const SAMPLES = 256;
const GRAINS_PER_ROW = 2800;
const MAX_GRAINS = 36000;
const BANDWIDTH = 0.016; // of the whole time axis
const FLOOR = 0.05; // a thin stream still crosses the months with no posts

const SHARED = /* wgsl */ `
struct Params {
	res: vec2f,
	pointer: vec2f,
	time: f32,
	dt: f32,
	dpr: f32,
	rows: f32,
	ink: vec4f,
};
struct Row { x0: f32, x1: f32, y: f32, amp: f32 };
struct Grain { u: f32, t: f32, seed: f32, row: f32, off: vec2f, pad: vec2f };

fn hash(x: f32) -> f32 {
	return fract(sin(x * 127.1 + 311.7) * 43758.5453);
}

fn dens(row: u32, u: f32) -> f32 {
	let f = clamp(u, 0.0, 1.0) * ${SAMPLES - 1}.0;
	let i = u32(floor(f));
	let j = min(i + 1u, ${SAMPLES - 1}u);
	return mix(density[row * ${SAMPLES}u + i], density[row * ${SAMPLES}u + j], fract(f));
}

fn place(g: Grain) -> vec2f {
	let row = u32(g.row);
	let r = rowsBuf[row];
	let shimmer = 0.05 * sin(params.time * 1.3 + g.seed * 40.0);
	let x = mix(r.x0, r.x1, g.u);
	let y = r.y - clamp(g.t + shimmer, 0.0, 1.0) * dens(row, g.u) * r.amp;
	return vec2f(x, y) + g.off;
}
`;

const COMPUTE = /* wgsl */ `
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> rowsBuf: array<Row>;
@group(0) @binding(2) var<storage, read> density: array<f32>;
@group(0) @binding(3) var<storage, read_write> grains: array<Grain>;
${SHARED}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
	let i = id.x;
	if (i >= arrayLength(&grains)) { return; }
	var g = grains[i];
	let d = dens(u32(g.row), g.u);
	// Slow where the row is dense: the time a grain spends at a point, and so
	// the number of grains seen there, is proportional to (FLOOR + density).
	let speed = (0.010 + 0.016 * fract(g.seed * 7.31)) / (${FLOOR} + d);
	g.u += params.dt * speed;
	if (g.u > 1.0) {
		g.u -= 1.0;
		g.seed = fract(g.seed * 1.618 + 0.137);
		g.t = hash(g.seed);
	}
	// The pointer parts the grains; they settle back in about a second.
	g.off *= exp(-params.dt * 2.6);
	let v = place(g) - params.pointer;
	let dist = length(v);
	let reach = 40.0 * params.dpr;
	if (dist < reach && dist > 0.001) {
		g.off += (v / dist) * (1.0 - dist / reach) * 90.0 * params.dt * params.dpr;
	}
	grains[i] = g;
}
`;

const DRAW_GRAINS = /* wgsl */ `
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> rowsBuf: array<Row>;
@group(0) @binding(2) var<storage, read> density: array<f32>;
@group(0) @binding(3) var<storage, read> grains: array<Grain>;
${SHARED}
struct Out { @builtin(position) pos: vec4f, @location(0) alpha: f32 };

@vertex
fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> Out {
	var quad = array<vec2f, 6>(vec2f(-1, -1), vec2f(1, -1), vec2f(-1, 1), vec2f(-1, 1), vec2f(1, -1), vec2f(1, 1));
	let g = grains[ii];
	let size = params.dpr * (0.55 + 0.5 * fract(g.seed * 13.7));
	let c = place(g) + quad[vi] * size;
	var out: Out;
	out.pos = vec4f(c.x / params.res.x * 2.0 - 1.0, 1.0 - c.y / params.res.y * 2.0, 0.0, 1.0);
	out.alpha = 0.22 + 0.4 * fract(g.seed * 5.3);
	return out;
}

@fragment
fn fs(in: Out) -> @location(0) vec4f {
	let a = in.alpha * params.ink.a;
	return vec4f(params.ink.rgb * a, a);
}
`;

const DRAW_RIDGE = /* wgsl */ `
struct Params { res: vec2f, pointer: vec2f, time: f32, dt: f32, dpr: f32, rows: f32, ink: vec4f };
@group(0) @binding(0) var<uniform> params: Params;

@vertex
fn vs(@location(0) p: vec2f) -> @builtin(position) vec4f {
	return vec4f(p.x / params.res.x * 2.0 - 1.0, 1.0 - p.y / params.res.y * 2.0, 0.0, 1.0);
}

@fragment
fn fs() -> @location(0) vec4f {
	let a = 0.55 * params.ink.a;
	return vec4f(params.ink.rgb * a, a);
}
`;

/** Kernel density of each row's posts over the axis, 0..1 against the densest point of any row. */
export function buildDensity(rows) {
	const out = new Float32Array(Math.max(1, rows.length) * SAMPLES);
	let peak = 0;
	rows.forEach((row, r) => {
		for (let i = 0; i < SAMPLES; i += 1) {
			const u = i / (SAMPLES - 1);
			let sum = 0;
			for (const dot of row.dots) {
				const z = (u - dot.x) / BANDWIDTH;
				if (z > -4 && z < 4) sum += dot.w * Math.exp(-0.5 * z * z);
			}
			out[r * SAMPLES + i] = sum;
			if (sum > peak) peak = sum;
		}
	});
	// Square root: a row with one post stays visible beside a row with nine.
	if (peak > 0) for (let i = 0; i < out.length; i += 1) out[i] = Math.sqrt(out[i] / peak);
	return out;
}

function seedGrains(rows, density) {
	// Grains per row follow the track's width, so a phone is stippled as lightly as a desktop.
	const width = rows.length > 0 ? rows[0].x1 - rows[0].x0 : 0;
	const perRow = Math.max(1, Math.min(GRAINS_PER_ROW, Math.round(width * 2.6), Math.floor(MAX_GRAINS / Math.max(1, rows.length))));
	const data = new Float32Array(rows.length * perRow * 8);
	rows.forEach((_, r) => {
		// Start in the distribution the motion settles into, so the first frame
		// (the only frame under reduced motion) already shows the density.
		const cdf = new Float32Array(SAMPLES);
		let total = 0;
		for (let i = 0; i < SAMPLES; i += 1) {
			total += FLOOR + density[r * SAMPLES + i];
			cdf[i] = total;
		}
		for (let k = 0; k < perRow; k += 1) {
			const target = Math.random() * total;
			let lo = 0;
			let hi = SAMPLES - 1;
			while (lo < hi) {
				const mid = (lo + hi) >> 1;
				if (cdf[mid] < target) lo = mid + 1;
				else hi = mid;
			}
			const at = (r * perRow + k) * 8;
			data[at] = Math.min(1, (lo + Math.random()) / SAMPLES);
			data[at + 1] = Math.random();
			data[at + 2] = Math.random();
			data[at + 3] = r;
		}
	});
	return data;
}

/**
 * @param {HTMLCanvasElement} canvas covers the timeline; CSS sizes it
 * @param {{ rows: Array<{x0:number,x1:number,y:number,amp:number,dots:Array<{x:number,w:number}>}>, ink: [number,number,number], still: boolean }} scene
 *        row geometry in CSS px relative to the canvas; dot x in 0..1 along the row
 */
export async function mountTimelineField(canvas, scene) {
	if (!navigator.gpu) throw new Error('webgpu-unavailable');
	const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
	if (!adapter) throw new Error('webgpu-no-adapter');
	const device = await adapter.requestDevice();
	const context = canvas.getContext('webgpu');
	const format = navigator.gpu.getPreferredCanvasFormat();
	context.configure({ device, format, alphaMode: 'premultiplied' });

	const blend = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };
	const computePipeline = device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code: COMPUTE }), entryPoint: 'main' } });
	const grainModule = device.createShaderModule({ code: DRAW_GRAINS });
	const grainPipeline = device.createRenderPipeline({
		layout: 'auto',
		vertex: { module: grainModule, entryPoint: 'vs' },
		fragment: { module: grainModule, entryPoint: 'fs', targets: [{ format, blend }] },
		primitive: { topology: 'triangle-list' },
	});
	const ridgeModule = device.createShaderModule({ code: DRAW_RIDGE });
	const ridgePipeline = device.createRenderPipeline({
		layout: 'auto',
		vertex: { module: ridgeModule, entryPoint: 'vs', buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }] },
		fragment: { module: ridgeModule, entryPoint: 'fs', targets: [{ format, blend }] },
		primitive: { topology: 'line-strip' },
	});

	const params = new Float32Array(12);
	const paramsBuffer = device.createBuffer({ size: params.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

	let state = scene;
	let dpr = 1;
	let grainCount = 0;
	let buffers = [];
	let computeGroup;
	let grainGroup;
	let ridgeBuffer;
	const ridgeGroup = device.createBindGroup({ layout: ridgePipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: paramsBuffer } }] });
	let pointer = [-1e5, -1e5];
	let alive = true;
	let running = false;
	let frame = 0;
	let last = 0;
	let clock = 0;

	const storage = (data, extra = 0) => {
		const buffer = device.createBuffer({ size: Math.max(16, data.byteLength), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | extra });
		device.queue.writeBuffer(buffer, 0, data);
		buffers.push(buffer);
		return buffer;
	};

	function build() {
		buffers.forEach((buffer) => buffer.destroy());
		buffers = [];
		const { rows } = state;
		dpr = Math.min(2, window.devicePixelRatio || 1);
		canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
		canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));

		const density = buildDensity(rows);
		const rowData = new Float32Array(Math.max(1, rows.length) * 4);
		rows.forEach((row, r) => rowData.set([row.x0 * dpr, row.x1 * dpr, row.y * dpr, row.amp * dpr], r * 4));
		const grains = seedGrains(rows, density);
		grainCount = grains.length / 8;

		const rowBuffer = storage(rowData);
		const densityBuffer = storage(density);
		const grainBuffer = storage(grains);
		const entries = [
			{ binding: 0, resource: { buffer: paramsBuffer } },
			{ binding: 1, resource: { buffer: rowBuffer } },
			{ binding: 2, resource: { buffer: densityBuffer } },
			{ binding: 3, resource: { buffer: grainBuffer } },
		];
		computeGroup = device.createBindGroup({ layout: computePipeline.getBindGroupLayout(0), entries });
		grainGroup = device.createBindGroup({ layout: grainPipeline.getBindGroupLayout(0), entries });

		// The ridge itself, one hairline per row.
		const ridge = new Float32Array(Math.max(1, rows.length) * SAMPLES * 2);
		rows.forEach((row, r) => {
			for (let i = 0; i < SAMPLES; i += 1) {
				const u = i / (SAMPLES - 1);
				const at = (r * SAMPLES + i) * 2;
				ridge[at] = (row.x0 + (row.x1 - row.x0) * u) * dpr;
				ridge[at + 1] = (row.y - density[r * SAMPLES + i] * row.amp) * dpr;
			}
		});
		ridgeBuffer = device.createBuffer({ size: ridge.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
		device.queue.writeBuffer(ridgeBuffer, 0, ridge);
		buffers.push(ridgeBuffer);
	}

	function draw(dt) {
		if (!alive || grainCount === 0) return;
		clock += dt;
		params.set([canvas.width, canvas.height, pointer[0] * dpr, pointer[1] * dpr, clock, dt, dpr, state.rows.length, ...state.ink, 1]);
		device.queue.writeBuffer(paramsBuffer, 0, params);
		const encoder = device.createCommandEncoder();
		if (dt > 0) {
			const pass = encoder.beginComputePass();
			pass.setPipeline(computePipeline);
			pass.setBindGroup(0, computeGroup);
			pass.dispatchWorkgroups(Math.ceil(grainCount / 64));
			pass.end();
		}
		const pass = encoder.beginRenderPass({
			colorAttachments: [{ view: context.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }],
		});
		pass.setPipeline(grainPipeline);
		pass.setBindGroup(0, grainGroup);
		pass.draw(6, grainCount);
		pass.setPipeline(ridgePipeline);
		pass.setBindGroup(0, ridgeGroup);
		pass.setVertexBuffer(0, ridgeBuffer);
		for (let r = 0; r < state.rows.length; r += 1) pass.draw(SAMPLES, 1, r * SAMPLES);
		pass.end();
		device.queue.submit([encoder.finish()]);
	}

	function tick(now) {
		if (!running) return;
		const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
		last = now;
		draw(dt);
		frame = requestAnimationFrame(tick);
	}

	const api = {
		/** New geometry (resize), colour (theme) or motion preference. */
		update(next) {
			if (!alive) return;
			state = { ...state, ...next };
			if (next.rows) build();
			if (state.still || !running) draw(0);
		},
		pointer(x, y) {
			pointer = [x, y];
		},
		/** Runs only while the timeline is on screen and the tab is visible. */
		play(on) {
			if (!alive) return;
			const next = on && !state.still;
			if (next === running) return;
			running = next;
			cancelAnimationFrame(frame);
			last = 0;
			if (running) frame = requestAnimationFrame(tick);
		},
		destroy() {
			alive = false;
			running = false;
			cancelAnimationFrame(frame);
			buffers.forEach((buffer) => buffer.destroy());
			paramsBuffer.destroy();
			context.unconfigure();
			device.destroy();
		},
		lost: device.lost,
	};

	build();
	draw(0);
	return api;
}
