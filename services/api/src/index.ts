import { app } from "./app";
import { config } from "./config";
import { expireUnpaidOrders } from "./lib/expire";

// On Vercel the app is imported by api/index.ts and run as a serverless function, so there is no
// long-running process to listen. Locally / on a normal server we start the HTTP listener as usual.
if (!process.env.VERCEL) {
  app.listen(config.PORT, () => console.log(`Locora API listening on http://localhost:${config.PORT}`));
  // Locally/on a normal server a timer clears abandoned online orders. Serverless (Vercel) has no
  // always-on process, so there the same job runs opportunistically from the middleware in app.ts.
  setInterval(() => expireUnpaidOrders().catch((e) => console.error("expire job error", e)), 5 * 60_000);
}

export default app;
