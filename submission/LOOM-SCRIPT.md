# Loom script, 90 seconds

Before recording: contract deployed on Base with its address set on the host (scripts/mainnet-deploy.sh), a wallet
holding at least 0.01 TSLAc with a little ETH for gas (separate from the relayer wallet), and Basescan open on the
relayer address. Record on https://holderclub.vercel.app.

| Time | Screen | Say |
| - | - | - |
| 0:00 | `/` hero, then scroll to "What verified holders think" | "Token gates put your wallet next to your handle. Holder Club checks the wallet at the door and never lets it in." |
| 0:12 | `/clubs`, open the TSLAc door | "One club per stock. Members, shares and value come from Base." |
| 0:18 | `/club/0`, Connect wallet, Join the club, confirm | "This wallet holds TSLAc. The contract reads the balance from the token and takes a random key. This is the only transaction my wallet ever sends." |
| 0:30 | Countdown (cut in editing), "You are seated", Disconnect | "A minute of seasoning, so borrowed shares never count. Wallet disconnected." |
| 0:40 | `/club/0/polls`, tap a vote, watch the steps | "My browser proves I am one of the members without saying which. The relayer sends it." |
| 0:55 | The bar moves, open the Basescan link | "Counted onchain. The sender is the relayer. My address is nowhere in it." |
| 1:03 | Copy the poll link, open `/club/0/poll/0` | "A number you cannot get anywhere else: what proven holders think." |
| 1:10 | `/club/0/board`, pin a note | "Same proof, anonymous note." |
| 1:18 | `/club/0/perks`, claim, then `/ticket` as host, Admit once | "Perks work the same way. The host admits a ticket once and learns only that a member claimed it." |
| 1:28 | `/club/0/members` | "Identical plates. That sameness is the privacy." |
