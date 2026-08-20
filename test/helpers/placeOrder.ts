import { skipOnboardingToHome } from './onboarding';
import { loginFromHome } from './auth';
import { searchForProduct, addToCartAndOpenCart, increaseCartItemQuantity, proceedToCheckout } from './shopping';

// Override with real env vars for CI; these defaults match the shared UAT test account.
export const TEST_EMAIL = process.env.TEST_USER_EMAIL || 'williamsthilina@gmail.com';
export const TEST_PASSWORD = process.env.TEST_USER_PASSWORD || 'Test@123';

export const SEARCH_QUERY = 'cerave hydrating cleanser 473ml';
export const PRODUCT_NAME = 'Cerave Hydrating Cleanser 473ml';
export const QUANTITY_TAPS = 2;
const ADD_TO_CART_BUTTON = '//*[contains(@content-desc, "Add to Cart")]';

// Runs the full place-order journey (onboarding -> login -> search -> add to
// cart -> quantity bump -> Proceed to Checkout), asserting each landmark
// state along the way, and leaves the app on the Shopify checkout webview.
// Shared by android.place-order.test.ts and
// android.place-orderConfirmation.test.ts so the journey lives in one place
// instead of being duplicated across spec files.
export async function placeOrderReachingCheckout(): Promise<void> {
  await skipOnboardingToHome();

  const homeTab = await $('~Home');
  await expect(homeTab).toBeDisplayed();

  await loginFromHome(TEST_EMAIL, TEST_PASSWORD);
  await expect(homeTab).toBeDisplayed();

  await searchForProduct(SEARCH_QUERY);

  const productResult = await $(`//*[contains(@content-desc, "${PRODUCT_NAME}")]`);
  // Search hits a live backend and can occasionally lag.
  await productResult.waitForDisplayed({ timeout: 20000 });
  await expect(productResult).toBeDisplayed();
  await productResult.click();

  const addToCartButton = await $(ADD_TO_CART_BUTTON);
  await addToCartButton.waitForDisplayed({ timeout: 20000 });
  await expect(addToCartButton).toBeDisplayed();

  await addToCartAndOpenCart();

  const myCartHeading = await $('~My Cart');
  await expect(myCartHeading).toBeDisplayed();

  await increaseCartItemQuantity(PRODUCT_NAME, QUANTITY_TAPS);

  const finalQuantity = 1 + QUANTITY_TAPS;
  const updatedCartItem = await $(
    `//android.view.View[contains(@content-desc, "${PRODUCT_NAME}")][contains(@content-desc, "\n${finalQuantity}\n")]`
  );
  await expect(updatedCartItem).toBeDisplayed();

  await proceedToCheckout();

  const checkoutHeading = await $('~Checkout');
  await checkoutHeading.waitForDisplayed({ timeout: 20000 });
  await expect(checkoutHeading).toBeDisplayed();

  const checkoutWebView = await $('//android.webkit.WebView');
  await checkoutWebView.waitForDisplayed({ timeout: 30000 });
  await expect(checkoutWebView).toBeDisplayed();
}
