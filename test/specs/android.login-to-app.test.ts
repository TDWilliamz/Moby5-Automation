import { skipOnboardingToHome } from '../helpers/onboarding';
import { loginFromHome } from '../helpers/auth';

// Override with real env vars for CI; these defaults match the shared UAT test account.
const TEST_EMAIL = process.env.TEST_USER_EMAIL || 'williamsthilina@gmail.com';
const TEST_PASSWORD = process.env.TEST_USER_PASSWORD || 'Test@123';

describe('Login to app', () => {
  it('logs in from the profile tab with valid credentials', async () => {
    await skipOnboardingToHome();
    await loginFromHome(TEST_EMAIL, TEST_PASSWORD);

    // Go back to Profile to confirm the signed-in state.
    const profileTabAfterLogin = await $('~Profile');
    await profileTabAfterLogin.click();

    const loggedInName = await $('//*[contains(@content-desc, "Thilina Williams")]');
    await loggedInName.waitForDisplayed({ timeout: 15000 });
    await expect(loggedInName).toBeDisplayed();
  });
});
