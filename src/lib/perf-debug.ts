type PerfDebugMetadata = Record<string, unknown>;

type PerfDebugEvent = {
  traceId?: string;
  scope: string;
  step: string;
  durationMs?: number;
  pathname?: string;
  target?: string;
  error?: unknown;
  metadata?: PerfDebugMetadata;
};

export function isPerfDebugEnabled() {
  return false;
}

export function createTraceId(_prefix = 'perf') {
  void _prefix;
  return '';
}

export function compactId(value: string): string;
export function compactId(value?: string | null): string | undefined;
export function compactId(value?: string | null) {
  return value ?? undefined;
}

export function perfNow() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

export function perfLog(_event: PerfDebugEvent) {
  void _event;
  // Temporary perf logging has been disabled after diagnosis.
}

export async function timedAsync<T>(
  _scope: string,
  _step: string,
  operation: () => Promise<T>,
  _metadata?: PerfDebugMetadata,
  _traceId = '',
) {
  void _scope;
  void _step;
  void _metadata;
  void _traceId;
  return operation();
}
