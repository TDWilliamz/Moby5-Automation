// Resolves to true/false instead of throwing, so callers can poll for a
// condition (e.g. "did this tap actually navigate anywhere?") without a
// try/catch at every call site.
export async function waitDisplayed(selector: string, timeout: number): Promise<boolean> {
  try {
    await $(selector).waitForDisplayed({ timeout });
    return true;
  } catch {
    return false;
  }
}
