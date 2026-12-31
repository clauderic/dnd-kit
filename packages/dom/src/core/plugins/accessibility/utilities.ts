export function isFocusable(element: Element) {
  const tagName = element.tagName.toLowerCase();

  return ['input', 'select', 'textarea', 'a', 'button'].includes(tagName);
}

export function implicitRole(element: Element) {
  const tagName = element.tagName.toLowerCase();

  if (tagName === 'button') return 'button';
  if (tagName === 'a' && element.hasAttribute('href')) return 'link';

  return null;
}

export function supportsPressedState(
  element: Element,
  fallbackRole = 'button'
) {
  return (
    (element.getAttribute('role') ?? implicitRole(element) ?? fallbackRole) ===
    'button'
  );
}
