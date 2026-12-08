
import { test, expect } from '@playwright/test';

test('unauthenticated user should be redirected to login', async ({ page }) => {

  
  await page.goto('/dashboard');

  
  await expect(page).toHaveURL(/\/login$/);

  
  await expect(
    page.getByRole('heading', { name: 'Bibliothèque' })
  ).toBeVisible();

});



test('user should successfully authenticate and access dashboard', async ({ page }) => {

  const username = process.env.E2E_USERNAME ?? '';
  const password = process.env.E2E_PASSWORD ?? '';

  test.skip(!username || !password, 'E2E credentials are required');

  await page.goto('/login');

  await page.getByLabel('Email').fill(username);
  await page.getByLabel('Mot de passe').fill(password);

  // Wait for the real backend response
  const responsePromise = page.waitForResponse(response =>
    response.url().endsWith('/api/auth/login') &&
    response.request().method() === 'POST'
  );

  await page.getByRole('button', { name: /Se connecter/ }).click();

  const response = await responsePromise;

  
  expect(response.status()).toBe(200);

  
  await expect.poll(() =>
    page.evaluate(() => localStorage.getItem('token'))
  ).toBeTruthy();

  
  await expect(page).toHaveURL(/\/dashboard$/);

  
  await expect(
    page.getByRole('heading', { name: /Bonjour,/ })
  ).toBeVisible();

});


test('user should be logged out and lose access to protected pages', async ({ page }) => {

  const email = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;

  test.skip(!email || !password, 'E2E credentials are required');

  if (!email || !password) return;


  await page.goto('/login');

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mot de passe').fill(password);

  const responsePromise = page.waitForResponse(response =>
    response.url().endsWith('/api/auth/login') &&
    response.request().method() === 'POST'
  );

  await page.getByRole('button', { name: /Se connecter/ }).click();

  const response = await responsePromise;
  expect(response.status()).toBe(200);

  
  await expect(page).toHaveURL(/\/dashboard$/);

  await expect.poll(() =>
    page.evaluate(() => localStorage.getItem('token'))
  ).not.toBeNull();

  
  await page.getByRole('button', { name: 'Déconnexion' }).click();

  
  await expect(page).toHaveURL(/\/login$/);

  
  await expect.poll(() =>
    page.evaluate(() => localStorage.getItem('token'))
  ).toBeNull();

  
  await page.goto('/dashboard');

  await expect(page).toHaveURL(/\/login$/);

});


