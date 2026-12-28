import { defineConfig, devices } from '@playwright/test';
import * as fs from 'fs';
import { env, envName, readOnly, roles, sessionFile } from './qa/settings';

const roleTag = (name: string) => `@role:${name}(?![\\w-])`;
// Every tag must be present. Kept per project, because a project's grep replaces a top-level one.
const allTags = (...tags: string[]) => new RegExp('^' + tags.map((t) => `(?=[\\s\\S]*${t})`).join(''));
const readOnlyTag = readOnly ? ['@read-only(?![\\w-])'] : [];

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  retries: 0,                       // flakiness is recorded, not hidden
  metadata: { qa_env: envName },    // read by scripts/qa-results.mjs
  // Do not pass --reporter on the command line: it replaces these and last-run.json is not written.
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'results/last-run.json' }]],
  use: {
    baseURL: env.url,
    screenshot: 'on',
    trace: 'retain-on-failure',     // traces hold the login session: never attach or share them
    video: 'retain-on-failure',
    serviceWorkers: readOnly ? 'block' : 'allow', // a service worker could bypass the read-only guard
  },
  // Each role signs in once (setup-<role>). Tests tagged @role:<name> run as that role; all others run as the first role.
  projects: roles.flatMap((role, i) => [
    {
      name: `setup-${role.name}`,
      testMatch: /auth\.setup\.ts/,
      metadata: { role: role.name },
      // reuse the saved session if it exists; otherwise the QA owner signs in (run with --headed)
      use: fs.existsSync(sessionFile(role.name)) ? { storageState: sessionFile(role.name) } : {},
    },
    {
      name: role.name,
      testIgnore: /auth\.setup\.ts/,
      dependencies: [`setup-${role.name}`],
      use: { ...devices['Desktop Chrome'], storageState: sessionFile(role.name) },
      grep: allTags(...readOnlyTag, ...(i === 0 ? [] : [roleTag(role.name)])),
      grepInvert: i === 0 ? roles.slice(1).map((r) => new RegExp(roleTag(r.name))) : [],
    },
  ]),
});
