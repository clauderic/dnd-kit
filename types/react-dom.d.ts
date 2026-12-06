import 'react-dom';

declare module 'react-dom' {
  // `flushSync` is exported since react-dom@16, but is missing from @types/react-dom@16
  export function flushSync<R>(callback: () => R): R;
}
