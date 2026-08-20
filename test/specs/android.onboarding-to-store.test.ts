import { skipOnboardingToHome } from '../helpers/onboarding';

describe('Moby5 onboarding to sample store', () => {
  it('skips onboarding and opens the sample store from the home page', async () => {
    await skipOnboardingToHome();

    // Store home page — confirm it actually loaded, not just an empty shell
    const homeTab = await $('~Home');
    await expect(homeTab).toBeDisplayed();

    const newArrivals = await $('~New Arrivals');
    await newArrivals.waitForDisplayed({ timeout: 15000 });
    await expect(newArrivals).toBeDisplayed();
  });
});
