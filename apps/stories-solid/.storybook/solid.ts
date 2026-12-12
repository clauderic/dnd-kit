import {render, type JSX} from '@solidjs/web';
import type {Component} from 'solid-js';
import type {
  ComponentAnnotations,
  ProjectAnnotations,
  StoryAnnotations,
  WebRenderer,
} from 'storybook/internal/types';

interface SolidRenderer extends WebRenderer {
  component: Component;
  storyResult: JSX.Element;
}

export type Meta = ComponentAnnotations<SolidRenderer>;
export type StoryObj = StoryAnnotations<SolidRenderer>;

// Use Storybook 9's HTML framework, but give every story a Solid owner.
// Storybook calls the returned disposer when it tears down the canvas.
export const renderToCanvas: ProjectAnnotations<SolidRenderer>['renderToCanvas'] =
  ({storyFn, showMain}, canvas) => {
    showMain();
    return render(storyFn, canvas);
  };
