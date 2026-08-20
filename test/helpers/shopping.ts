import { waitDisplayed } from './wait';

// The home page's search icon has no content-desc or resource-id (confirmed
// via page-source dumps on both emulator and a physical device) — it's
// reliably the first android.widget.ImageView in document order, before any
// product thumbnail or bottom-nav icon, so we anchor on that structural
// position instead of a brittle pixel-bounds xpath (which broke across
// devices — see appium-logs/diag-search-icon-missing.*).
const SEARCH_ICON = '(//android.widget.ImageView)[1]';
const SEARCH_INPUT = '//android.widget.EditText';
const ADD_TO_CART_BUTTON = '//*[contains(@content-desc, "Add to Cart")]';
const PROCEED_TO_CHECKOUT_BUTTON = '//android.widget.Button[contains(@content-desc, "Proceed to Checkout")]';

// Taps the home page's search icon and types the query. Assumes the app is
// already on the home page.
export async function searchForProduct(query: string): Promise<void> {
  const searchIcon = await $(SEARCH_ICON);
  await searchIcon.waitForDisplayed({ timeout: 10000 });
  await searchIcon.click();

  const searchInput = await $(SEARCH_INPUT);
  await searchInput.waitForDisplayed({ timeout: 10000 });
  await searchInput.click();
  await searchInput.setValue(query);
}

// Taps "Add to Cart" on the currently open product, then opens the cart via
// the success toast's "View Cart" action. The toast is a transient overlay
// that isn't captured in static page-source dumps, so its exact action label
// couldn't be confirmed offline; if it isn't found in time this falls back
// to the bottom "Cart" tab, which lands on the same My Cart page.
export async function addToCartAndOpenCart(): Promise<void> {
  const addToCartButton = await $(ADD_TO_CART_BUTTON);
  await addToCartButton.click();

  const viewCartCandidates = ['~View Cart', '//*[contains(@content-desc, "View Cart")]'];
  let openedFromToast = false;
  for (const selector of viewCartCandidates) {
    if (await waitDisplayed(selector, 6000)) {
      await $(selector).click();
      openedFromToast = true;
      break;
    }
  }

  if (!openedFromToast) {
    const cartTab = await $('~Cart');
    await cartTab.click();
  }

  const myCartHeading = await $('~My Cart');
  await myCartHeading.waitForDisplayed({ timeout: 15000 });
}

// Taps the cart item's "+" stepper `times` times, waiting after each tap for
// the item's own content-desc to report the new quantity — its content-desc
// is "<name>\n<variant>\n<qty>\n<price>" — before tapping again. The +/-
// controls have no content-desc of their own, so the "+" is located
// structurally as the second android.view.View child inside the product's
// labeled row (the first is "-"; the row also has two ImageViews — a
// thumbnail and a remove icon — which this xpath skips since they're a
// different class).
//
// A single tap occasionally doesn't register (observed live: the cart's
// quantity/total re-render briefly locks out taps while it animates), so
// each increment retries the tap a few times rather than trusting the first
// click to have landed.
export async function increaseCartItemQuantity(productContentDesc: string, times: number): Promise<void> {
  const itemRow = `//android.view.View[contains(@content-desc, "${productContentDesc}")]`;
  const plusButton = `${itemRow}/android.view.View[2]`;

  for (let tap = 1; tap <= times; tap++) {
    const expectedQuantity = 1 + tap;
    const updatedRowSelector = `${itemRow}[contains(@content-desc, "\n${expectedQuantity}\n")]`;

    let updated = false;
    for (let attempt = 0; attempt < 3 && !updated; attempt++) {
      const button = await $(plusButton);
      await button.waitForDisplayed({ timeout: 10000 });
      await button.click();
      updated = await waitDisplayed(updatedRowSelector, 5000);
    }
    if (!updated) {
      throw new Error(`Cart quantity did not reach ${expectedQuantity} after tapping "+"`);
    }
  }
}

// The cart total recalculates after each quantity change, and the "Proceed
// to Checkout" button is torn down and re-rendered while that happens.
// Re-querying it fresh (rather than reusing a reference obtained earlier)
// and waiting for it to be both displayed and enabled avoids tapping it
// mid-refresh.
export async function proceedToCheckout(): Promise<void> {
  const checkoutButton = await $(PROCEED_TO_CHECKOUT_BUTTON);
  await checkoutButton.waitForDisplayed({ timeout: 15000 });
  await checkoutButton.waitForEnabled({ timeout: 15000 });
  await checkoutButton.click();
}
