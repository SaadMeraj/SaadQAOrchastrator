// Saves the QA owner's signed-in session. The QA owner signs in by hand (password, SSO or magic link);
// no credentials are stored in code or config.
import { test as setup, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { mcpSessionFile, readOnly, roles, sessionFile, signedInText } from '../qa/settings';

setup('authenticate', async ({ page, baseURL, headless }, testInfo) => {
  const project = testInfo.project.name;
  const role = project.replace(/^setup-/, '');
  const text = signedInText(role);
  // Headed: time to sign in by hand. Headless: only check that the saved session still works.
  const limit = headless ? 30_000 : 5 * 60_000;
  setup.setTimeout(limit + 30_000);
  await page.goto(baseURL!);

  await expect(
    page.getByText(text).first(),
    `Not signed in as "${role}". Run: npx playwright test --project=${project} --headed`,
  ).toBeVisible({ timeout: limit });

  const file = sessionFile(role);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.context().storageState({ path: file });
  if (role === roles[0].name && !readOnly) {
    fs.mkdirSync(path.dirname(mcpSessionFile), { recursive: true });
    fs.copyFileSync(file, mcpSessionFile);
  }
});
