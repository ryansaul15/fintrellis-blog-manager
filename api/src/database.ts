import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";

export function createDatabase(connectionString: string) {
  const schema = new URL(connectionString).searchParams.get("schema") ?? "public";
  const adapter = new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000 }, { schema });
  return new PrismaClient({ adapter });
}
