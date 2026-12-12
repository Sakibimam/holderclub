# Holder Club: what proven stock holders think, without knowing who they are

**Live app:** https://holderclub.vercel.app

Private clubs for holders of tokenized stocks on Base. A wallet shows its TSLAc, NVDAc or AAPLc balance at the door
once. After that its owner votes in polls, pins notes and claims perks as **one of the members**, with a zero
knowledge proof and no wallet attached.

The result is a number nothing else produces: holder sentiment where every voter provably holds the stock, votes
once, and stays unnamed.

## What a holder does

| Step | Who sends the transaction | What Base learns |
| - | - | - |
| Join | Your wallet, once | This wallet holds at least the club minimum, and registers a random Semaphore commitment |
| Take the seat (60 seconds later) | Relayer | The commitment enters the club's Semaphore group |
| Vote in a poll | Relayer | A current member picked this answer |
| Pin a note | Relayer | A current member wrote this |
| Claim a perk | Relayer | A current member took one seat and holds this ticket |
| Admit a ticket | Club host | This ticket is used |
| Sell the shares | Anyone can evict | That seat leaves the group before the next relayed action |

Polls are holder sentiment. They are not a shareholder vote and carry no company right. Membership grants club
benefits only. Club rooms and the relay API are closed to the United States.

## Rooms

| Route | What happens there |
| - | - |
| `/` | The doors, each club's open poll, how the wallet leaves and the proof stays, and a read only door check by address |
| `/clubs` | Every club with members, shares held, value at the Chainlink NAV, the door minimum and the latest poll |
| `/club/[id]` | The open poll, the perks on offer, the latest notes and what it takes to get in |
| `/club/[id]/polls` | Live tallies, "N of M members voted", one anonymous vote per member |
| `/club/[id]/poll/[n]` | One poll with its own share card stating the result |
| `/club/[id]/board` | Notes anyone can read and only members can write |
| `/club/[id]/note/[n]` | One note with its share card |
| `/club/[id]/perks` | Claim a seat and keep the ticket |
| `/club/[id]/members` | Identical nameplates, one for each seat |
| `/host` | Open a club, post a perk, open a poll |
| `/ticket` | Admit a ticket once |
| `/how-it-works` | The privacy model in four drawings, with the contract facts |

## How it works

- **Eligibility** is read from the token itself with `balanceOfUI`, so corporate action multipliers count. AAPLc
  carries a multiplier above 1, and a wallet whose raw balance is just under the minimum still qualifies on shares.
- **Anonymity** comes from [Semaphore v4](https://docs.semaphore.pse.dev), deployed on Base at
  `0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245`. Each club owns one group. The browser builds the proof.
- **Polls are tallied onchain.** The proof's scope names the poll and its message is the chosen option, so the
  relayer cannot move a vote. The nullifier allows one vote per member per poll. A host opens a poll with a
  transaction; a member proposes one with a proof, once a day.
- **Proofs are bound to their action.** A note's proof signs the note, a claim's proof signs the ticket.
- **Rate limits without identity.** Three notes per member per day, one claim per perk, one vote per poll.
- **One wallet is one identity.** A wallet that leaves and returns rejoins with the same commitment, so its spent
  nullifiers stay spent.
- **Borrowed shares do not count.** A seat is taken at least 60 seconds after joining and reads the balance again.
- **Perks are tickets.** The claimer keeps a secret, Base keeps its hash, and the host admits it once.
- **Builder Code:** every transaction the app sends carries the ERC-8021 suffix from `NEXT_PUBLIC_BUILDER_CODE`.

Any wallet can open a club for a B20 asset token with `createClub(token, minShares, name)` and host it.

## Evidence

Contract tests run on a fork of Base mainnet (block 68868433) with the real B20 tokens, the deployed Semaphore
contract and real proofs:

```
cd contracts && forge test      # Foundry 1.9 or later
8 tests passed, 0 failed
```

End to end tests drive the app and its relay API against the same fork:

```
cd web && npm test              # set ANVIL if Foundry 1.9+ is not first on PATH
✔ join from the wallet, then the relayer seats the member
✔ a note reaches the board with no member wallet attached, once per slot
✔ a perk claim stamps a ticket
✔ a vote is counted once, with no member wallet attached
✔ a member opens a poll through the relayer, once a day
✔ requests from the United States are refused
✔ every room renders what the chain holds
✔ selling the shares closes the seat before the next action
```

## Deployed on Base Sepolia

Chain id 84532. The product contract is source verified on Sourcify. Coinbase tokenized stocks are not on Sepolia, so it runs against Sepolia test tokens with the same interfaces.

| Contract | Address | Explorer |
|---|---|---|
| HolderClub (product contract) | `0x29c658589a96c2719029967fb7f0dac2fa5b1b40` | [basescan](https://sepolia.basescan.org/address/0x29c658589a96c2719029967fb7f0dac2fa5b1b40) |
| Semaphore v4 (real, already deployed) | `0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245` | [basescan](https://sepolia.basescan.org/address/0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245) |
| Test TSLA share token (Sepolia), tTSLA | `0xda7c5df8fbd442a716baeb532a9c3735a5cd67b4` | [basescan](https://sepolia.basescan.org/address/0xda7c5df8fbd442a716baeb532a9c3735a5cd67b4) |
| Test NVDA share token (Sepolia), tNVDA | `0xeb946fa8725a46ee959dcd82f5dd75a903d2febe` | [basescan](https://sepolia.basescan.org/address/0xeb946fa8725a46ee959dcd82f5dd75a903d2febe) |
| Test AAPL share token (Sepolia), tAAPL | `0xfee3d22a163a6256be5fb460513ea26a954dc185` | [basescan](https://sepolia.basescan.org/address/0xfee3d22a163a6256be5fb460513ea26a954dc185) |

## Run it

```
cp .env.example .env && ln -s ../.env web/.env.local     # add a funded relayer key
cd contracts && forge build
cd ../web && npm install && npm run deploy                # prints NEXT_PUBLIC_HOLDERCLUB_ADDRESS, add it to .env
npm run dev
```

The deploy script opens the TSLAc, NVDAc and AAPLc clubs, each with one perk and one poll.

## Layout

- `contracts/src/HolderClub.sol`: clubs, seats, polls, board, perks and tickets.
- `web/src/lib/zk.ts`: group reconstruction, proofs and nullifiers.
- `web/src/app/api/relay/route.ts`: eviction sweep and relayed actions.
- `web/src/app`: the landing page and the club rooms.

## Photographs

The landing page uses photographs from Wikimedia Commons: lion knocker by Slaunger (CC BY-SA 3.0), Westmount
Public Library by Rodrigo.Argenton (CC BY-SA 4.0), theatre tickets by Steve Shook (CC BY 2.0) and a door knocker
in Venice by Tomasz Chralowicz (CC BY-SA 4.0).
