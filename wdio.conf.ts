import fs from 'node:fs';
import path from 'node:path';

const APP_PACKAGE = 'com.Digital400.digital400appuatmyshopifycom';
const APP_ACTIVITY = 'com.digital400.shopify_mobile_app.MainActivity';
const APPS_DIR = path.resolve(process.cwd(), 'apps');

// Drop a new .apk into apps/ and it's picked up automatically (newest file wins).
// Set APK_PATH to point at a specific file instead, e.g. for CI.
function resolveApkPath(): string {
  if (process.env.APK_PATH) {
    return path.resolve(process.cwd(), process.env.APK_PATH);
  }

  const apks = fs
    .readdirSync(APPS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.apk'))
    .map((f) => {
      const fullPath = path.join(APPS_DIR, f);
      return { fullPath, mtime: fs.statSync(fullPath).mtimeMs };
    })
    .sort((a, b) => b.mtime - a.mtime);

  if (apks.length === 0) {
    throw new Error(`No .apk found in ${APPS_DIR} — add one before running tests.`);
  }

  return apks[0].fullPath;
}

const APK_PATH = resolveApkPath();

export const config: WebdriverIO.Config = {
  runner: 'local',

  specs: ['./test/specs/**/*.ts'],
  maxInstances: 1,

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': 'Android',
      'appium:app': APK_PATH,
      'appium:appPackage': APP_PACKAGE,
      'appium:appActivity': APP_ACTIVITY,
      'appium:autoGrantPermissions': true,
      // Leave the app open on the device/emulator when a test finishes,
      // instead of Appium force-stopping it — useful for looking at the
      // final screen a test left behind. (With noReset left at its default
      // of false, it's dontStopAppOnReset — not shouldTerminateApp — that
      // controls this; see appium-uiautomator2-driver's teardown logic.)
      'appium:dontStopAppOnReset': true,
    },
  ],

  logLevel: 'info',
  bail: 0,

  // The place-order spec hits a live backend (real Shopify checkout) with
  // genuinely variable response times — a rerun on transient network
  // slowness is standard practice for E2E tests against live services,
  // not a mask over a logic bug.
  specFileRetries: 1,

  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,

  // Starts and stops the Appium server for you around the test run.
  // Uses the "appium" binary already installed globally on this machine.
  services: [['appium', { command: 'appium', logPath: './appium-logs' }]],
  port: 4723,

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    // The place-order flow (login, search, cart, two checkout passes,
    // payment) is a long real end-to-end journey against a live backend,
    // with noticeably variable network latency — 60s isn't enough.
    timeout: 240000,
  },

  reporters: [
    'spec',
    [
      'allure',
      {
        outputDir: 'allure-results',
        disableWebdriverStepsReporting: false,
        disableWebdriverScreenshotsReporting: false,
      },
    ],
  ],
};
