import { test, expect } from '@playwright/test';

test.describe('Auth pages', () => {
  test('shows login page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '登录' })).toBeVisible();
    await expect(page.getByLabel('用户名')).toBeVisible();
    await expect(page.getByLabel('密码')).toBeVisible();
  });

  test('can switch to register page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '去注册' }).click();
    await expect(page.getByRole('heading', { name: '注册' })).toBeVisible();
  });
});
