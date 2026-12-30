import { readFileSync } from 'node:fs';
import { cruise, type ICruiseResult } from 'dependency-cruiser';
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config';
import { expect, it } from 'vitest';

it('modules use only each other’s public parts', async () => {
  const rules = JSON.parse(readFileSync('.dependency-cruiser.json', 'utf8'));
  const { output } = await cruise(
    ['src'],
    {
      ruleSet: { forbidden: rules.forbidden },
      validate: true,
      doNotFollow: rules.options.doNotFollow,
    },
    undefined,
    { tsConfig: extractTSConfig('tsconfig.json') },
  );
  const { summary } = output as ICruiseResult;
  expect(summary.totalCruised).toBeGreaterThan(10);
  expect(summary.violations.map((v) => `${v.rule.name}: ${v.from} -> ${v.to}`)).toEqual([]);
});
