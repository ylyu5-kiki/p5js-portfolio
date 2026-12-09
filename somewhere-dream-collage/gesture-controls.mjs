// Resolve every ordinary button automatically, including controls added after startup.
// Fragment cards keep their separate pinch-and-drag behavior.
export function isGestureControl(button) {
  if (!button || button.disabled || button.hidden || button.dataset.assetId !== undefined) return false;
  if (button.closest('[hidden], [inert]') || !button.getClientRects().length) return false;
  const style = button.ownerDocument.defaultView.getComputedStyle(button);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.visibility !== 'collapse' && style.pointerEvents !== 'none';
}

export function gestureControlFromElement(element) {
  const button = element?.closest('button');
  return isGestureControl(button) ? button : null;
}

export function activateGestureControl(button) {
  // Recheck eligibility at activation: a preceding action may have hidden or locked this control.
  if (!isGestureControl(button)) return false;
  button.click();
  return true;
}
