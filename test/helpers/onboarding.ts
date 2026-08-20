import { waitDisplayed } from './wait';

// Takes the app from a cold launch on the "Welcome to Moby5" onboarding
// screen through to the sample store home page. Shared by every test that
// needs to start from the home page, since the app always opens on
// onboarding after a fresh install.
export async function skipOnboardingToHome(): Promise<void> {
  const skipButton = await $('~Skip');
  await skipButton.waitForDisplayed({ timeout: 15000 });

  // Right after a fresh install's first launch, Flutter's gesture layer can
  // still be attaching for a moment — a widget can be visible in the
  // accessibility tree before it's actually tappable. Retrying the tap a
  // couple of times is more robust than guessing a fixed delay.
  let advancedPastOnboarding = false;
  for (let attempt = 0; attempt < 3 && !advancedPastOnboarding; attempt++) {
    await skipButton.click();
    advancedPastOnboarding = await waitDisplayed('~View Sample Store', 3000);
  }
  if (!advancedPastOnboarding) {
    throw new Error('Onboarding screen did not advance after multiple Skip taps');
  }

  const viewSampleStoreButton = await $('~View Sample Store');
  await viewSampleStoreButton.click();

  const homeTab = await $('~Home');
  await homeTab.waitForDisplayed({ timeout: 15000 });
}
