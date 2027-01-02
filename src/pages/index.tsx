/** Every page except the home page. They need the Stellar SDK, so they load when they are opened. */
import { type Route, useRoute } from "../lib/router.ts";
import { BargainPage } from "./Bargain.tsx";
import { Board } from "./Board.tsx";
import { Chain } from "./Chain.tsx";
import { Join } from "./Join.tsx";
import { MandatePage } from "./Mandate.tsx";
import { OfferPage } from "./Offer.tsx";
import { Open } from "./Open.tsx";
import { Yours } from "./Yours.tsx";

export default function Pages() {
  const route = useRoute();
  return <div className="narrow">{pick(route)}</div>;
}

function pick({ path, query }: Route) {
  const [page, what = ""] = path;
  const id = /^\d{1,9}$/.test(what) ? Number(what) : undefined;
  switch (page) {
    case "open":
      return (
        <>
          <header className="page">
            <h1>Open a mandate</h1>
            <p>
              Say what it is about, lock your limits into the contract, and give an agent a seat.
            </p>
          </header>
          <Open startWith={query.get("side") === "sell" ? "sell" : "buy"} />
        </>
      );
    case "join":
      if (id) return <Join key={id} id={id} sent={query.get("brief")} />;
      break;
    case "mandate":
      if (id) return <MandatePage key={id} id={id} other={query.get("with")} />;
      break;
    case "bargain":
      if (id) return <BargainPage key={id} id={id} proposal={query.get("split")} />;
      break;
    case "offer":
      if (what) return <OfferPage key={what} code={what} />;
      break;
    case "board":
      return <Board />;
    case "chain":
      return <Chain />;
    case "yours":
      return <Yours />;
  }
  return (
    <header className="page">
      <h1>There is nothing here</h1>
      <p>
        The link may have been cut short. <a href="#/">Go to the start</a>
      </p>
    </header>
  );
}
