import { createConfig } from "wagmi";
import { base } from "wagmi/chains";
import { coinbaseWallet, injected } from "wagmi/connectors";
import { transport } from "./chain";

export const config = createConfig({
  chains: [base],
  connectors: [injected(), coinbaseWallet({ appName: "Holder Club" })],
  transports: { [base.id]: transport() },
  ssr: true,
});
