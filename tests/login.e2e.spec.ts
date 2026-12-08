
import { test, expect } from '@playwright/test';

test('Login page should display correctly', async ({ page }) => {

  await page.goto('/login');

  await expect(
    page.getByRole('heading', { name: 'Bibliothèque' })
  ).toBeVisible();

  await expect(
    page.getByLabel('Email')
  ).toBeVisible();

  await expect(
    page.getByLabel('Mot de passe')
  ).toBeVisible();

  await expect(
    page.getByRole('button', { name: 'Se connecter' })
  ).toBeVisible();

});




test('should display an error for invalid credentials', async ({ page }) => {

 

  await page.goto('/login');

  await page.getByLabel('Email').fill('invalid@mail.com');
  await page.getByLabel('Mot de passe').fill('wrongpassword');

  const responsePromise = page.waitForResponse(response =>
    response.url().endsWith('/api/auth/login') &&
    response.request().method() === 'POST'
  );

  await page.getByRole('button', { name: /Se connecter/ }).click();

  const response = await responsePromise;



  await expect(page.getByRole('alert'))
    .toContainText('Email ou mot de passe incorrect.');
});


