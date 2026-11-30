import path from 'node:path';

import { expect, test } from '@playwright/test';

import type { Locator, Page } from '@playwright/test';

const bun = { id: '643d69a5c3f7b9001cfa093c', name: 'Краторная булка N-200i' };
const filling = {
  id: '643d69a5c3f7b9001cfa0941',
  name: 'Биокотлета из марсианской Магнолии',
};
const sauce = { id: '643d69a5c3f7b9001cfa0942', name: 'Соус Spicy-X' };
const accessToken = 'Bearer test-access-token';
const refreshToken = 'test-refresh-token';
const orderNumber = 57123;

const ingredientCard = (page: Page, id: string): Locator =>
  page.getByRole('listitem').filter({
    has: page.locator(`a[href="/ingredients/${id}"]`),
  });

const getConstructor = (page: Page): Locator =>
  page.locator('section').filter({
    has: page.getByRole('button', { name: 'Оформить заказ' }),
  });

const addIngredient = async (page: Page, id: string): Promise<void> => {
  await ingredientCard(page, id).getByRole('button', { name: 'Добавить' }).click();
};

test.beforeEach(async ({ page }) => {
  await page.routeFromHAR(path.resolve('tests/hars/constructor.har'), {
    url: '**/api/**',
    notFound: 'abort',
  });
});

test.describe('Добавление ингредиентов в конструктор', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('добавляет булку в верхнюю и нижнюю части конструктора', async ({ page }) => {
    await addIngredient(page, bun.id);
    const constructor = getConstructor(page);

    await expect(
      constructor.getByText(`${bun.name} (верх)`, { exact: true })
    ).toBeVisible();
    await expect(
      constructor.getByText(`${bun.name} (низ)`, { exact: true })
    ).toBeVisible();
  });

  test('добавляет начинку в конструктор', async ({ page }) => {
    await addIngredient(page, filling.id);
    const constructor = getConstructor(page);

    await expect(constructor.getByText(filling.name, { exact: true })).toBeVisible();
    await expect(constructor.getByText('Выберите начинку', { exact: true })).toHaveCount(
      0
    );
  });
});

test.describe('Модальное окно ингредиента', () => {
  test('показывает выбранный ингредиент и закрывается крестиком', async ({ page }) => {
    await page.goto('/');
    await ingredientCard(page, filling.id).getByRole('link').click();
    const modal = page.locator('#modals');

    await expect(
      modal.getByRole('heading', { name: 'Детали ингредиента' })
    ).toBeVisible();
    await expect(
      modal.getByRole('heading', { name: filling.name, exact: true })
    ).toBeVisible();

    await modal.getByRole('button', { name: 'Закрыть' }).click();
    await expect(modal).toBeEmpty();
  });
});

test.describe('Создание заказа', () => {
  test('оформляет бургер, показывает номер заказа, очищает конструктор и закрывает окно', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: 'accessToken',
        value: encodeURIComponent(accessToken),
        url: 'http://localhost:4000',
      },
    ]);
    await page.addInitScript((token: string) => {
      localStorage.setItem('refreshToken', token);
    }, refreshToken);
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Тестовый покупатель' })).toBeVisible();

    await addIngredient(page, bun.id);
    await addIngredient(page, filling.id);
    await addIngredient(page, sauce.id);
    const constructor = getConstructor(page);
    await expect(
      constructor.getByText(`${bun.name} (верх)`, { exact: true })
    ).toBeVisible();
    await expect(
      constructor.getByText(`${bun.name} (низ)`, { exact: true })
    ).toBeVisible();
    await expect(constructor.getByText(filling.name, { exact: true })).toBeVisible();
    await expect(constructor.getByText(sauce.name, { exact: true })).toBeVisible();

    const orderResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/orders') && response.request().method() === 'POST'
    );
    // The existing application refreshes the feed and history after an order.
    const feedResponse = page.waitForResponse('**/api/orders/all');
    const historyResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/orders') && response.request().method() === 'GET'
    );
    await constructor.getByRole('button', { name: 'Оформить заказ' }).click();
    const response = await orderResponse;
    expect(response.request().postDataJSON()).toEqual({
      ingredients: [bun.id, filling.id, sauce.id, bun.id],
    });
    expect(response.request().headers().authorization).toBe(accessToken);
    expect((await feedResponse).ok()).toBe(true);
    expect((await historyResponse).ok()).toBe(true);

    const modal = page.locator('#modals');
    await expect(
      modal.getByRole('heading', { name: String(orderNumber), exact: true })
    ).toBeVisible();
    await expect(constructor.getByText('Выберите булки', { exact: true })).toHaveCount(
      2
    );
    await expect(
      constructor.getByText('Выберите начинку', { exact: true })
    ).toBeVisible();
    await expect(constructor.getByText(filling.name, { exact: true })).toHaveCount(0);
    await expect(constructor.getByText(sauce.name, { exact: true })).toHaveCount(0);

    await modal.getByRole('button', { name: 'Закрыть' }).click();
    await expect(modal).toBeEmpty();
  });
});