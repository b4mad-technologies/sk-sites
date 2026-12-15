// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { localOptions, snapshotPath } from '../vite.config';

describe('explicit local development boundary', () => {
  it.each([undefined, '', '0', 'true', ' 1', '1 '])('stays offline without the exact opt-in: %s', value => {
    const config = localOptions('serve', false, value);
    expect(config.define.__OBSERVATORY_LOCAL__).toBe('false');
    expect(config.server.proxy).toEqual({});
  });
  it.each([['build', false], ['serve', true]])('keeps build and preview offline', (command, preview) => {
    const config = localOptions(command as string, preview as boolean, '1');
    expect(config.define.__OBSERVATORY_LOCAL__).toBe('false');
    expect(config.server.proxy).toEqual({});
    expect(config.preview.proxy).toEqual({});
  });
  it('proxies only the exact snapshot path to the fixed loopback address', () => {
    const config = localOptions('serve', false, '1');
    expect(config.define.__OBSERVATORY_LOCAL__).toBe('true');
    expect(config.server.host).toBe('127.0.0.1');
    expect(config.server.cors).toBe(false);
    expect(config.server.proxy).toEqual({ [snapshotPath]: { target: 'http://127.0.0.1:4391' } });
    const allowed = new RegExp(snapshotPath);
    expect(allowed.test('/observations/latest.json')).toBe(true);
    for (const path of ['/observations/latest.json?world=other', '/observations/latest.json/more', '/observations/other.json', '/v1/account', '/observations/latestXjson']) expect(allowed.test(path)).toBe(false);
  });
});
