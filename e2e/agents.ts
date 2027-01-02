/** Agents that run outside the browser, with a seat file from the site. */
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import type { Page } from "@playwright/test";

/** Save the seat file of the mandate on this page. */
export async function seat(page: Page, path: string): Promise<string> {
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download the seat file" }).click();
  await (await file).saveAs(path);
  return path;
}

/** The `handpenny` command from the agent package that this site tells people to use. */
export function agent(args: string[]) {
  const bin = "node_modules/@handpenny/agent/dist/cli/main.js";
  const child: ChildProcess = spawn(process.execPath, [bin, ...args], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  let heard = "";
  const gone = once(child, "exit");
  const waiting = new Set<() => void>();
  for (const stream of [child.stdout, child.stderr]) {
    if (!stream) continue;
    createInterface(stream).on("line", (line) => {
      heard += `${line}\n`;
      for (const look of waiting) look();
    });
  }
  return {
    /** Wait for these words, and give back the line they are in. */
    says: (words: string) =>
      new Promise<string>((found, failed) => {
        const look = () => {
          const line = heard.split("\n").find((each) => each.includes(words));
          if (line) found(line);
        };
        waiting.add(look);
        void gone.then(() => failed(new Error(`it stopped without saying "${words}":\n${heard}`)));
        look();
      }),
    stop: () => child.kill(),
  };
}
