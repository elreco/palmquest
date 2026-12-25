export type Row<T = unknown> = {
  id: string;
  rev: number;
  data: T;
  expires?: number | null;
};
export type Write = Omit<Row, "data"> & { data?: unknown };
export function insert<T>(id: string, data: T, expires?: number): Row<T> {
  return { id, rev: 0, data, expires };
}
export const remove = ({ id, rev }: Row): Write => ({ id, rev });
export class Failure extends Error {
  constructor(
    code: string,
    readonly status = 400,
  ) {
    super(code);
  }
}
export function ensure(
  cond: unknown,
  code = "invalid",
  status = 400,
): asserts cond {
  if (!cond) throw new Failure(code, status);
}
export interface DB {
  read<T>(id: string): Promise<Row<T> | undefined>;
  commit(...items: Write[]): Promise<void>;
  expired(): Promise<Row[]>;
}
export function restStore(url: string, apikey: string, key: string): DB {
  async function call(path: string, body?: object) {
    const res = await fetch(url + "/rest/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        apikey,
        "x-palm-server": key,
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "error",
    });
    if (!res.ok) throw new Failure("storage", 503);
    return res.json();
  }
  return {
    async read(id) {
      return (
        await call("pq_store?id=eq." + encodeURIComponent(id) + "&limit=1")
      )[0];
    },
    async commit(...writes) {
      ensure(await call("rpc/pq_commit", { writes }), "stale", 409);
    },
    async expired() {
      return call("pq_store?expires=lt." + Date.now() + "&limit=30");
    },
  };
}
