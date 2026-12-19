export function isFocusable(element: Element) {
  const tagName = element.tagName.toLowerCase();

  if (tagName === 'a') return element.hasAttribute('href');

  return ['input', 'select', 'textarea', 'button'].includes(tagName);
}

export function implicitRole(element: Element) {
  const tagName = element.tagName.toLowerCase();

  if (tagName === 'button') return 'button';
  if (tagName === 'a' && element.hasAttribute('href')) return 'link';

  return null;
}

/**
 * The plugin sets `role="button"` on activators without a role, so a missing
 * role is treated as a button.
 */
export function supportsPressedState(element: Element) {
  return (
    (element.getAttribute('role') ?? implicitRole(element) ?? 'button') ===
    'button'
  );
}
