import { waitDisplayed } from './wait';

// Presses the Android back key until the given selector is visible, instead
// of hardcoding a number of back presses — the number of screens on the
// back stack isn't always consistent (transient keyboard/dialog state).
export async function backUntilVisible(selector: string, maxAttempts = 6): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (await waitDisplayed(selector, 1000)) return;
    await driver.pressKeyCode(4);
    await driver.pause(500);
  }
  throw new Error(`"${selector}" not visible after pressing back ${maxAttempts} times`);
}

// A plain touch swipe (not an Appium mobile: gesture) so it works the same
// whether the content underneath is native Flutter or a WebView. Percentage-
// based so it works across different screen resolutions (confirmed on both
// a 1080x2340 emulator and a 720x1600 physical device) — fixed pixel
// coordinates from one device land off-screen or in the wrong place on another.
export async function swipeUp(): Promise<void> {
  const { width, height } = await driver.getWindowSize();
  await driver
    .action('pointer', { parameters: { pointerType: 'touch' } })
    .move({ x: Math.round(width * 0.5), y: Math.round(height * 0.77) })
    .down()
    .move({ duration: 300, x: Math.round(width * 0.5), y: Math.round(height * 0.34) })
    .up()
    .perform();
}
