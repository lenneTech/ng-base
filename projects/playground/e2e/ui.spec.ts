import { expect, test } from '@playwright/test';
import { gotoAndWaitForHydration } from '@lenne.tech/ng-base/testing';

import { API_URL } from './support/env';

/** AI status line, toast and confirmation dialog. */
test('AI status follows the backend without errors and without a second request', async ({ page, request }) => {
  // The e2e backend of nest-server-starter has no AI module: GET /ai/status answers 404 ("off").
  const aiOn = (await request.get(`${API_URL}/ai/status`)).ok();
  const problems: string[] = [];
  const browserStatusRequests: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('request', (candidate) => candidate.url().includes('/ai/status') && browserStatusRequests.push(candidate.url()));

  await gotoAndWaitForHydration(page, '/');
  await expect(page.getByTestId('ai-status')).toHaveAttribute('data-state', aiOn ? 'an' : 'aus');
  await expect(page.getByTestId('ai-status')).toContainText(`KI-Modul: ${aiOn ? 'an' : 'aus'}`);
  await expect(page.getByTestId('ai-status-error')).toHaveCount(0);
  // Read on the server and handed over via TransferState.
  expect(browserStatusRequests).toEqual([]);
  expect(problems).toEqual([]);
});

test('a toast appears', async ({ page }) => {
  await gotoAndWaitForHydration(page, '/demo');
  await page.getByRole('button', { name: 'Toast anzeigen' }).click();
  const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'Gespeichert' });
  await expect(toast).toBeVisible();
  await expect(toast).toContainText('Der Toast aus dem Playground funktioniert.');
});

test('a toast raised on a direct page load, before the deferred toaster exists, appears once', async ({ page }) => {
  // The toaster sits in `@defer (on idle)`; Spartan's toaster empties the toast state when it is created.
  await gotoAndWaitForHydration(page, '/demo?toast');
  const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'Gespeichert' });
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCount(1);
});

test('the confirmation dialog: Escape cancels, Enter and the button confirm', async ({ page }) => {
  await gotoAndWaitForHydration(page, '/demo');
  const trigger = page.getByRole('button', { name: 'Bestätigung anfragen' });
  const dialog = page.getByRole('alertdialog', { name: 'Wirklich fortfahren?' });
  const answer = page.getByTestId('confirm-answer');

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Diese Aktion lässt sich im Playground gefahrlos ausprobieren.');
  // Non-destructive question: the focus starts on the confirm button.
  await expect(dialog.getByRole('button', { name: 'Fortfahren' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(answer).toHaveText('Antwort: abgebrochen');
  await expect(trigger).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Fortfahren' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(answer).toHaveText('Antwort: bestätigt');

  await trigger.click();
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(answer).toHaveText('Antwort: abgebrochen');
});

test('unsaved changes: link, back button and reload ask, saving and discarding leave', async ({ page }) => {
  await gotoAndWaitForHydration(page, '/demo');
  await page.getByRole('link', { name: 'Ungespeicherte Änderungen' }).click();
  const input = page.getByLabel('Name');
  const state = page.getByTestId('unsaved-state');
  const question = page.getByRole('alertdialog', { name: 'Ungespeicherte Änderungen' });
  const link = page.getByRole('link', { name: 'Zu Toast und Dialog' });

  await input.fill('Max');
  await expect(state).toHaveText('Nicht gespeichert');
  await link.click();
  await expect(question).toContainText('gehen deine Änderungen verloren');
  await question.getByRole('button', { name: 'Auf der Seite bleiben' }).click();
  await expect(question).toBeHidden();
  await expect(input).toHaveValue('Max');

  // The back button asks each time: a refused one leaves the history as it was.
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.evaluate(() => window.history.back());
    await expect(question).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(question).toBeHidden();
    await expect(page).toHaveURL(/\/demo\/unsaved-changes$/);
  }

  // The browser's own question on a reload; dismissing it keeps the page and the input.
  const asked = page.waitForEvent('dialog');
  const reload = page.evaluate(() => window.location.reload());
  const browserQuestion = await asked;
  expect(browserQuestion.type()).toBe('beforeunload');
  await browserQuestion.dismiss();
  await reload;
  await expect(input).toHaveValue('Max');

  // Saving fails: the page stays and says so.
  await input.fill('Fehler');
  await link.click();
  await question.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: 'Das Speichern ist fehlgeschlagen' })).toBeVisible();
  await expect(input).toHaveValue('Fehler');

  await input.fill('Moritz');
  await link.click();
  await question.getByRole('button', { name: 'Speichern' }).click();
  await expect(page).toHaveURL(/\/demo$/);

  await page.getByRole('link', { name: 'Ungespeicherte Änderungen' }).click();
  await input.fill('Max');
  await link.click();
  await question.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page).toHaveURL(/\/demo$/);
});

test('unsaved changes: loading another record and signing out ask, each in its own words', async ({ page }) => {
  await gotoAndWaitForHydration(page, '/demo/unsaved-changes');
  const input = page.getByLabel('Name');
  const question = page.getByRole('alertdialog', { name: 'Ungespeicherte Änderungen' });
  const loadOther = page.getByRole('button', { name: 'Anderen Datensatz laden' });

  await input.fill('Max');
  await loadOther.click();
  await expect(question).toContainText('Wenn du jetzt fortfährst');
  await question.getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(input).toHaveValue('Max');
  await loadOther.click();
  await question.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(input).toHaveValue('Erika');

  // One question: the navigation after it does not ask again.
  await input.fill('Moritz');
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(question).toContainText('Wenn du die Seite jetzt verlässt');
  await question.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(question).toBeHidden();
});
