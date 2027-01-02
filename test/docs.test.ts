/** The documentation must not drift away from the code it describes. */
import { readdirSync, readFileSync } from "node:fs";
import { errorTable, TESTNET } from "@handpenny/sdk";
import { expect, test } from "vitest";
import { AGENT_PACKAGE, SDK_PACKAGE } from "../src/lib/links.ts";

const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const pages = readdirSync("docs", { recursive: true, encoding: "utf8" })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => file.endsWith(".md") && !file.startsWith(".") && file !== "SUMMARY.md");
const everything = pages.map((page) => read(`docs/${page}`)).join("\n");

const XLM = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

test("the menu has every page, once", () => {
  const menu = [...read("docs/SUMMARY.md").matchAll(/\]\((.+?)\)/g)].map(([, file]) => file);
  expect(menu.toSorted()).toEqual(pages.toSorted());
});

test("the list of errors is the SDK's own", () => {
  const rows = read("docs/contract/errors.md").split("\n");
  for (const { code, name, sentence } of errorTable()) {
    const row = rows.filter((line) => line.startsWith(`| ${code} | \`${name}\` | ${sentence} |`));
    expect(row, `error ${code}`).toHaveLength(1);
  }
});

test("the first program is the one in the SDK's README, which is run on testnet every day", () => {
  const program = (text: string) => /```js\n(import \{\n {2}Authority[\s\S]+?)```/.exec(text)?.[1];
  const tested = program(read("node_modules/@handpenny/sdk/README.md"));
  expect(tested).toBeTruthy();
  expect(program(read("docs/sdk/start.md"))).toBe(tested);
});

test("no page names an older contract or package", () => {
  const addresses = new Set(everything.match(/\bC[A-Z2-7]{55}\b/g));
  expect([...addresses].toSorted()).toEqual([TESTNET.contract, TESTNET.board, XLM].toSorted());
  const packages = new Set(everything.match(/https:\S+\.tgz/g));
  expect([...packages].toSorted()).toEqual([AGENT_PACKAGE, SDK_PACKAGE].toSorted());
});
