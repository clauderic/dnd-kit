import {describe, expect, it} from 'bun:test';

import {Scheduler} from '../src/utilities/scheduling/scheduler.ts';

describe('Scheduler', () => {
  it('resolves when the scheduler runs the task synchronously', async () => {
    const scheduler = new Scheduler((flush) => flush());
    const calls: string[] = [];
    const completion = scheduler.schedule(() => calls.push('task'));

    expect(calls).toEqual(['task']);
    completion.then(() => calls.push('resolved'));
    await Promise.resolve();
    expect(calls).toEqual(['task', 'resolved']);
  });

  it('settles the whole frame when a different task throws', async () => {
    const frames: (() => void)[] = [];
    const scheduler = new Scheduler((flush) => frames.push(flush));
    const calls: string[] = [];
    const error = new Error('pointer move');
    const move = () => {
      calls.push('move');
      scheduler.schedule(() => calls.push('next'));
      throw error;
    };
    const scroll = () => calls.push('scroll');
    const completions = [move, move, scroll, scroll].map((task) =>
      scheduler.schedule(task)
    );

    expect(frames.shift()!).toThrow(error);
    expect(calls).toEqual(['move', 'scroll']);
    await Promise.all(completions);
    expect(frames).toHaveLength(1);
    frames.shift()!();
    expect(calls).toEqual(['move', 'scroll', 'next']);
  });

  it('deduplicates tasks and keeps reentrant work in the next batch', async () => {
    const frames: (() => void)[] = [];
    const scheduler = new Scheduler((flush) => frames.push(flush));
    const calls: string[] = [];
    const task = () => {
      calls.push('task');
      scheduler
        .schedule(() => calls.push('next'))
        .then(() => calls.push('next resolved'));
    };

    const first = scheduler.schedule(task);
    const duplicate = scheduler.schedule(task);
    expect(frames).toHaveLength(1);
    frames.shift()!();
    await Promise.all([first, duplicate]);
    expect(calls).toEqual(['task']);

    frames.shift()!();
    await Promise.resolve();
    expect(calls).toEqual(['task', 'next', 'next resolved']);
  });
});
