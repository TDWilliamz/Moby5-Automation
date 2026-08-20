import { placeOrderReachingCheckout } from '../helpers/placeOrder';

describe('Place order', () => {
  it('searches for a product, adds it to cart, updates the quantity, and reaches checkout', async () => {
    await placeOrderReachingCheckout();
  });
});
