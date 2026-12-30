// PostgREST can cap a page below the requested size. Advance by the actual
// number returned and never publish a partial history after a failed page.
export async function loadPages<T extends { id: string }>(
  read: (start: number, end: number) => PromiseLike<{
    data: T[] | null; error: unknown; count: number | null;
  }>
): Promise<T[]> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let total: number | null = null;
  do {
    const { data, error, count } = await read(rows.length, rows.length + 499);
    if (error) throw error;
    if (!data || count === null || (total !== null && count !== total) ||
        (!data.length && rows.length < count)) throw new Error('Incomplete academic data');
    total = count;
    for (const row of data) {
      if (seen.has(row.id)) throw new Error('Academic data changed during loading');
      seen.add(row.id);
      rows.push(row);
    }
  } while (rows.length < total);
  return rows;
}
