function enableGraphDragging(viewport: HTMLElement) {
 let dragging = false;
 let moved = false;

 const updateCursor = () => {
  viewport.toggleAttribute('data-grabbable', viewport.scrollWidth > viewport.clientWidth);
 };
 updateCursor();
 new ResizeObserver(updateCursor).observe(viewport);

 viewport.addEventListener('pointerdown', event => {
  if (!event.isPrimary || dragging) return;
  moved = false;
  if (event.pointerType !== 'mouse' || event.button !== 0 || !viewport.hasAttribute('data-grabbable')) return;

  const { pointerId, clientX: startX } = event;
  const startScroll = viewport.scrollLeft;
  const target = event.target instanceof Element ? event.target.closest('[data-reading-index]') : null;
  (target ?? viewport).setPointerCapture(pointerId);
  dragging = true;
  viewport.toggleAttribute('data-grabbed', true);

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const endDrag = (event?: PointerEvent) => {
   if (event && event.pointerId !== pointerId) return;
   dragging = false;
   viewport.removeAttribute('data-grabbed');
   listeners.abort();
  };
  window.addEventListener('pointermove', event => {
   if (event.pointerId !== pointerId) return;
   if ((event.buttons & 1) === 0) {
    endDrag(event);
    return;
   }
   const distance = event.clientX - startX;
   if (!moved && Math.abs(distance) < 4) return;
   moved = true;
   viewport.scrollLeft = startScroll - distance;
  }, options);
  window.addEventListener('pointerup', endDrag, options);
  window.addEventListener('pointercancel', endDrag, options);
  window.addEventListener('blur', () => endDrag(), options);
 });

 viewport.addEventListener('click', event => {
  if (!moved || event.detail === 0) return;
  event.preventDefault();
  event.stopPropagation();
 }, { capture: true });
}

/** Select an existing card; never overlay or replace authored text with HTML. */
export function initializeReadingGraphs() {
 for (const graph of document.querySelectorAll<HTMLElement>('[data-reading-graph]')) {
  if (graph.dataset.ready) continue;
  const nodes = [...graph.querySelectorAll<HTMLButtonElement>('[data-reading-index]')];
  const panels = [...graph.querySelectorAll<HTMLElement>('[data-reading-panel]')];
  if (!nodes.length || nodes.length !== panels.length) continue;
  const viewport = graph.querySelector<HTMLElement>('[data-reading-viewport]');
  const reveal = (node: HTMLButtonElement) => {
   if (viewport) viewport.scrollLeft = node.offsetLeft - viewport.clientWidth / 2;
  };
  const select = (index: number) => {
   nodes.forEach((node,i) => node.setAttribute('aria-pressed', String(i === index)));
   panels.forEach((panel,i) => {
    panel.hidden = i !== index;
    panel.classList.toggle('is-active',i === index);
   });
  };
  nodes.forEach((node,index) => {
   node.addEventListener('pointerenter', event => {
    if (!viewport || (event.pointerType === 'mouse' && !viewport.hasAttribute('data-grabbed'))) select(index);
   });
   node.addEventListener('focus',() => {
    if (viewport?.hasAttribute('data-grabbed')) return;
    select(index);
    if (viewport && (node.offsetLeft - 22 < viewport.scrollLeft || node.offsetLeft + 22 > viewport.scrollLeft + viewport.clientWidth)) reveal(node);
   });
   node.addEventListener('click',() => select(index));
   node.addEventListener('keydown',event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = index + (event.key === 'ArrowRight' ? 1 : -1);
    const target = viewport ? nodes[next] : nodes[(next + nodes.length) % nodes.length];
    target?.focus({ preventScroll: !!viewport });
   });
  });
  const initial = Number(graph.dataset.readingInitial) || 0;
  select(initial);
  graph.querySelector<HTMLElement>('[data-reading-controls]')?.removeAttribute('hidden');
  if (viewport) {
   reveal(nodes[initial]);
   enableGraphDragging(viewport);
  }
  graph.dataset.ready = 'true';
 }
}
