const INTERACTIVE_DESCENDANT_SELECTOR = [
  'a[href]',
  'button',
  'details',
  'input:not([type="hidden" i])',
  'select',
  'textarea',
  'summary',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false" i])',
  '[tabindex]:not([tabindex^="-"]):not([tabindex=""])',
  '[role~="button" i]',
  '[role~="checkbox" i]',
  '[role~="combobox" i]',
  '[role~="gridcell" i]',
  '[role~="link" i]',
  '[role~="listbox" i]',
  '[role~="menuitem" i]',
  '[role~="menuitemcheckbox" i]',
  '[role~="menuitemradio" i]',
  '[role~="option" i]',
  '[role~="radio" i]',
  '[role~="scrollbar" i]',
  '[role~="searchbox" i]',
  '[role~="slider" i]',
  '[role~="spinbutton" i]',
  '[role~="switch" i]',
  '[role~="tab" i]',
  '[role~="textbox" i]',
  '[role~="treeitem" i]',
].join(', ');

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

export function hasInteractiveDescendant(element: Element) {
  return Boolean(element.querySelector(INTERACTIVE_DESCENDANT_SELECTOR));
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
