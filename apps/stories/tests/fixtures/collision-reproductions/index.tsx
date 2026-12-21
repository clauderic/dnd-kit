/// <reference types="vite/client" />
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {CollisionReproductions} from './CollisionReproductions.tsx';
import {NestedReproductions} from './NestedReproductions.tsx';
import styles from './NestedReproductions.module.css?inline';

const fixtures = {
  kanban: <CollisionReproductions />,
  'sortable-kanban': <CollisionReproductions itemTargets />,
  'vertical-reversal': <CollisionReproductions vertical />,
  'stationary-scroll': <CollisionReproductions scrolling />,
  'puck-nested-grid': <NestedReproductions scenario="puck-grid" />,
  'nested-lists-root-transfer': <NestedReproductions scenario="nested-lists" />,
  'variable-size-nested-grid': <NestedReproductions scenario="variable-size" />,
  'own-descendant-exclusion': <NestedReproductions scenario="own-descendant" />,
};

export type CollisionFixture = keyof typeof fixtures;

declare global {
  interface Window {
    mountCollisionFixture(name: CollisionFixture): void;
  }
}

window.mountCollisionFixture = (name) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <style>{styles}</style>
      {fixtures[name]}
    </StrictMode>
  );
};
