import { expect, Locator, Page } from '@playwright/test';

export default class BasePage {
    constructor(protected readonly page: Page) {}

    async expectValueMissing(field: Locator) {
        expect(await field.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    }
}
