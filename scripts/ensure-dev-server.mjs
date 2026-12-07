#!/usr/bin/env node
// This Astro CLI build's `astro dev` always forks a background daemon and
// exits immediately, which Playwright's `webServer` option reads as "the
// process crashed" (it expects a long-lived foreground process). Rather
// than fight that, we ensure the daemon is up ourselves before Playwright
// runs, exactly like scripts/warm-content-store.mjs does for Vitest.
//
// specs/006-site-restructure research.md R6: the e2e run tests the forms with
// the gate open, against a mocked endpoint on a reserved `.test` host that
// can never resolve (RFC 6761). Only this script sets the two variables, so
// a plain `pnpm run dev` behaves like the live site: forms that send nothing.
// A dev server already running without them is stopped and replaced.
import { execFileSync, spawn } from "node:child_process";

const URL = "http://localhost:4321/";
const PREVIEW_ENV = {
  PUBLIC_CONTACT_ENDPOINT: "https://contact-endpoint.orbolo.test/contact",
  CONTACT_FORM_PREVIEW: "true",
};

async function status() {
  try {
    const res = await fetch(`${URL}contact`);
    if (res.status >= 500) return "down";
    return (await res.text()).includes('data-form-gate="open"') ? "open" : "closed";
  } catch {
    return "down";
  }
}

const current = await status();
if (current === "open") process.exit(0);

if (current === "closed") {
  console.log(
    "ensure-dev-server: a dev server runs with the forms closed; restarting it for the tests",
  );
  try {
    execFileSync("npx", ["astro", "dev", "stop"], { stdio: "ignore" });
  } catch {
    // nothing to stop
  }
  const gone = Date.now() + 15_000;
  while ((await status()) !== "down") {
    if (Date.now() > gone) {
      console.error(
        "ensure-dev-server: the running dev server did not stop; stop it and run the tests again",
      );
      process.exit(1);
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

spawn("npx", ["astro", "dev", "--port", "4321"], {
  stdio: "ignore",
  env: { ...process.env, ...PREVIEW_ENV },
});

const deadline = Date.now() + 30_000;
while ((await status()) !== "open") {
  if (Date.now() > deadline) {
    console.error("ensure-dev-server: timed out waiting for the dev server with the forms open");
    process.exit(1);
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
}
