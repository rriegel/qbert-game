import Phaser from 'phaser';

/**
 * Minimal fake Phaser.Scene test double.
 *
 * This exists ONLY so that wiring — the glue where systems/entities talk to
 * Phaser (timers, tweens, graphics, text) — can be exercised in Vitest's node
 * environment, where a real Phaser scene needs a browser. Game rules stay in
 * src/rules, are pure and Phaser-free, and need no scene at all.
 *
 * Deliberate simplifications:
 *  - tweens run to completion synchronously (onUpdate with progress 1, then
 *    onComplete), so `enterFromTop` etc. finish during construction;
 *  - delayedCall() callbacks are recorded but NOT run; call flushDelayed();
 *  - time events are recorded on scene.time.events so tests can fire them
 *    directly (scene.time.events[0].callback());
 *  - graphics objects are Proxy auto-stubs: unknown methods return the stub and
 *    property reads/writes are stored, so entities can draw whatever they like.
 */

export interface FakeTimerEvent {
  callback: () => void;
  destroyed: boolean;
  [key: string]: unknown;
  delay: number;
  loop: boolean;
  reset: (config?: { delay?: number; loop?: boolean; callback?: () => void }) => void;
  destroy: () => void;
}

export interface FakeDelayedCall {
  delay: number;
  callback: () => void;
}

export interface FakeText {
  x: number;
  depth: number;
  alpha: number;
  destroyed: boolean;
  y: number;
  text: string;
  history: string[];
  style: unknown;
  setText: (value: string) => FakeText;
  setOrigin: (...args: unknown[]) => FakeText;
  setScrollFactor: (...args: unknown[]) => FakeText;
  setDepth: (value: number) => FakeText;
  setAlpha: (value: number) => FakeText;
  destroy: () => void;
  [key: string]: unknown;
}

export interface FakeGraphics {
  x: number;
  y: number;
  alpha: number;
  depth: number;
  destroyed: boolean;
  [key: string]: unknown;
}

export interface FakeTween {
  stop: () => void;
  destroy: () => void;
}

export interface FakeSceneOptions {
  now?: number;
}

export interface FakeSceneHandles {
  now: number;
  time: {
    events: FakeTimerEvent[];
    delayed: FakeDelayedCall[];
  };
  texts: FakeText[];
  graphics: FakeGraphics[];
  tweens: {
    add: (config: Record<string, unknown>) => FakeTween;
    addCounter: (config: Record<string, unknown>) => {
      getValue: () => unknown;
      stop: () => void;
      destroy: () => void;
    };
    killTweensOf: (target: unknown) => void;
  };
  scene: { start: () => void };
  add: {
    graphics: () => FakeGraphics;
    text: (x: number, y: number, text: string, style?: unknown) => FakeText;
  };
  input: { keyboard: { createCursorKeys: () => Record<string, unknown>; addKeys: () => Record<string, unknown> } };
  game: { loop: { delta: number } };
  /** Run every pending delayedCall callback and clear the queue. */
  flushDelayed: () => void;
  /** Set time.now and step it forward n frames of `delta` ms each. */
  advanceFrames: (frames: number, delta?: number) => void;
}

function createGraphics(): FakeGraphics {
  const target: FakeGraphics = { x: 0, y: 0, alpha: 1, depth: 0, destroyed: false };
  const proxy = new Proxy(target, {
    get(obj, prop: string | symbol) {
      if (prop in obj) return obj[prop as string];
      if (prop === 'then') return undefined; // keep the proxy thenable-safe
      if (prop === 'setDepth') {
        // Real method: tests assert the depth that entities/layers request.
        const setDepth = (value: number): FakeGraphics => {
          target.depth = value;
          return proxy;
        };
        obj[prop as string] = setDepth;
        return setDepth;
      }
      if (prop === 'destroy') {
        // Real method: tests assert that an object left the display list.
        const destroy = (): FakeGraphics => {
          target.destroyed = true;
          return proxy;
        };
        obj[prop as string] = destroy;
        return destroy;
      }
      if (prop === 'setPosition') {
        // Real method: tests assert where an entity was placed.
        const setPosition = (x: number, y: number): FakeGraphics => {
          target.x = x;
          target.y = y;
          return proxy;
        };
        obj[prop as string] = setPosition;
        return setPosition;
      }
      const fn = (): FakeGraphics => proxy;
      obj[prop as string] = fn;
      return fn;
    },
    set(obj, prop: string | symbol, value) {
      obj[prop as string] = value as never;
      return true;
    }
  });
  return proxy;
}

function createText(sceneTexts: FakeText[], x: number, y: number, text: string, style?: unknown): FakeText {
  const stub: FakeText = {
    x,
    y,
    text,
    history: [text],
    style,
    setText(value: string) {
      stub.text = value;
      stub.history.push(value);
      return stub;
    },
    setOrigin(...args: unknown[]) {
      stub['origin'] = args;
      return stub;
    },
    setScrollFactor(...args: unknown[]) {
      stub['scrollFactor'] = args;
      return stub;
    },
    setDepth(value: number) {
      stub.depth = value;
      return stub;
    },
    setAlpha(value: number) {
      stub.alpha = value;
      return stub;
    },
    destroy() {
      stub.destroyed = true;
    },
    depth: 0,
    alpha: 1,
    destroyed: false
  };
  sceneTexts.push(stub);
  return stub;
}

/**
 * Build a fake Phaser scene plus the handles tests use to drive it.
 * The returned object is a plain record cast once to Phaser.Scene.
 */
export function createFakeScene(options: FakeSceneOptions = {}): FakeScene {
  const timeEvents: FakeTimerEvent[] = [];
  const delayed: FakeDelayedCall[] = [];
  const texts: FakeText[] = [];
  const graphics: FakeGraphics[] = [];

  const time = {
    now: options.now ?? 0,
    events: timeEvents,
    delayed,
    addEvent(config: { delay?: number; loop?: boolean; callback?: () => void }): FakeTimerEvent {
      const event: FakeTimerEvent = {
        callback: config.callback ?? (() => {}),
        delay: config.delay ?? 0,
        loop: config.loop ?? false,
        reset(next: { delay?: number; loop?: boolean; callback?: () => void } = {}) {
          if (next.delay !== undefined) event.delay = next.delay;
          if (next.loop !== undefined) event.loop = next.loop;
          if (next.callback !== undefined) event.callback = next.callback;
        },
        destroy() {
          event.destroyed = true;
        },
        destroyed: false
      };
      timeEvents.push(event);
      return event;
    },
    delayedCall(ms: number, callback: () => void): FakeDelayedCall {
      const pending: FakeDelayedCall = { delay: ms, callback };
      delayed.push(pending);
      return pending;
    }
  };

  const tweens = {
    add(config: Record<string, unknown>): FakeTween {
      const onUpdate = config.onUpdate as ((tween: { progress: number }) => void) | undefined;
      const onComplete = config.onComplete as (() => void) | undefined;
      if (onUpdate) onUpdate({ progress: 1 });
      if (onComplete) onComplete();
      return { stop() {}, destroy() {} };
    },
    addCounter(config: Record<string, unknown>): {
      getValue: () => unknown;
      stop: () => void;
      destroy: () => void;
    } {
      const onUpdate = config.onUpdate as ((counter: { getValue: () => unknown }) => void) | undefined;
      const onComplete = config.onComplete as (() => void) | undefined;
      const counter = {
        getValue: () => config.to,
        stop() {},
        destroy() {}
      };
      if (onUpdate) onUpdate(counter);
      if (onComplete) onComplete();
      return counter;
    },
    killTweensOf() {
      // Recorded no-op: nothing in the fake owns live tweens to kill.
    }
  };

  const add = {
    graphics(): FakeGraphics {
      const g = createGraphics();
      graphics.push(g);
      return g;
    },
    text(x: number, y: number, text: string, style?: unknown): FakeText {
      return createText(texts, x, y, text, style);
    }
  };

  const input = {
    keyboard: {
      createCursorKeys: (): Record<string, unknown> => ({}),
      addKeys: (): Record<string, unknown> => ({})
    }
  };

  const fake = {
    time,
    tweens,
    add,
    input,
    game: { loop: { delta: 16 } },
    scene: { start() {} },
    texts,
    graphics,
    flushDelayed(): void {
      const pending = delayed.splice(0, delayed.length);
      for (const call of pending) call.callback();
    },
    advanceFrames(frames: number, delta: number = 16): void {
      for (let i = 0; i < frames; i++) time.now += delta;
    }
  };

  return fake as unknown as Phaser.Scene & FakeSceneHandles;
}

/**
 * Hold the next tween open: `tweens.add` records the config and returns a
 * no-op handle without running onUpdate/onComplete, so an entry animation can
 * be stepped by hand. `release()` fires its completion and restores normal
 * (synchronous) tween behaviour.
 */
export function holdNextTween(scene: FakeScene): {
  taken: () => Record<string, unknown> | undefined;
  release: () => void;
} {
  const tweens = scene.tweens as unknown as {
    add: (config: Record<string, unknown>) => FakeTween;
  };
  const realAdd = tweens.add;
  let held: Record<string, unknown> | undefined;
  tweens.add = (config) => {
    held = config;
    return { stop() {}, destroy() {} };
  };
  return {
    taken: () => held,
    release: () => {
      const config = held;
      held = undefined;
      tweens.add = realAdd;
      (config?.onComplete as (() => void) | undefined)?.();
    }
  };
}

export type FakeScene = Phaser.Scene & FakeSceneHandles;
