import { PrismaClient } from "@prisma/client";
// Default interactive-transaction timeout is 5s. A hosted database (e.g. Supabase in another region) needs more.
// DATABASE_URL should be the Supabase transaction pooler URL with ?pgbouncer=true&connection_limit=1.
export const prisma = new PrismaClient({ transactionOptions: { maxWait: 10_000, timeout: 30_000 } });
