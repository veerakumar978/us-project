// Checks the running system from the browser's point of view:
// frontend server -> /api forwarding -> backend -> database.
const base = process.env.SMOKE_URL ?? 'http://127.0.0.1:5173';

const checks = {
  'frontend serves the application': async () => {
    const response = await fetch(base);
    return response.ok && (await response.text()).includes('id="root"');
  },
  'health passes through to the database': async () => {
    const response = await fetch(`${base}/api/v1/health`);
    const body = await response.json();
    return response.status === 200 && body.status === 'UP' && body.database === 'UP';
  },
  'responses carry a reference and security headers': async () => {
    const { headers } = await fetch(`${base}/api/v1/health`);
    return Boolean(headers.get('x-trace-id')) && headers.get('x-content-type-options') === 'nosniff';
  },
  'other addresses need sign-in': async () => {
    const response = await fetch(`${base}/api/v1/me`);
    return response.status === 401 && (await response.json()).code === 'NOT_SIGNED_IN';
  },
  'changes without an anti-forgery token are refused': async () => {
    const response = await fetch(`${base}/api/v1/me`, { method: 'POST' });
    return response.status === 401 || response.status === 403;
  },
};

let failed = 0;
for (const [name, check] of Object.entries(checks)) {
  let result;
  try {
    result = await check();
  } catch (error) {
    result = false;
    console.log(`     ${error.message}`);
  }
  if (!result) failed += 1;
  console.log(`${result ? 'pass' : 'FAIL'} ${name}`);
}
process.exit(failed ? 1 : 0);
