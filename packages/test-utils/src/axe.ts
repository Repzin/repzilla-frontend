import axe from 'axe-core';
import { expect } from 'vitest';

/** Runs axe on a container. Colour contrast is off: jsdom can't compute colours (checked in the browser). */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  );
  expect(summary).toEqual([]);
}
