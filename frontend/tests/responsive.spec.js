const { test, expect } = require('@playwright/test');

const viewports = [
  { name: 'Mobile', width: 375, height: 667 },
  { name: 'Tablet', width: 768, height: 1024 },
  { name: 'Desktop', width: 1366, height: 768 }
];

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Not authenticated' })
    });
  });

  await page.route('**/api/pets', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          _id: 'test-pet-1',
          name: 'Buddy',
          category: 'Dog',
          age: 2,
          description: 'A friendly and playful dog looking for a loving home.',
          image: 'https://placehold.co/250x180'
        }
      ])
    });
  });
});

for (const viewport of viewports) {
  test(`${viewport.name}: homepage is responsive`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height
    });

    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: 'Available Pets for Adoption' })
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Buddy' })
    ).toBeVisible();

    await expect(
      page.getByRole('link', { name: 'View Details' })
    ).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth
    }));

    expect(dimensions.scrollWidth).toBeLessThanOrEqual(
      dimensions.clientWidth
    );
  });
}
