/** Move an element next to a target without resetting its DOM state when possible. */
export function moveElement(
  element: Element,
  position: 'before' | 'after',
  target: Element
) {
  const parent = target.parentNode;
  const after = position === 'after';

  // moveBefore requires a shared root, including across shadow boundaries.
  if (
    parent &&
    'moveBefore' in parent &&
    typeof parent.moveBefore === 'function' &&
    element.getRootNode({composed: true}) ===
      parent.getRootNode({composed: true})
  ) {
    parent.moveBefore(element, after ? target.nextSibling : target);
  } else {
    target.insertAdjacentElement(after ? 'afterend' : 'beforebegin', element);
  }
}
