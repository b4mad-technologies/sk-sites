import { expect, test, vi } from 'vitest';
import { localTarget, watch } from './local';
import type { connect, SpellkaveSession } from '@spellkave/world-client';

const target = { url: 'http://127.0.0.1:46221', db: 'atlas-preview' };
test('accepts only explicit loopback development targets', () => {
  expect(localTarget(target.url, target.db)).toEqual(target);
  for (const url of [
    'https://example.test',
    'http://127.0.0.1:65536',
    target.url + '/path',
    target.url + '@example.test',
  ]) {
    expect(localTarget(url, target.db)).toBeUndefined();
  }
  expect(localTarget(target.url, '')).toBeUndefined();
});

test('updates visible rows and clears a disconnected world', async () => {
  const receive = vi.fn();
  const disconnect = vi.fn();
  let actors: unknown[] = [{ actorId: 1, name: 'Visitor', currentBody: 1 }];
  const empty = { iter: () => [] };
  const db = {
    actor: { iter: () => actors },
    entity: empty,
    actorSpatialLocation: empty,
    placeGraphDefinition: empty,
    placeNode: empty,
    placeEdge: empty,
    objectState: empty,
    worldTime: empty,
  };
  let update = () => {},
    lost = () => {};
  const open: typeof connect = async (options, hooks) => {
    expect(options.token).toBeNull();
    update = () => hooks?.onUpdate?.();
    lost = () => hooks?.onDisconnect?.(undefined);
    return {
      disconnect,
      conn: { db },
      ready: Promise.resolve(),
    } as unknown as SpellkaveSession;
  };
  const stop = watch(target, receive, open);
  await vi.waitFor(() => expect(receive.mock.lastCall?.[0]?.actors).toHaveLength(1));
  actors = [];
  update();
  await Promise.resolve();
  expect(receive.mock.lastCall?.[0].actors).toHaveLength(0);
  lost();
  update();
  stop();
  await Promise.resolve();
  expect(receive).toHaveBeenLastCalledWith(null);
  expect(disconnect).toHaveBeenCalledTimes(1);
});

test('closes a session arriving after cancellation', async () => {
  const receive = vi.fn(),
    disconnect = vi.fn();
  const stop = watch(target, receive, async () => ({ disconnect }) as unknown as SpellkaveSession);
  stop();
  await Promise.resolve();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(receive).not.toHaveBeenCalled();
});
