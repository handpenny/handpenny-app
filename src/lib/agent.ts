/** The key that this browser made for the agent of a mandate. */
import { type AuthSigner, keypairSigner } from "@handpenny/sdk";
import { Keypair } from "@stellar/stellar-sdk";
import type { KeptMandate } from "./store.ts";

/** It signs offers and notices, and pays for them with the test XLM it was given. */
export const agentOf = ({ agentKey }: Pick<KeptMandate, "agentKey">): AuthSigner =>
  keypairSigner(Keypair.fromSecret(agentKey));
