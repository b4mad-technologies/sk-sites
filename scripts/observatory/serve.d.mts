import type { Server } from 'node:http';
import type { Readable } from 'node:stream';
interface CaptureRecord { schema: 1; observedAt: string }
interface BridgeOptions {
  input: Readable;
  now?: () => number;
  port?: number;
  validateRecord?: (raw: unknown) => CaptureRecord;
}
export const PATH: '/observations/latest.json';
export const MAX_LINE_BYTES: number;
export const MAX_AGE_MS: number;
export const MAX_FUTURE_MS: number;
export function createBridge(options: BridgeOptions): Server;
export function listenBridge(options: BridgeOptions): Server;
