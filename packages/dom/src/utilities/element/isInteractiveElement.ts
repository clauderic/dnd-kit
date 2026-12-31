const interactiveSelector = `
  input:not([disabled]):not([type="hidden"]),
  select:not([disabled]),
  textarea:not([disabled]),
  button:not([disabled]),
  a[href],
  [contenteditable]:not([contenteditable="false"])
`;

export function isInteractiveElement(element: Element): boolean {
  return Boolean(getInteractiveElement(element));
}

export function getInteractiveElement(element: Element): Element | null {
  return element.closest(interactiveSelector);
}

export function hasNestedInteractiveElement(element: Element): boolean {
  return Boolean(element.querySelector(interactiveSelector));
}
