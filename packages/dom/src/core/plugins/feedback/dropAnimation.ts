import {
  DOMRectangle,
  getComputedStyles,
  getFinalKeyframe,
  getWindow,
  parseTranslate,
  prefersReducedMotion,
  showPopover,
  type Styles,
} from '@dnd-kit/dom/utilities';
import {Rectangle, type Coordinates, type Alignment} from '@dnd-kit/geometry';

import type {Draggable} from '../../entities/index.ts';
import {CSS_PREFIX, DROPPING_ATTRIBUTE} from './constants.ts';
import {isSameFrame} from './utilities.ts';

export interface DropAnimationOptions {
  /** Duration in milliseconds. @default 250 */
  duration?: number;
  /** CSS easing function. @default 'ease' */
  easing?: string;
}

export type DropAnimationFunction = (context: {
  source: Draggable;
  element: Element;
  feedbackElement: Element;
  placeholder: Element | null | undefined;
  translate: Coordinates;
  moved: boolean;
}) => Promise<void> | void;

export type DropAnimation = DropAnimationOptions | DropAnimationFunction;

const DEFAULT_DURATION = 250;
const DEFAULT_EASING = 'ease';

export interface DropAnimationContext {
  source: Draggable;
  element: Element;
  feedbackElement: Element;
  placeholder: Element | null | undefined;
  translate: Coordinates;
  moved: boolean;
  transition: string;
  alignment: Alignment | undefined;
  styles: Styles;
  animation: DropAnimation | undefined;
  onAnimation(animation: Animation): void;
  getElementMutationObserver: () => MutationObserver | undefined;
}

export function runDropAnimation(
  ctx: DropAnimationContext
): Promise<unknown> | void {
  const {animation} = ctx;

  if (typeof animation === 'function') {
    return animation({
      source: ctx.source,
      element: ctx.element,
      feedbackElement: ctx.feedbackElement,
      placeholder: ctx.placeholder,
      translate: ctx.translate,
      moved: ctx.moved,
    });
  }

  // A drop handler may unmount the source. Animating its detached feedback
  // would leave an orphaned placeholder affecting layout until the animation ends.
  if (!ctx.feedbackElement.isConnected) return;

  showPopover(ctx.feedbackElement);

  const [, runningAnimation] =
    getFinalKeyframe(
      ctx.feedbackElement,
      (keyframe) => 'translate' in keyframe
    ) ?? [];

  // DOMRectangle projects running transitions to their endpoint. Measure the
  // same interpolated frame as the computed translate used to start the drop.
  runningAnimation?.pause();
  const finished = animateToPlaceholder(ctx, animation);
  if (!runningAnimation) return finished;
  return finished.finally(() => runningAnimation.finish());
}

// A synchronous measurement or animation error must also release the paused
// transition, so report it through the same promise as an animation rejection.
async function animateToPlaceholder(
  ctx: DropAnimationContext,
  {
    duration = DEFAULT_DURATION,
    easing = DEFAULT_EASING,
  }: DropAnimationOptions = {}
) {
  const target = ctx.placeholder ?? ctx.element;
  const options = {
    frameTransform: isSameFrame(ctx.feedbackElement, target) ? null : undefined,
  };
  const current = new DOMRectangle(ctx.feedbackElement, options);
  const currentTranslate =
    parseTranslate(getComputedStyles(ctx.feedbackElement).translate) ??
    ctx.translate;
  const final = new DOMRectangle(target, options);
  const delta = Rectangle.delta(current, final, ctx.alignment);
  const finalTranslate = {
    x: currentTranslate.x - delta.x,
    y: currentTranslate.y - delta.y,
  };
  const keyframes: PropertyIndexedKeyframes = {
    translate: [
      `${currentTranslate.x}px ${currentTranslate.y}px 0`,
      `${finalTranslate.x}px ${finalTranslate.y}px 0`,
    ],
  };
  function resize(axis: 'Height' | 'Width', from: number, to: number) {
    if (Math.round(from) === Math.round(to)) return;
    const values = [`${from}px`, `${to}px`];
    keyframes[`min${axis}`] = values;
    keyframes[`max${axis}`] = values;
  }
  resize('Height', current.intrinsicHeight, final.intrinsicHeight);
  resize('Width', current.intrinsicWidth, final.intrinsicWidth);

  ctx.styles.set({transition: ctx.transition}, CSS_PREFIX);
  ctx.feedbackElement.setAttribute(DROPPING_ATTRIBUTE, '');
  ctx.getElementMutationObserver()?.takeRecords();

  const animation = ctx.feedbackElement.animate(keyframes, {
    duration: prefersReducedMotion(getWindow(ctx.feedbackElement))
      ? 0
      : ctx.moved || ctx.feedbackElement !== ctx.element
        ? duration
        : 0,
    easing,
  });
  ctx.onAnimation(animation);
  return animation.finished;
}
