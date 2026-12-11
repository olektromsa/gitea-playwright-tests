import { test as api, expect } from './api.fixture';
import Header from '../pom/modules/Header';
import SignInPage from '../pom/pages/SignInPage';
import RegisterPage from '../pom/pages/RegisterPage';
import MainPage from '../pom/pages/MainPage';
import CreateRepositoryPage from '../pom/pages/CreateRepositoryPage';
import RepositoryPage from '../pom/pages/RepositoryPage';
import LabelsPage from '../pom/pages/LabelsPage';
import MilestonesPage from '../pom/pages/MilestonesPage';

type UiFixtures = {
    header: Header;
    signInPage: SignInPage;
    registerPage: RegisterPage;
    mainPage: MainPage;
    createRepoPage: CreateRepositoryPage;
    repositoryPage: RepositoryPage;
    labelsPage: LabelsPage;
    milestonesPage: MilestonesPage;
};

export const test = api.extend<UiFixtures>({
    header: async ({ page }, use) => use(new Header(page)),
    signInPage: async ({ page }, use) => {
        const signInPage = new SignInPage(page);
        await signInPage.openPage();
        await use(signInPage);
    },
    registerPage: async ({ page }, use) => {
        const registerPage = new RegisterPage(page);
        await registerPage.openPage();
        await use(registerPage);
    },
    mainPage: async ({ page }, use) => {
        const mainPage = new MainPage(page);
        await mainPage.openPage();
        await use(mainPage);
    },
    createRepoPage: async ({ page }, use) => {
        const createRepoPage = new CreateRepositoryPage(page);
        await createRepoPage.openPage();
        await use(createRepoPage);
    },
    repositoryPage: async ({ page }, use) => use(new RepositoryPage(page)),
    labelsPage: async ({ page }, use) => use(new LabelsPage(page)),
    milestonesPage: async ({ page }, use) => use(new MilestonesPage(page)),
});

export { expect };
