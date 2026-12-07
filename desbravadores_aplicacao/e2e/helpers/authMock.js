// helpers/authMock.js
// Utilities to mock /usuarios/login responses
async function mockLogin(page, opts = {}) {
  // opts: { status, body, delay }
  const status = opts.status || 200;
  const body = opts.body || { tipoConta: 'conselheiro' };
  const delay = opts.delay || 0;
  let calls = 0;
  await page.route('**/usuarios/login', async (route) => {
    calls += 1;
    if (delay > 0) await new Promise((r) => setTimeout(r, delay));
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
  return {
    getCalls: () => calls,
  };
}

module.exports = { mockLogin };
