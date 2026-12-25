import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';

test.describe('CIN & LLPIN Checker - Phase 4 E2E', () => {
  test('State 1: Empty state shows what to paste and loads CIN and LLPIN examples in one click', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'CIN & LLPIN Checker' })).toBeVisible();
    await expect(page.getByText('Pasted data never leaves your device.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What you can paste' })).toBeVisible();

    // Load CIN example
    await page.getByRole('button', { name: 'Load CIN example' }).click();
    await expect(page.getByRole('button', { name: /All\s+1/ })).toBeVisible();
    await expect(page.locator('text=6-segment CIN breakdown >> visible=true')).toBeVisible();

    // Clear with undo, then undo back
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.getByText('Cleared 1 line.')).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('button', { name: /All\s+1/ })).toBeVisible();

    // Load LLPIN example
    await page.getByRole('button', { name: 'Clear' }).click();
    await page.getByRole('button', { name: 'Load LLPIN example' }).click();
    await expect(page.locator('text=Not part of an LLPIN >> visible=true').first()).toBeVisible();
  });

  test('State 2: All wrong or random text shows calm guidance without crashing', async ({
    page,
  }) => {
    await page.goto('/');
    const textarea = page.getByLabel('Identifiers (one per line)');
    await textarea.fill('HELLO WORLD\nAABCF1234D\nAAB1234');
    await page.getByRole('button', { name: 'Check identifiers' }).click();

    await expect(page.getByText(/None of the 3 lines matched a valid CIN/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Invalid\s+3/ })).toBeVisible();
    await expect(page.getByText(/Looks like a PAN/).first()).toBeVisible();
  });

  test('State 3 & Extras: Mixed filters, Show problems first, 6-segment tap, upload, copy, and formula-safe CSV', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');

    // Load mixed example
    await page.getByRole('button', { name: 'Try an example' }).click();
    await expect(page.getByRole('button', { name: /All\s+7/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Valid\s+3/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Warnings\s+1/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Invalid\s+3/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Duplicates\s+1/ })).toBeVisible();

    // Test 6-segment CIN inspector click (click "1973" or "2020" segment)
    const yearChip = page.locator('button:has-text("2020") >> visible=true').first();
    await yearChip.click();
    await expect(page.locator('text=Incorporated in 2020 >> visible=true').first()).toBeVisible();

    // Filter by Invalid
    await page.getByRole('button', { name: /Invalid\s+3/ }).click();
    await expect(page.locator('tbody tr:has-text("X1711ZXX19O3XYZ01978A")')).toBeVisible();
    await expect(page.locator('tbody tr:has-text("L17110MH1973PLC019786")')).toHaveCount(0);

    // Back to All + Show problems first -> first row should be line 4 (Invalid)
    await page.getByRole('button', { name: /All\s+7/ }).click();
    await page.getByLabel('Show problems first').check();
    const firstRowText = await page.locator('tbody tr').first().innerText();
    expect(firstRowText).toContain('X1711ZXX19O3XYZ01978A');

    // Copy results
    await page.getByRole('button', { name: 'Copy results' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    const copiedText = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedText).toContain('Line\tIdentifier\tType\tStatus\tDuplicate\tDetails');
    expect(copiedText).toContain('X1711ZXX19O3XYZ01978A');

    // Upload .csv containing formula-injection payload and valid CIN
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'batch.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('=HYPERLINK("http://evil.com","click")\n"L17110MH1973PLC019786",\n'),
    });
    await expect(page.getByText(/Loaded batch\.csv \(2 non-blank lines\)/)).toBeVisible();

    // Download CSV and verify formula escaping
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download CSV' }).click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const csvContent = await fs.readFile(downloadPath!, 'utf8');
    expect(csvContent).toContain(`"'=HYPERLINK(""http://evil.com"",""click"")"`);
    expect(csvContent).toContain('L17110MH1973PLC019786');
  });

  test('State 6: One very long line wraps safely with no horizontal overflow on 375px mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const longLine = 'A'.repeat(420);
    await page.getByLabel('Identifiers (one per line)').fill(longLine);
    await page.getByRole('button', { name: 'Check identifiers' }).click();

    await expect(
      page.locator('text=Found 420 characters; expected 21 characters >> visible=true').first()
    ).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    // Reveal full input toggle
    await page.getByRole('button', { name: /Show full input \(420 chars\)/ }).click();
    await expect(page.getByRole('button', { name: 'Show less' })).toBeVisible();
  });

  test('State 4: 1,000+ lines stay responsive, paginate cleanly, and report timing', async ({
    page,
  }) => {
    await page.goto('/');

    const lines = Array.from({ length: 1050 }, (_, idx) => {
      const reg = String(idx).padStart(6, '0');
      return `U62013MH2023PTC${reg}`;
    }).join('\n');

    await page.getByLabel('Identifiers (one per line)').fill(lines);

    const t0 = Date.now();
    await page.getByRole('button', { name: 'Check identifiers' }).click();
    await expect(page.getByRole('button', { name: /All\s+1,050/ })).toBeVisible();
    const wallMs = Date.now() - t0;

    const timingText = await page.locator('text=/Checked 1,050 lines in .* ms/').innerText();
    console.log(`[PERF 1,050 lines] UI: "${timingText}", Wall E2E: ${wallMs} ms`);

    await expect(page.getByText('Page 1 of 21')).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText('Page 2 of 21')).toBeVisible();
  });

  test('State 5: Over 10,000 lines processes first 10,000, explains limit, and reports timing', async ({
    page,
  }) => {
    await page.goto('/');

    const lines = Array.from({ length: 10_050 }, (_, idx) => {
      const reg = String(idx).padStart(6, '0');
      return `U62013MH2023PTC${reg}`;
    }).join('\n');

    const t0 = Date.now();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'large-10050.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(lines),
    });

    await expect(page.getByText(/Line limit reached:/)).toBeVisible();
    const wallMs = Date.now() - t0;

    await expect(
      page.getByText(/Checked the first 10,000 of 10,050 non-blank lines\. 50 lines were not checked\./)
    ).toBeVisible();
    await expect(page.getByText('Page 1 of 200')).toBeVisible();

    const timingText = await page.locator('text=/Checked 10,000 lines in .* ms/').innerText();
    console.log(`[PERF 10,050 lines] UI: "${timingText}", Wall E2E: ${wallMs} ms`);
  });

  test('Phase 5 Quality: Keyboard navigation, ARIA labels, metadata, and reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    await expect(page).toHaveTitle('CIN & LLPIN Checker | filesure.in');

    // Keyboard Tab from textarea -> Check -> Try an example -> Space/Enter activates it
    await page.getByLabel('Identifiers (one per line)').focus();
    await page.keyboard.press('Tab'); // Check identifiers
    await page.keyboard.press('Tab'); // Try an example
    await page.keyboard.press('Enter');

    await expect(page.getByRole('button', { name: /All\s+7/ })).toBeVisible();

    // Focus a 6-segment button by keyboard and verify readout updates
    const stateSeg = page.getByRole('button', { name: /State or RoC, Positions 7–8: MH/ });
    await stateSeg.focus();
    await expect(page.locator('text=Maharashtra (MH) >> visible=true').first()).toBeVisible();
  });
});

