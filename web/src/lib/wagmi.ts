import { createConfig } from "wagmi";
import { base } from "wagmi/chains";
import { coinbaseWallet, injected, walletConnect } from "wagmi/connectors";
import { transport } from "./chain";

export const config = createConfig({
  chains: [base],
  connectors: [
    coinbaseWallet({ appName: "Holder Club" }),
    ...(process.env.NEXT_PUBLIC_WC_PROJECT_ID ? [walletConnect({ projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID, telemetryEnabled: false })] : []),
    injected(),
  ],
  transports: { [base.id]: transport() },
  ssr: true,
});
