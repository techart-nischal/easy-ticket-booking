// @ts-check
import { test, expect } from '@playwright/test';
const BASE_URL = 'https://easyticketbooking.techarttrekkies.com.np/';
const USERNAME = process.env.ETB_USER || 'company@example.test';
const PASSWORD = process.env.ETB_PASSWORD || 'asdfgh137';

test('user can sign in from the home page', async ({ page }) => {
  await page.goto(BASE_URL);

  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/Easy Ticket Booking/);
  await page.getByRole('link', { name: /^sign in$/i }).click();
  await expect(page).toHaveURL(/\/login/);

const signInForm = page.locator('form', {
  has: page.getByText('Keep me signed in'),
});
await signInForm.getByLabel('Email address').fill(USERNAME);
await signInForm.locator('#password').fill(PASSWORD);
 // NEW: tick "Keep me signed in" and confirm it is ticked
  const keepSignedIn = signInForm.getByLabel('Keep me signed in');
  await keepSignedIn.check();
  await expect(keepSignedIn).toBeChecked();
await signInForm.getByRole('button', { name: /^sign in$/i }).click();

await expect(page).not.toHaveURL(/\/login/);
await expect(page).not.toHaveURL(/\/login/);
await page.waitForLoadState('networkidle');
console.log('Landed on:', page.url());
console.log('Page title:', await page.title());
await page.screenshot({ path: 'after-login.png', fullPage: true });
await page.pause();   // opens the Inspector so you can look around
});