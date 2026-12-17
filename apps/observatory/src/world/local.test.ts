import { expect, test, vi } from 'vitest';
import { observerTarget } from './coverage';
import { watch } from './local';
import type { connect, SpellkaveSession } from '@spellkave/world-client';

const target = { url: 'http://127.0.0.1:46221', db: 'atlas-preview' };
test('accepts explicit loopback development targets', () => {
  expect(observerTarget(target.url, target.db, true)).toEqual(target);
  for (const url of [
    'https://example.test/path',
    'http://127.0.0.1:65536',
    target.url + '/path',
    target.url + '@example.test',
  ]) {
    expect(observerTarget(url, target.db, true)).toBeUndefined();
  }
  expect(observerTarget(target.url, '', true)).toBeUndefined();
});

test('accepts a pinned database identity without allowing arbitrary long names', () => {
  const url = 'https://world.example.test';
  const db = 'ab12'.repeat(16);
  expect(observerTarget(url, db)).toEqual({ url, db });
  for (const invalid of [db + '0', db.toUpperCase(), 'z'.repeat(64), db + '/route', db + '\n'])
    expect(observerTarget(url, invalid)).toBeUndefined();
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
    expect(options.connectedActorId).toBe('0');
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
  const stop = watch(target, receive, async () => ({ disconnect, ready: Promise.resolve() }) as unknown as SpellkaveSession);
  await Promise.resolve();
  stop();
  await Promise.resolve();
  await vi.waitFor(() => expect(disconnect).toHaveBeenCalledOnce());
  expect(receive).not.toHaveBeenCalled();
});

test('accepts a pinned HTTPS origin only in a deployed build', () => {
  expect(observerTarget('https://example.test', target.db)).toEqual({
    url: 'https://example.test',
    db: target.db,
  });
  for (const url of [
    target.url,
    'https://example.test/?id=x',
    'https://user@example.test',
    'http://example.test',
    'invalid',
  ]) {
    expect(observerTarget(url, target.db)).toBeUndefined();
  }
});
