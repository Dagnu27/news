import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Tesfa P0 Mobile Flow (360x640)', () => {
  test('calendar disguise -> secret taps -> onboarding -> tap report -> partner status update -> status check -> quick exit', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });

    // 1. Normal mode has NO demo hint; tab title stays "Calendar"
    await page.goto('/');
    await expect(page).toHaveTitle('Calendar');
    await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
    await expect(page.getByTestId('demo-calendar-hint')).toHaveCount(0);

    // Enat Bank logo must NEVER appear on Calendar disguise
    await expect(page.locator('img[alt="Enat Bank logo"]')).toHaveCount(0);

    const calendarAxe = await new AxeBuilder({ page }).analyze();
    expect(
      calendarAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    ).toEqual([]);

    // Wrong tap sequence looks completely normal
    await page.getByTestId('calendar-cat-personal').click();
    await page.getByTestId('calendar-cat-personal').click();
    await page.getByTestId('calendar-cat-errands').click();
    await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();

    // 2. Demo mode (?demo=1) shows Demo hint & Judge Guide
    await page.goto('/?demo=1');
    await expect(page.getByTestId('demo-calendar-hint')).toBeVisible();
    await expect(page.getByTestId('judge-guide-btn')).toBeVisible();

    // Secret taps: work -> errands -> personal -> work
    await page.getByTestId('calendar-cat-work').click();
    await page.getByTestId('calendar-cat-errands').click();
    await page.getByTestId('calendar-cat-personal').click();
    await page.getByTestId('calendar-cat-work').click();

    // 3. Onboarding -> Home (6 tiles, NO Enat logo on Home)
    await expect(page.getByText('Choose Language')).toBeVisible();
    await page.getByTestId('onboarding-skip-all').click();
    await expect(page.getByTestId('home-tile-help_now')).toBeVisible();
    await expect(page.locator('img[alt="Enat Bank logo"]')).toHaveCount(0);

    const homeAxe = await new AxeBuilder({ page }).analyze();
    expect(
      homeAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    ).toEqual([]);

    // 4. Tap-only report + NumberPad 4-digit PIN
    await page.getByTestId('home-tile-report').click();
    await page.getByTestId('incident-physical').click();
    await page.getByTestId('report-next').click();
    await page.getByTestId('when-today').click();
    await page.getByTestId('safe-yes').click();
    await page.getByTestId('report-next').click(); // help toggles
    await page.getByRole('button', { name: 'Addis Ababa' }).click();
    await page.getByTestId('contact-check_back').click();

    await page.getByTestId('numpad-2').click();
    await page.getByTestId('numpad-4').click();
    await page.getByTestId('numpad-6').click();
    await page.getByTestId('numpad-8').click();
    await page.getByTestId('submit-report-btn').click();

    await expect(page.getByText('Report Saved')).toBeVisible();
    const caseCode = (await page.getByTestId('receipt-case-code').innerText()).trim();
    expect(caseCode).toMatch(/^TF-/);

    // 5. Help Near Me: free-first sorting
    await page.getByRole('button', { name: 'Back to Home' }).click();
    await page.getByTestId('home-tile-near_me').click();
    const firstDir = await page.locator('[data-testid^="dir-item-"]').first().innerText();
    expect(firstDir).toContain('Free');

    // 6. Partner updates status to Connected (with Enat logo in footer)
    await page.goto('/partner');
    await expect(page.locator('img[alt="Enat Bank logo"]')).toBeVisible();
    await page.getByTestId('partner-quick-fill').click();
    await expect(page.getByTestId(`partner-ref-${caseCode}`)).toBeVisible();
    await page.getByTestId(`set-status-${caseCode}-Connected`).click();

    // 7. Survivor checks status -> sees Connected, then Quick Exit returns to Calendar
    await page.goto('/?demo=1');
    await page.getByTestId('calendar-cat-work').click();
    await page.getByTestId('calendar-cat-errands').click();
    await page.getByTestId('calendar-cat-personal').click();
    await page.getByTestId('calendar-cat-work').click();
    await page.getByTestId('onboarding-skip-all').click();
    await page.getByTestId('more-menu-btn').click();
    await page.getByRole('button', { name: 'Check Case Status' }).click();
    await page.getByTestId('status-case-input').fill(caseCode);
    await page.getByTestId('numpad-2').click();
    await page.getByTestId('numpad-4').click();
    await page.getByTestId('numpad-6').click();
    await page.getByTestId('numpad-8').click();
    await page.getByTestId('check-status-btn').click();
    await expect(page.getByTestId('status-result')).toContainText('Connected');

    await page.getByTestId('quick-exit-btn').click();
    await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
  });
});
