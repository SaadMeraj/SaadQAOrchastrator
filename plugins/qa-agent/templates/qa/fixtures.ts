// Every spec imports { test, expect } from this file, not from @playwright/test.
// On a read-only environment it blocks requests that can change data, from the page and from the request API.
// Limits: it cannot see WebSocket messages, a GET that changes data, or contexts opened with browser.newContext().
import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { allowedWrites, envName, readOnly } from './settings';

const SAFE = ['GET', 'HEAD', 'OPTIONS'];
const allowed = (method: string, url: string) => SAFE.includes(method.toUpperCase()) || allowedWrites.some((r) => r.test(url));
const message = (method: string, url: string) =>
  `Blocked ${method} ${url}: "${envName}" is read-only. If this request only reads data, add its URL pattern to environments.${envName}.read_only_allow.`;

function guard(api: APIRequestContext) {
  for (const verb of ['post', 'put', 'patch', 'delete'] as const) {
    const original: any = api[verb].bind(api);
    (api as any)[verb] = async (url: string, options?: any) => {
      if (!allowed(verb, url)) throw new Error(message(verb.toUpperCase(), url));
      return original(url, options);
    };
  }
  const originalFetch: any = api.fetch.bind(api);
  (api as any).fetch = async (target: any, options?: any) => {
    const url = typeof target === 'string' ? target : target.url();
    const method = options?.method ?? (typeof target === 'string' ? 'GET' : target.method());
    if (!allowed(method, url)) throw new Error(message(method, url));
    return originalFetch(target, options);
  };
}

export const test = base.extend({
  context: async ({ context }, use) => {
    const blocked: string[] = [];
    if (readOnly) {
      guard(context.request);
      await context.route('**/*', (route) => {
        const r = route.request();
        if (allowed(r.method(), r.url())) return route.fallback();
        blocked.push(message(r.method(), r.url()));
        return route.abort('blockedbyclient');
      });
    }
    await use(context);
    // A test that tried to change data must not pass quietly.
    if (blocked.length) throw new Error([...new Set(blocked)].join('\n'));
  },
  request: async ({ request }, use) => {
    if (readOnly) guard(request);
    await use(request);
  },
});

export { expect };
