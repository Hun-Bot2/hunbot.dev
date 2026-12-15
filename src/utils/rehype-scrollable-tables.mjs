import { visit, SKIP } from 'unist-util-visit';

// A table wider than its column must scroll inside its own box, never the page
// (WCAG 1.4.10 allows two-dimensional scrolling for data tables only). A <table>
// cannot scroll itself without losing its table layout, so each one gets a
// wrapper. The wrapper is focusable, so a keyboard can scroll it too.
export default function rehypeScrollableTables() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'table' || !parent || typeof index !== 'number') return;
      const classNames = parent.type === 'element' ? parent.properties?.className : undefined;
      if (Array.isArray(classNames) && classNames.includes('table-scroll')) return;

      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'], tabIndex: 0, role: 'group' },
        children: [node],
      };
      return SKIP;
    });
  };
}
