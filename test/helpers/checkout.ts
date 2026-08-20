import { waitDisplayed } from './wait';
import { swipeUp } from './navigation';

const STORE_PASSWORD_FIELD = '//*[@resource-id="password"]';
const STORE_PASSWORD_ENTER_BUTTON = '//android.widget.Button[@text="Enter"]';
const PROCEED_TO_CHECKOUT_BUTTON = '//android.widget.Button[contains(@content-desc, "Proceed to Checkout")]';
// Class-qualified: each of these resource-ids is shared by two nodes in the
// webview DOM — an outer, non-editable "Field container for: ..." wrapper
// div, and the actual android.widget.EditText nested inside it. A bare
// //*[@resource-id=...] matches the wrapper first (document order), which
// LOOKS clickable/focusable but isn't the real input — Appium's setValue
// then finds the DOM focus landed elsewhere and rejects it with "Cannot set
// the element... Did you interact with the correct element?". Scoping to
// the EditText class targets the real input directly.
const CARD_NUMBER_FIELD = '//android.widget.EditText[@resource-id="number"]';
const EXPIRY_FIELD = '//android.widget.EditText[@resource-id="expiry"]';
const SECURITY_CODE_FIELD = '//android.widget.EditText[@resource-id="verification_value"]';
const NAME_ON_CARD_FIELD = '//android.widget.EditText[@resource-id="name"]';
const NAME_ON_CARD_CLEAR_BUTTON = '//android.widget.Button[@text="Clear"]';
const PAY_NOW_BUTTON = '//*[@resource-id="checkout-pay-button"]';

// This UAT store gates its whole storefront behind a Shopify password page,
// which is what "Checkout" lands on the first time. Unlocking it and
// continuing on from there sometimes drops into an unrelated "Sign in /
// Continue with Shop" detour (confirmed via manual exploration — see
// appium-logs/screens/57-signin-source.xml and 58-after-continue-shop.png).
// The reliable path — also hinted at by wdio.conf.ts's "two checkout
// passes" comment — is to unlock the password, back out to My Cart, then
// re-open Checkout: the password cookie is set by then, so the second pass
// lands directly on the real checkout form.
export async function unlockStorePassword(password: string): Promise<void> {
  const passwordField = await $(STORE_PASSWORD_FIELD);
  await passwordField.waitForDisplayed({ timeout: 20000 });
  await passwordField.click();
  await passwordField.setValue(password);

  // Close the keyboard — it covers the Enter button otherwise.
  await driver.pressKeyCode(4);

  const enterButton = await $(STORE_PASSWORD_ENTER_BUTTON);
  await enterButton.waitForDisplayed({ timeout: 10000 });
  await enterButton.click();
}

export async function backToCart(): Promise<void> {
  await driver.pressKeyCode(4);

  const myCartHeading = await $('~My Cart');
  await myCartHeading.waitForDisplayed({ timeout: 15000 });
}

// Re-queries "Proceed to Checkout" fresh (matches shopping.ts's
// proceedToCheckout) rather than importing that helper, since by this point
// in the flow the cart's totals/button have already settled once and don't
// need the refresh-wait logic that helper adds for the quantity-change case.
export async function proceedToCheckoutAgain(): Promise<void> {
  const checkoutButton = await $(PROCEED_TO_CHECKOUT_BUTTON);
  await checkoutButton.waitForDisplayed({ timeout: 15000 });
  await checkoutButton.waitForEnabled({ timeout: 15000 });
  await checkoutButton.click();

  const checkoutHeading = await $('~Checkout');
  await checkoutHeading.waitForDisplayed({ timeout: 20000 });
}

// The checkout webview is one long scrollable page, and the fields below
// Card number (Expiration date, Security code, Name on card, the "Clear"
// button) can end up out of the accessibility tree entirely once the
// on-screen keyboard opens and shrinks the visible viewport — not just
// off-screen, genuinely not found. So every field lookup in this file scrolls
// itself into view immediately before interacting with it, reusing the same
// percentage-based swipe gesture navigation.ts uses for native screens,
// rather than relying on one scroll pass over the whole section up front.
async function scrollUntilDisplayed(selector: string, maxSwipes = 4): Promise<void> {
  for (let attempt = 0; attempt < maxSwipes && !(await waitDisplayed(selector, 1000)); attempt++) {
    await swipeUp();
  }
}

export async function scrollToPaymentSection(): Promise<void> {
  await scrollUntilDisplayed(CARD_NUMBER_FIELD, 6);
}

// These card fields live inside Shopify's tokenizing iframe, where a plain
// accessibility click doesn't always hand real keyboard focus to the input
// (observed live: setValue() intermittently fails with "Cannot set the
// element... Did you interact with the correct element?" right after a
// successful click). Re-scrolling the field into view, re-clicking, and
// giving focus a moment to settle before typing clears it up.
//
// Closing the keyboard afterwards matters more than it looks: swipeUp()
// (used by scrollUntilDisplayed) computes its gesture as a percentage of the
// *full* screen height, but once the keyboard is open it covers roughly the
// bottom half — so that swipe's start point lands on the keyboard instead of
// the webview and scrolls nothing, which is why the *next* field kept coming
// back "wasn't found" (not just off-screen, genuinely unreachable by swipe).
// Dismissing the keyboard after each field restores the full-height webview
// before we go looking for the next one.
//
// The dismiss is guarded by isKeyboardShown() because BACK is only "close
// the keyboard" while a keyboard is actually up — with none showing (e.g.
// the numeric CVV keypad can auto-dismiss on its own), BACK falls through to
// the webview and becomes real back-navigation, which was wiping out the
// rest of the checkout form (Name on card, Pay now — everything after it).
async function setTextWithRetry(selector: string, value: string, attempts = 3): Promise<void> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await scrollUntilDisplayed(selector, 2);
      const field = await $(selector);
      await field.click();
      await driver.pause(400);
      await field.setValue(value);
      if (await driver.isKeyboardShown()) {
        await driver.pressKeyCode(4);
      }
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export async function fillCreditCardDetails(cardNumber: string, expiry: string, securityCode: string): Promise<void> {
  const cardNumberField = await $(CARD_NUMBER_FIELD);
  await cardNumberField.waitForDisplayed({ timeout: 15000 });

  await setTextWithRetry(CARD_NUMBER_FIELD, cardNumber);
  await setTextWithRetry(EXPIRY_FIELD, expiry);
  await setTextWithRetry(SECURITY_CODE_FIELD, securityCode);
}

// "Name on card" comes pre-filled from the shipping address, with a "Clear"
// button next to it (confirmed via appium-logs/screens/63-scrolled.xml) —
// clear it first, then type the name fresh.
export async function replaceNameOnCard(name: string): Promise<void> {
  await scrollUntilDisplayed(NAME_ON_CARD_CLEAR_BUTTON, 2);
  if (await waitDisplayed(NAME_ON_CARD_CLEAR_BUTTON, 3000)) {
    const clearButton = await $(NAME_ON_CARD_CLEAR_BUTTON);
    await clearButton.click();
    // Clearing re-renders the field (it goes from pre-filled to empty) —
    // give that a moment to settle before looking for it again, or the
    // immediate next lookup can race the re-render and come back "not found".
    await driver.pause(500);
  }

  await setTextWithRetry(NAME_ON_CARD_FIELD, name);
}

export async function payNow(): Promise<void> {
  const payNowButton = await $(PAY_NOW_BUTTON);
  await payNowButton.waitForDisplayed({ timeout: 15000 });
  await payNowButton.waitForEnabled({ timeout: 15000 });
  await payNowButton.click();
}
