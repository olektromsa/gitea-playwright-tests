import { expect, Locator } from '@playwright/test';
import BasePage from '../BasePage';

export default class Header extends BasePage {
    private readonly profileMenu: Locator = this.page.getByRole('menu', { name: 'Profile and Settings…' });
    private readonly profileAvatar: Locator = this.profileMenu.getByRole('img');
    readonly signInLink: Locator = this.page.getByRole('link', { name: 'Sign In' });

    async expectSignedInAs(username: string) {
        await expect(this.profileAvatar).toHaveAccessibleName(username);
    }
    async openProfileMenuItem(item: 'Profile' | 'Settings' | 'Site Administration' | 'Sign Out') {
        await this.profileMenu.click();
        await this.profileMenu.getByRole('menuitem', { name: item }).click();
    }
    async openUserSettings() {
        await this.openProfileMenuItem('Settings');
        await expect(this.page).toHaveURL(/\/user\/settings/);
    }
}
