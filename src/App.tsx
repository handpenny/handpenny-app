import { lazy, Suspense, useEffect } from "react";
import { Home } from "./home/Home.tsx";
import { DOCS, GITHUB } from "./lib/links.ts";
import { link, useRoute } from "./lib/router.ts";
import { Busy } from "./ui/bits.tsx";
import { Notice } from "./ui/Notice.tsx";

const Pages = lazy(() => import("./pages/index.tsx"));

const TABS = [
  ["board", "The board"],
  ["open", "Open a mandate"],
  ["yours", "Yours"],
  ["chain", "On the chain"],
] as const;

export function App() {
  const { path } = useRoute();
  const page = path[0] ?? "";
  const place = path.join("/");
  // Every page starts at the top.
  useEffect(() => {
    if (place !== undefined) scrollTo({ top: 0, behavior: "instant" });
  }, [place]);

  return (
    <>
      <nav className="top" aria-label="Main">
        <a className="logo" href={link([])}>
          <img src={`${import.meta.env.BASE_URL}mark.svg`} alt="" width="36" height="36" />
          Handpenny
        </a>
        {TABS.map(([name, words]) => (
          <a key={name} href={link([name])} aria-current={page === name ? "page" : undefined}>
            {words}
          </a>
        ))}
        <a href={DOCS}>Docs</a>
      </nav>
      <Notice here={page === "mandate" ? Number(path[1]) : undefined} />
      <main>
        {page === "" ? (
          <Home />
        ) : (
          <Suspense fallback={<Busy />}>
            <Pages />
          </Suspense>
        )}
      </main>
      <footer>
        <p>
          <b>Handpenny has not been audited. It runs on Stellar’s test network, with play money.</b>
        </p>
        <ul>
          <li>
            <a href={DOCS}>Documentation</a>
          </li>
          <li>
            <a href={`${GITHUB}/handpenny-contracts`}>Contract</a>
          </li>
          <li>
            <a href={`${GITHUB}/handpenny-agent`}>Agent and SDK</a>
          </li>
          <li>
            <a href={`${GITHUB}/handpenny-app`}>This site</a>
          </li>
        </ul>
      </footer>
    </>
  );
}
