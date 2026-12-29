import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Gelen Kutusu' })).toBeVisible();
});

test.afterEach(() => expect(errors).toEqual([]));

const row = (page: Page, title: string) => page.locator('[data-task-row]', { hasText: title });

/** Title of the task with the lowest position key, read straight from IndexedDB. */
const firstStoredTitle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open('todoapp');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('tasks').objectStore('tasks').getAll();
          all.onsuccess = () => {
            open.result.close();
            const list = all.result as { title: string; position: string }[];
            resolve(list.sort((a, b) => (a.position < b.position ? -1 : 1))[0]!.title);
          };
        };
      }),
  );

async function add(page: Page, text: string, isMobile: boolean) {
  if (isMobile) await page.getByRole('button', { name: 'Görev ekle' }).click();
  const scope = isMobile ? page.getByRole('dialog') : page.getByRole('main');
  await scope.getByRole('textbox', { name: 'Görev ekle' }).fill(text);
  await scope.getByRole('textbox', { name: 'Görev ekle' }).press('Enter');
}

test('add, edit, complete, undo, delete and persist', async ({ page, isMobile }) => {
  await add(page, 'Süt al !1', isMobile);
  await expect(row(page, 'Süt al')).toContainText('Acil');

  await row(page, 'Süt al').getByRole('button', { name: 'Süt al', exact: true }).click();
  await row(page, 'Acil').getByRole('textbox', { name: 'Başlık' }).fill('Süt ve ekmek al');
  await page.keyboard.press('Enter');
  await expect(row(page, 'Süt ve ekmek al')).toBeVisible();

  await page.getByRole('checkbox', { name: /Süt ve ekmek al.*tamamla/ }).click();
  await expect(row(page, 'Süt ve ekmek al')).toBeHidden();
  await page.getByRole('button', { name: 'Geri al' }).click();
  await expect(row(page, 'Süt ve ekmek al')).toBeVisible();

  await page.reload();
  await expect(row(page, 'Süt ve ekmek al')).toBeVisible();

  await page.getByRole('button', { name: 'Ayrıntılar: Süt ve ekmek al' }).click();
  // Phones open a sheet; wide screens dock the details beside the list.
  const panel = isMobile
    ? page.getByRole('dialog')
    : page.getByRole('region', { name: 'Görev ayrıntıları' });
  await panel.getByRole('textbox', { name: 'Not', exact: true }).fill('tam yağlı');
  await panel.getByRole('textbox', { name: 'Alt görev ekle' }).fill('fırına uğra');
  await panel.getByRole('textbox', { name: 'Alt görev ekle' }).press('Enter');
  await expect(panel.getByText('fırına uğra')).toBeVisible();
  await panel.getByRole('button', { name: 'Sil' }).click();
  await expect(row(page, 'Süt ve ekmek al')).toBeHidden();
  await expect(row(page, 'fırına uğra')).toBeHidden();
});

test('quick add creates a project and date', async ({ page, isMobile }) => {
  await add(page, 'Rapor yaz yarın 15:00 #iş @acil', isMobile);
  if (isMobile) await expect(page.getByRole('dialog')).toBeHidden();
  else await expect(page.getByRole('link', { name: /^iş/ })).toBeVisible();
  await page.goto('/upcoming');
  await expect(row(page, 'Rapor yaz')).toContainText('15:00');
  await expect(row(page, 'Rapor yaz')).toContainText('iş');
  await expect(row(page, 'Rapor yaz')).toContainText('@acil');
});

test('keyboard: reorder, shortcuts and command palette', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard flow');
  await add(page, 'birinci', false);
  await add(page, 'ikinci', false);
  await expect(page.getByRole('main').getByRole('textbox', { name: 'Görev ekle' })).toHaveCount(1);
  const rows = page.locator('[data-task-row]');
  await expect(rows.first()).toContainText('ikinci');

  await page.getByRole('button', { name: 'Sıralamak için sürükle: ikinci' }).focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  await page.keyboard.press('Space');
  await expect(rows.first()).toContainText('birinci');
  // The list updates before the write lands, so check storage itself before reloading.
  await expect.poll(() => firstStoredTitle(page)).toBe('birinci');
  await page.reload();
  await expect(rows.first()).toContainText('birinci');

  await rows.first().focus();
  await page.keyboard.press('x');
  await expect(row(page, 'birinci')).toBeHidden();
  await expect(rows.first()).toBeFocused();

  await page.keyboard.press('ControlOrMeta+k');
  await page.getByPlaceholder('Komut veya görev ara…').fill('Ayarlar');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Ayarlar' })).toBeVisible();
});

test('backup download, delete all and restore', async ({ page, isMobile }) => {
  await add(page, 'yedeklenecek', isMobile);
  await expect(row(page, 'yedeklenecek')).toBeVisible();
  await page.goto('/settings');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Yedek al' }).click();
  const file = await (await download).path();
  expect(await readFile(file, 'utf8')).toContain('yedeklenecek');

  await page.getByRole('button', { name: 'Tüm verileri sil' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Tüm verileri sil' }).click();
  await expect(page.getByText('Tüm veriler silindi')).toBeVisible();
  await page.goto('/');
  await expect(page.getByText('Gelen kutusu boş')).toBeVisible();

  await page.goto('/settings');
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('button', { name: 'Birleştir' }).click();
  await expect(page.getByText('Yedek yüklendi')).toBeVisible();
  await page.goto('/');
  await expect(row(page, 'yedeklenecek')).toBeVisible();
});

test('a chosen sky time is kept and the backdrop draws', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Gece', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Gece', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // Hidden means the shader did not compile or the context was lost.
  await expect(page.locator('canvas')).toBeVisible();
});

test('desktop column: calendar day view and docked details', async ({ page, isMobile }) => {
  test.skip(isMobile, 'wide screens only');
  await add(page, 'akşam yürüyüşü bugün 19:00', false);
  const calendar = page.getByRole('region', { name: 'Takvim' });
  await calendar.locator('a.font-bold').click();
  await expect(row(page, 'akşam yürüyüşü')).toBeVisible();
  await page
    .getByRole('button', { name: /19:00.*akşam yürüyüşü/ })
    .last()
    .click();
  const details = page.getByRole('region', { name: 'Görev ayrıntıları' });
  await expect(details).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await details.getByRole('button', { name: 'Kapat' }).click();
  await expect(calendar).toBeVisible();
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.goto('/today');
  await expect(page.getByRole('heading', { name: 'Bugün' })).toBeVisible();
});

for (const scheme of ['light', 'dark'] as const) {
  for (const sky of ['dawn', 'day', 'dusk', 'night']) {
    test(`no accessibility violations (${scheme}, ${sky})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.evaluate((mode) => localStorage.setItem('sky', mode), sky);
      for (const path of ['/', '/settings', '/search']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
      }
    });
  }
}
