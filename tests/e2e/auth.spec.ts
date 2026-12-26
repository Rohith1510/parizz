import { test, expect } from '@playwright/test';
for (const width of [390, 768, 1440]) {
  test(`password login and account creation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/sign-in?next=%2Fshare');
    const google = page.getByRole('button', { name: 'Continue with Google', exact: true });
    await expect(google).toBeVisible();
    await expect(google).toHaveAttribute('type', 'button');
    const email = page.getByLabel('Your email');
    const name = page.getByLabel('Your name', { exact: true });
    await expect(name).toHaveCount(0);
    await expect(google).toHaveText('Continue with Google');
    expect((await google.boundingBox())!.width).toBeCloseTo((await email.boundingBox())!.width, 0);
    const providers = page.getByRole('group', { name: 'Sign in with a social account' });
    await expect(providers.getByRole('button')).toHaveCount(1);
    expect((await providers.boundingBox())!.y).toBeLessThan((await email.boundingBox())!.y);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in');
    await expect(page.locator('.sign-in-garden')).toHaveCount(0);
    await email.fill('shopper@example.com');
    const password = page.getByLabel('Password', { exact: true });
    await expect(password).toHaveAttribute('autocomplete', 'current-password');
    await password.fill('a-test-password');
    await page.getByRole('button', { name: 'Show password', exact: true }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Create an account', exact: true }).click();
    await expect(name).toHaveAttribute('autocomplete', 'name');
    await expect(name).toHaveAttribute('required', '');
    await expect(name).toHaveAccessibleDescription('This name will appear on your public finds.');
    expect(await name.evaluate((input: HTMLInputElement) => input.checkValidity())).toBe(false);
    await name.fill('Maya');
    expect(await name.evaluate((input: HTMLInputElement) => input.checkValidity())).toBe(true);
    await expect(email).toHaveValue('shopper@example.com');
    await expect(password).toHaveValue('');
    await expect(password).toHaveAttribute('autocomplete', 'new-password');
    await expect(password).toHaveAttribute('minlength', '8');
    await expect(page.getByRole('button', { name: 'Create account', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: `.hallmark/screens/signup-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Back to sign in' }).click();
    await expect(name).toHaveCount(0);
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(name).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toHaveCount(0);
    await expect(password).toHaveCount(0);
    await expect(email).toHaveValue('shopper@example.com');
    await expect(page.getByRole('button', { name: 'Send reset link' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to sign in' }).click();
    await expect(page).toHaveURL(/next=%2Fshare/);
    await page.screenshot({
      path: `.hallmark/screens/password-login-${width}.png`,
      fullPage: true,
    });
  });
}
test('expired confirmation links show an actionable sign-in error', async ({ page }) => {
  await page.goto('/auth/confirm');
  await expect(page).toHaveURL(/sign-in\?error=expired/);
  await expect(page.locator('.auth-form').getByRole('alert')).toContainText('expired');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
});

test('cancelled OAuth preserves the intended page and never reflects provider error text', async ({
  page,
}) => {
  await page.goto(
    '/auth/confirm?flow=oauth&error=access_denied&error_description=private-provider-text&next=%2Fsaved',
  );
  await expect(page).toHaveURL(/sign-in\?error=oauth_cancelled&next=%2Fsaved/);
  await expect(page.locator('.auth-form').getByRole('alert')).toContainText('cancelled');
  await expect(page.locator('body')).not.toContainText('private-provider-text');
  await page.goto('/auth/confirm?flow=oauth&error=server_error&next=https%3A%2F%2Fevil.test');
  await expect(page).toHaveURL(/sign-in\?error=oauth&next=%2F$/);
  await expect(page.locator('.auth-form').getByRole('alert')).toContainText(
    'Could not complete sign-in',
  );
});
