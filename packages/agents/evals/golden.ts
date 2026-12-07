import type { ChangedFile } from '../src/types';
import type { ExpectedFinding } from './metrics';

export interface GoldenCase {
  name: string;
  files: ChangedFile[];
  expected: ExpectedFinding[];
}

export const goldenDataset: GoldenCase[] = [
  {
    name: 'sql-injection',
    files: [
      {
        path: 'src/users.ts',
        status: 'modified',
        additions: 1,
        patch: '@@ -1,1 +1,2 @@\n const db = getDb();\n+db.query("SELECT * FROM users WHERE id=" + req.params.id);',
      },
    ],
    expected: [{ file: 'src/users.ts', line: 2, severity: 'blocker' }],
  },
  {
    name: 'n-plus-one',
    files: [
      {
        path: 'src/orders.ts',
        status: 'modified',
        additions: 3,
        patch: '@@ -1,1 +1,4 @@\n async function load(ids: string[]) {\n+  for (const id of ids) {\n+    await prisma.order.findUnique({ where: { id } });\n+  }',
      },
    ],
    expected: [{ file: 'src/orders.ts', line: 3, severity: 'major' }],
  },
  {
    name: 'clean-pr',
    files: [
      {
        path: 'src/math.ts',
        status: 'modified',
        additions: 1,
        patch: '@@ -1,1 +1,2 @@\n export const add = (a: number, b: number) => a + b;\n+export const sub = (a: number, b: number) => a - b;',
      },
    ],
    expected: [],
  },
];
