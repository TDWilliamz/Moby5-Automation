import { placeOrderReachingCheckout, TEST_EMAIL } from '../helpers/placeOrder';
import {
  unlockStorePassword,
  backToCart,
  proceedToCheckoutAgain,
  scrollToPaymentSection,
  fillCreditCardDetails,
  replaceNameOnCard,
  payNow,
} from '../helpers/checkout';

// Shopify's Bogus Gateway test values for this UAT store (see the "Testing
// instruction" panel rendered on the real checkout form): card number "1"
// simulates an approved transaction, any future expiry and any 3-digit CVV
// are accepted.
const STORE_PASSWORD = process.env.STORE_PASSWORD || 'Test123';
const CARD_NUMBER = '1';
const CARD_EXPIRY = '02/29';
const CARD_SECURITY_CODE = '567';
const CARD_HOLDER_NAME = 'Thilina Williams';

describe('Place order confirmation', () => {
  it('unlocks the store, completes checkout, and pays with a test card', async () => {
    // 1. Continue from the place-order flow up to the Shopify checkout webview
    await placeOrderReachingCheckout();

    // 2. Enter the storefront password gate
    const passwordField = await $('//*[@resource-id="password"]');
    await expect(passwordField).toBeDisplayed();
    await unlockStorePassword(STORE_PASSWORD);
    await passwordField.waitForDisplayed({ timeout: 15000, reverse: true });

    // 3. Back out to My Cart — the storefront password is now unlocked for this session
    await backToCart();
    const myCartHeading = await $('~My Cart');
    await expect(myCartHeading).toBeDisplayed();

    // 4. Proceed to checkout again — this time it lands on the real checkout form
    await proceedToCheckoutAgain();

    // 5. Verify the checkout email, then hold for the payment section to finish rendering
    const emailText = await $(`//*[@text="${TEST_EMAIL}"]`);
    await emailText.waitForDisplayed({ timeout: 20000 });
    await expect(emailText).toBeDisplayed();

    // Payment iframe fields render asynchronously after the rest of the page —
    // a fixed hold here is more reliable than polling for a specific element.
    await driver.pause(10000);

    // 6. Scroll to the Payment / Credit card section and verify the fields are there
    await scrollToPaymentSection();

    // Class-qualified: each resource-id below is shared by a non-editable
    // "Field container for: ..." wrapper div and the real EditText nested
    // inside it (see checkout.ts for the full explanation).
    const cardNumberField = await $('//android.widget.EditText[@resource-id="number"]');
    const expiryField = await $('//android.widget.EditText[@resource-id="expiry"]');
    const securityCodeField = await $('//android.widget.EditText[@resource-id="verification_value"]');
    await expect(cardNumberField).toBeDisplayed();
    await expect(expiryField).toBeDisplayed();
    await expect(securityCodeField).toBeDisplayed();

    // 7. Enter card details
    await fillCreditCardDetails(CARD_NUMBER, CARD_EXPIRY, CARD_SECURITY_CODE);
    // Expiry/security code render through an input mask that can reformat the
    // text (e.g. "0229" -> "02 / 29"), so only the un-formatted card number
    // is safe to assert on exactly.
    await expect(cardNumberField).toHaveText(CARD_NUMBER);

    // 8. Clear the pre-filled name on card, then enter it fresh
    await replaceNameOnCard(CARD_HOLDER_NAME);
    const nameField = await $('//android.widget.EditText[@resource-id="name"]');
    await expect(nameField).toHaveText(CARD_HOLDER_NAME);

    // 9. Pay now
    const payNowButton = await $('//*[@resource-id="checkout-pay-button"]');
    await expect(payNowButton).toBeDisplayed();
    await expect(payNowButton).toBeEnabled();
    await payNow();

    // A successful test payment redirects the app out of the checkout webview
    // and back to its native Home screen (confirmed via manual exploration —
    // see appium-logs/screens/65-after-pay.xml).
    const homeTab = await $('~Home');
    await homeTab.waitForDisplayed({ timeout: 60000 });
    await expect(homeTab).toBeDisplayed();
  });
});
