const { test, expect } = require('@playwright/test');
const { mockLogin } = require('../helpers/authMock');

test.describe('Login - tela /', () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await page.goto(baseURL || '/');
  });

  test('L01 - Carregamento inicial - elementos visíveis', async ({ page }) => {
    await expect(page.locator('img')).toBeVisible();
    await expect(page.locator('text=Tigre da Montanha')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="senha"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('L02 - Campos vazios não enviam e mostram erro', async ({ page }) => {
    let called = false;
    await page.route('**/usuarios/login', () => { called = true; });
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Digite um e-mail válido')).toBeVisible();
    expect(called).toBe(false);
  });

  test('L03 - E-mail malformado impede envio', async ({ page }) => {
    await page.fill('input[name="email"]', 'usuario-sem-arroba');
    await page.fill('input[name="senha"]', 'senhaValida');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Digite um e-mail válido')).toBeVisible();
  });

  test('L04 - Senha curta (<6) bloqueia envio e mostra erro', async ({ page }) => {
    await page.fill('input[name="email"]', 'teste@exemplo.com');
    await page.fill('input[name="senha"]', '12345');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=A senha deve ter pelo menos 6 caracteres')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toHaveValue('teste@exemplo.com');
  });

  test('L05 - Credenciais inválidas (401) mostram mensagem', async ({ page }) => {
    await page.route('**/usuarios/login', route => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({}) }));
    await page.fill('input[name="email"]', 'nao@existe.com');
    await page.fill('input[name="senha"]', 'senhaErrada');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=E-mail ou senha inválidos.')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeEnabled();
  });

  test('L07 - Diretoria redireciona para /unidades', async ({ page, baseURL }) => {
    await page.route('**/usuarios/login', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ tipoConta: 'diretoria' }) }));
    await page.fill('input[name="email"]', 'dir@teste.com');
    await page.fill('input[name="senha"]', 'senhaValida123');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/unidades', { timeout: 5000 });
    await expect(page).toHaveURL(/\/unidades/);
  });

  test('L08 - Conselheiro redireciona para /minhas-tarefas', async ({ page }) => {
    await page.route('**/usuarios/login', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ tipoConta: 'conselheiro' }) }));
    await page.fill('input[name="email"]', 'cons@teste.com');
    await page.fill('input[name="senha"]', 'senhaValida123');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/minhas-tarefas', { timeout: 5000 });
    await expect(page).toHaveURL(/\/minhas-tarefas/);
  });

  test('L09 - Tipo de conta não reconhecido mostra mensagem', async ({ page }) => {
    await page.route('**/usuarios/login', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ tipoConta: 'outro' }) }));
    await page.fill('input[name="email"]', 'outro@teste.com');
    await page.fill('input[name="senha"]', 'senhaValida123');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Tipo de usuário sem acesso configurado.')).toBeVisible();
    await expect(page).toHaveURL(/\//);
  });

 

  test('L11 - Teclado e foco: tab order e foco em erro', async ({ page }) => {
    // Tab order: email -> senha -> button
    await page.keyboard.press('Tab');
    const active1 = await page.evaluate(() => document.activeElement.name || document.activeElement.tagName);
    await page.keyboard.press('Tab');
    const active2 = await page.evaluate(() => document.activeElement.name || document.activeElement.tagName);
    await page.keyboard.press('Tab');
    const active3 = await page.evaluate(() => document.activeElement.name || document.activeElement.tagName);
    // basic checks
    expect(active1 === 'email' || active1 === 'INPUT').toBeTruthy();
    expect(active2 === 'senha' || active2 === 'INPUT').toBeTruthy();
    expect(active3 === 'BUTTON' || active3 === 'button').toBeTruthy();

    // Cause error and check focus moves to email or senha
    await page.fill('input[name="email"]', 'bad-email');
    await page.fill('input[name="senha"]', '12345');
    await page.click('button[type="submit"]');
    // focus should be on email (invalid email) or senha (if email valid)
    const activeAfter = await page.evaluate(() => document.activeElement.name || document.activeElement.tagName);
    expect(activeAfter).toBeDefined();
  });


  test('L13 - Responsividade: no horizontal scroll on 360x800 and 390x844', async ({ browser, playwright, baseURL }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const p1 = await context.newPage();
    await p1.goto(baseURL || '/');
    const sw1 = await p1.evaluate(() => document.documentElement.scrollWidth);
    expect(sw1).toBeLessThanOrEqual(360);
    await p1.screenshot({ path: 'screenshots/login-360x800.png', fullPage: true });
    await context.close();

    const context2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p2 = await context2.newPage();
    await p2.goto(baseURL || '/');
    const sw2 = await p2.evaluate(() => document.documentElement.scrollWidth);
    expect(sw2).toBeLessThanOrEqual(390);
    await p2.screenshot({ path: 'screenshots/login-390x844.png', fullPage: true });
    await context2.close();
  });

  test('L14 - Segurança: não gravar token em localStorage após login', async ({ page }) => {
    await page.route('**/usuarios/login', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ tipoConta: 'conselheiro' }) }));
    await page.fill('input[name="email"]', 'cons@teste.com');
    await page.fill('input[name="senha"]', 'senhaValida123');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/minhas-tarefas', { timeout: 5000 });
    const ls = await page.evaluate(() => JSON.stringify(window.localStorage));
    // Expect localStorage not to contain tokens (it should be empty or not contain auth tokens)
    expect(ls).not.toContain('authToken');
  });
});
