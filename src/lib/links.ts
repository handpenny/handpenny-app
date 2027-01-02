/** Addresses of things outside this app, in one place. */
export const GITHUB = "https://github.com/handpenny";
export const DOCS = `${import.meta.env.BASE_URL}docs/`;
export const FILM = `${import.meta.env.BASE_URL}demo.mp4`;
export const EXPLORER = "https://stellar.expert/explorer/testnet";

const RELEASE = `${GITHUB}/handpenny-agent/releases/download/v0.5.1`;
export const AGENT_PACKAGE = `${RELEASE}/handpenny-agent-0.5.1.tgz`;
export const SDK_PACKAGE = `${RELEASE}/handpenny-sdk-0.5.1.tgz`;

/** The same as `TESTNET.contract` in the SDK, which the home page does not load. A test compares them. */
export const CONTRACT = "CDPEZJVZRKU2SGKL453BIHTTKALULHL6DYE4LV4DRZDR6QWJMOE7KL2X";
