
import { test, expect } from '@playwright/test';

test('admin should see administrative navigation links', async ({ page }) => {

  const email = process.env.E2E_ADMIN_USERNAME!;
  const password = process.env.E2E_ADMIN_PASSWORD!;

  test.skip(!email || !password, 'Admin credentials required');

  await page.goto('/login');

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mot de passe').fill(password);

  await page.getByRole('button', { name: /Se connecter/ }).click();

  await expect(page).toHaveURL(/\/dashboard$/);

  await expect(page.getByRole('link', { name: 'Utilisateurs' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ouvrages' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Emprunts' })).toBeVisible();

  await expect(
    page.getByRole('link', { name: 'Rechercher un ouvrage' })
  ).toHaveCount(0);
});



test('student should only see user navigation links', async ({ page }) => {

  const email = process.env.E2E_STUDENT_USERNAME!;
  const password = process.env.E2E_STUDENT_PASSWORD!;

  test.skip(!email || !password, 'Student credentials required');

  await page.goto('/login');

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mot de passe').fill(password);

  await page.getByRole('button', { name: /Se connecter/ }).click();

  await expect(page).toHaveURL(/\/dashboard$/);

  await expect(
    page.getByRole('link', { name: 'Rechercher un ouvrage' })
  ).toBeVisible();

  await expect(
    page.getByRole('link', { name: 'Mes emprunts' })
  ).toBeVisible();

  await expect(
    page.getByRole('link', { name: 'Utilisateurs' })
  ).toHaveCount(0);

  await expect(
    page.getByRole('link', { name: 'Ouvrages' })
  ).toHaveCount(0);
});




test('student should not access administrative pages directly', async ({ page }) => {

  const email = process.env.E2E_STUDENT_USERNAME;
  const password = process.env.E2E_STUDENT_PASSWORD;

  test.skip(!email || !password, 'Student credentials required');

  if (!email || !password) return;

  
  await page.goto('/login');

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mot de passe').fill(password);

  await page.getByRole('button', { name: /Se connecter/ }).click();

  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto('/admin/users');

  
  await expect(page).toHaveURL(/\/dashboard$/);

});
