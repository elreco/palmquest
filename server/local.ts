import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { readFile, mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { type DB, ensure } from "./store";

export async function localStore(location?: string, url?: string) {
  const pg = url ? postgres(url, { max: 5 }) : null;
  const lite = pg ? null : new PGlite(location);
  const sql = async (
    q: string,
    args: (string | number)[] = [],
  ): Promise<any[]> =>
    pg ? pg.unsafe(q, args) : (await lite!.query(q, args)).rows;
  const schema = await readFile(
    "supabase/migrations/20261225232229_palmquest.sql",
    "utf8",
  );
  if (pg) await pg.unsafe(schema);
  else await lite!.exec(schema);
  const db: DB = {
    async read(id) {
      return (await sql("SELECT * FROM public.pq_store WHERE id=$1", [id]))[0];
    },
    async commit(...items) {
      const rows = await sql("SELECT public.pq_commit($1::jsonb) AS ok", [
        JSON.stringify(items),
      ]);
      ensure(rows[0].ok, "stale", 409);
    },
    async expired() {
      return sql("SELECT * FROM public.pq_store WHERE expires < $1 LIMIT 30", [
        Date.now(),
      ]);
    },
  };
  return { db, close: async () => (pg ? pg.end() : lite!.close()) };
}
export async function localPictures(dir: string) {
  await mkdir(dir, { recursive: true });
  const file = (id: string) => {
    ensure(/^[0-9a-f-]{36}$/.test(id));
    return path.join(dir, id);
  };
  return {
    async put(id: string, bytes: Uint8Array) {
      await writeFile(file(id), bytes, { mode: 0o600 });
    },
    async get(id: string) {
      return new Uint8Array(await readFile(file(id)));
    },
    async delete(id: string) {
      await rm(file(id), { force: true });
    },
  };
}
