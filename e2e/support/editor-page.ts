import { expect, type Locator, type Page } from '@playwright/test';

/** The CV editor, seen as a user sees it: rail, form panel, preview and top bar. */
export class EditorPage {
  readonly saveStatus: Locator;

  constructor(readonly page: Page) {
    this.saveStatus = page.getByRole('status', { name: 'Save status' });
  }

  /** Opens a CV and waits until its preview has rendered. */
  async open(documentId: string): Promise<void> {
    await this.page.goto(`/documents/${documentId}`);
    await this.expectPreview();
  }

  async expectPreview(): Promise<void> {
    await expect(this.page.getByRole('img', { name: /^Page 1 of \d+$/ })).toBeVisible();
  }

  /** Shows a panel from the rail, e.g. "History" or a section's title. */
  async showPanel(name: string): Promise<void> {
    await this.page
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('button', { name, exact: true })
      .click();
  }

  field(label: string): Locator {
    return this.page.getByLabel(label, { exact: true });
  }

  /** Replaces a field's text, the way typing does. */
  async fill(label: string, value: string): Promise<void> {
    await this.field(label).fill(value);
  }

  async expectSaved(): Promise<void> {
    await expect(this.saveStatus).toHaveText('Saved');
  }

  button(name: string | RegExp): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }
}
