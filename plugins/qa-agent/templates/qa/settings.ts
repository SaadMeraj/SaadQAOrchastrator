// Reads qa-project.yml once for the Playwright config, the login setup and the test fixtures.
// Stops with a clear message instead of guessing.
import * as fs from 'fs';
import * as yaml from 'yaml';

type Env = { url: string; read_only?: boolean; read_only_allow?: string[] };
type Role = { name: string; signed_in_text?: string };

const cfg: any = yaml.parse(fs.readFileSync('qa-project.yml', 'utf8'));
const isBlank = (v: unknown) => v === undefined || v === null || String(v).trim() === '' || /^<.*>$/.test(String(v).trim());

const envs: Record<string, Env> = cfg.environments ?? {};
// Default: the first environment that is not read-only.
const name = process.env.QA_ENV || Object.keys(envs).find((n) => envs[n].read_only === false);
if (!name) throw new Error('qa-project.yml has no environment with read_only: false. Set QA_ENV to choose one.');
if (!envs[name]) throw new Error(`Unknown environment "${name}". Listed in qa-project.yml: ${Object.keys(envs).join(', ')}`);

export const envName: string = name;
export const env: Env = envs[name];
if (isBlank(env.url) || /[<>]/.test(env.url)) throw new Error(`environments.${envName}.url is missing or still a placeholder in qa-project.yml`);

// Anything not marked read_only: false is treated as read-only.
export const readOnly: boolean = env.read_only !== false;
if (readOnly && process.env.QA_READ_ONLY_OK !== envName) {
  throw new Error(
    `"${envName}" is read-only. Nothing was run. After the QA owner approves a check there, set QA_READ_ONLY_OK=${envName}. ` +
      'Only tests tagged @read-only will run, and requests that change data are blocked.',
  );
}
export const allowedWrites: RegExp[] = (env.read_only_allow ?? []).map((p) => new RegExp(p));

export const roles: Role[] = (cfg.roles ?? []).length ? cfg.roles : [{ name: 'default' }];
for (const r of roles) {
  if (!/^[\w-]+$/.test(r.name)) throw new Error(`Role name "${r.name}" may only use letters, digits, - and _`);
}

// One saved session per environment and role, e.g. auth/qa-admin.json
const dir: string = cfg.login?.session_dir || 'auth';
export const sessionFile = (role: string) => `${dir}/${envName}-${role}.json`;
// Copy of the first role's session, used by the Playwright MCP browser. Never made from a read-only environment.
export const mcpSessionFile = 'auth/mcp.json';

export function signedInText(role: string): string {
  const text = roles.find((r) => r.name === role)?.signed_in_text ?? cfg.login?.signed_in_text;
  if (isBlank(text)) {
    throw new Error('login.signed_in_text is missing in qa-project.yml. Set it to text that shows only after sign-in, e.g. a menu name.');
  }
  return String(text);
}
