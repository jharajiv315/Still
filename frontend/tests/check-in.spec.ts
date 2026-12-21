import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

async function fillCheckIn(page: Page) {
  await page.getByLabel('Age', { exact: true }).fill('22');
  await page.getByLabel('Gender', { exact: true }).selectOption('Female');
  await page.getByLabel('Country', { exact: true }).fill('India');
  await page.getByLabel('Academic level').selectOption('Undergraduate');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Most-used platform').selectOption('Instagram');
  await page.getByLabel('Main reason for using it').selectOption('Entertainment');
  await page.getByLabel('Daily social media time').fill('3');
  await page.getByLabel('Daily phone unlocks').fill('40');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Sleep per night').fill('7.5');
  await page.getByLabel('Daily study time').fill('4');
  await page.getByLabel('Daily physical activity').fill('0.5');
  await page.getByLabel('Recent stress level').selectOption('Medium');
}

test('validates required answers, sends typed payload, displays actual score, and resets', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Let’s start with you.' })).toBeVisible();
  await page.route('**/api/predict', async route => {
    expect(route.request().postDataJSON()).toEqual({ Age: 22, Gender: 'Female', Country: 'India', Academic_Level: 'Undergraduate', Most_Used_Platform: 'Instagram', Purpose_Of_Use: 'Entertainment', Avg_Daily_Usage_Hours: 3, Daily_Unlocks: 40, Study_Hours: 4, Physical_Activity_Hours: 0.5, Sleep_Hours_Per_Night: 7.5, Stress_Level: 'Medium' });
    await route.fulfill({ json: { prediction: 6.73 } });
  });
  await fillCheckIn(page);
  await page.getByRole('button', { name: 'See my result' }).click();
  await expect(page.getByText('6.73', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Review my answers' }).click();
  await expect(page.getByLabel('Sleep per night')).toHaveValue('7.5');
  await page.getByRole('button', { name: 'See my result' }).click();
  await page.getByRole('button', { name: 'Start a new check-in' }).click();
  await expect(page.getByLabel('Age', { exact: true })).toHaveValue('');
});

test('keeps answers after a service failure and permits retry', async ({ page }) => {
  await page.goto('/');
  await fillCheckIn(page);
  await page.route('**/api/predict', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.getByRole('button', { name: 'See my result' }).click();
  await expect(page.getByRole('alert')).toContainText('couldn’t complete');
  await expect(page.getByLabel('Sleep per night')).toHaveValue('7.5');
  await page.route('**/api/predict', route => route.fulfill({ json: { prediction: 8.15 } }));
  await page.getByRole('button', { name: 'See my result' }).click();
  await expect(page.getByText('8.15', { exact: true })).toBeVisible();
});

test('mobile layout fits and disclosure and dialog work with keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'About this check-in' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Is this a mental health diagnosis?' }).click();
  await expect(page.getByText('No. This is an experimental estimate', { exact: false })).toBeVisible();
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
});

test('inline validation is associated with its input and clears after correction', async ({ page }) => {
  await page.goto('/');
  const age = page.getByLabel('Age', { exact: true });
  await age.fill('9');
  await age.press('Tab');
  await expect(age).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#Age-error')).toBeVisible();
  await age.fill('22');
  await expect(age).toHaveAttribute('aria-invalid', 'false');
  await expect(page.locator('#Age-error')).toHaveCount(0);
});

test('dialog keeps padding clicks inside, locks scrolling and restores trigger focus', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'About this check-in' });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await dialog.click({ position: { x: 20, y: 20 } });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});

test('touch targets, narrow screens and enlarged text remain usable', async ({ page }) => {
  await page.goto('/');
  const firstStep = page.getByRole('button', { name: 'Step 1: About you' });
  expect(await firstStep.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.getByLabel('Age', { exact: true }).evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(700);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
