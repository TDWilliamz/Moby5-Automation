// Logs in from the home page's Profile tab. Assumes the app is already on
// the home page (e.g. after skipOnboardingToHome()).
export async function loginFromHome(email: string, password: string): Promise<void> {
  const profileTab = await $('~Profile');
  await profileTab.click();

  const emailField = await $('//android.widget.EditText[@hint="Enter your email"]');
  await emailField.waitForDisplayed({ timeout: 10000 });
  await emailField.click();
  await emailField.setValue(email);
  if ((await emailField.getText()) !== email) {
    throw new Error('Email field did not accept the expected value');
  }

  // UiAutomator2 doesn't expose a password EditText's typed content via the
  // accessibility tree (getText() reads back empty regardless of input), so
  // there's no way to verify its value the way we do for email above.
  const passwordField = await $('//android.widget.EditText[@hint="Enter your password"]');
  await passwordField.click();
  await passwordField.setValue(password);

  // Close the keyboard — it covers the Login button, which sits below the fold otherwise.
  await driver.pressKeyCode(4);

  const loginButton = await $('//android.widget.Button[contains(@content-desc, "Login")]');
  await loginButton.waitForDisplayed({ timeout: 10000 });
  await loginButton.click();

  // A successful login redirects to Home.
  const homeTab = await $('~Home');
  await homeTab.waitForDisplayed({ timeout: 15000 });
}
