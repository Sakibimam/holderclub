# Holder Club: private clubs for tokenized stock holders on Base

**Live app:** https://holderclub.darkbook.io

**Contact:** hello@darkbook.io

Prove once that you hold TSLAc, NVDAc or AAPLc. After that you post, and claim perks, as **one of the members**.
No wallet is attached to anything you do inside the club.

## What happens

| Step | Who sends the transaction | What Base learns |
| - | - | - |
| Join | Your wallet | This wallet holds at least the club minimum, and registers an anonymous Semaphore commitment |
| Activate (60 seconds later) | Relayer | The commitment enters the club's Semaphore group |
| Pin a note | Relayer | A current member wrote this |
| Claim a perk | Relayer | A current member took one seat and holds this ticket |
| Redeem a ticket | Club host | This ticket is used |
| Sell your shares | Anyone can evict | The seat leaves the group before the next relayed action |

Membership grants club benefits, not voting rights. The app and its relay API geofence the United States.

## How it works

- **Eligibility** is read from the token itself with `balanceOfUI`, so corporate action multipliers count. AAPLc
  carries a multiplier above 1, and a wallet whose raw balance is just under the minimum still qualifies on shares.
- **Anonymity** comes from [Semaphore v4](https://docs.semaphore.pse.dev), deployed on Base at
  `0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245`. Each club owns one group. The browser builds the zero knowledge proof.
- **Proofs are bound to their action.** The proof's message is the hash of the note or ticket and its scope names the
  club, day and slot, or the perk. A copied proof cannot say anything else.
- **Rate limits without identity.** Nullifiers allow three notes per member per day and one claim per perk.
- **One wallet is one identity.** A wallet that leaves and returns rejoins with the same commitment, so its spent
  nullifiers stay spent.
- **Borrowed shares do not count.** Activation happens at least 60 seconds after joining and reads the balance again.
- **Perks are tickets.** The claimer keeps a secret, Base keeps its hash, and the host admits the secret once at
  `/ticket`.
- **Club pages** show the member count, the shares the club holds together and their value at the Chainlink NAV.
- **Builder Code:** every transaction the app sends carries the ERC-8021 suffix from `NEXT_PUBLIC_BUILDER_CODE`.

Any wallet can open a club for any B20 asset token with `createClub(token, minShares, name)` and host its own perks.

## Evidence

Contract tests run on a fork of Base mainnet (block 68868433) with the real B20 tokens, the deployed Semaphore
contract and real proofs:

```
cd contracts && forge test      # Foundry 1.9 or later
6 tests passed, 0 failed
```

End to end tests drive the app's relay API against the same fork:

```
cd web && npm test              # set ANVIL if Foundry 1.9+ is not first on PATH
✔ join from the wallet, then the relayer seats the member
✔ a note reaches the board with no member wallet attached, once per slot
✔ a perk claim stamps a ticket
✔ requests from the United States are refused
✔ selling the shares closes the seat before the next action
```

## Run it

```
cp .env.example .env && ln -s ../.env web/.env.local     # add a funded relayer key
cd contracts && forge build
cd ../web && npm install && npm run deploy                # prints NEXT_PUBLIC_HOLDERCLUB_ADDRESS, add it to .env
npm run dev
```

## Layout

- `contracts/src/HolderClub.sol`: clubs, seats, board, perks and tickets.
- `web/src/lib/zk.ts`: group reconstruction, proofs and nullifiers.
- `web/src/app/api/relay/route.ts`: eviction sweep and relayed actions.
- `web/src/components`: club doors, nameplate wall, board, perk tickets, ticket desk.
