// Runs `work` on every item, at most `limit` at a time. `worker` says which of the parallel workers took the item,
// so a worker can keep its own resources between items.
export async function runPool<Item, Result>(items: Item[], limit: number, work: (item: Item, worker: number) => Promise<Result>): Promise<Result[]> {
    const results = new Array<Result>(items.length);
    let next = 0;
    async function run(worker: number) {
        while (next < items.length) {
            const index = next;
            next += 1;
            results[index] = await work(items[index], worker);
        }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, (_, worker) => run(worker)));
    return results;
}
