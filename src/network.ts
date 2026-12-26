export function boundedFetch(fetcher: typeof fetch, timeout = 15_000): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController(), signal = init?.signal ?? (typeof Request !== 'undefined' && input instanceof Request ? input.signal : undefined);
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel(); else signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, timeout);
    try { return await fetcher(input, { ...init, signal: controller.signal }); }
    finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
  };
}
