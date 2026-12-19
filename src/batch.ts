/** Wait for every request before timing ends or cleanup starts, preserving the first error. */
export async function waitForBatch<T>(items: readonly T[], request: (item: T) => Promise<unknown>): Promise<void> {
  // A synchronous SDK throw must reject just that request, without interrupting the map.
  const requests = items.map(async (item) => request(item));
  try {
    await Promise.all(requests);
  } catch (error) {
    await Promise.allSettled(requests);
    throw error;
  }
}
