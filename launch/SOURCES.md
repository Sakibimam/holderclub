# Film sources

Every number or hash on screen, with the call that produced it.

| On screen | Value | Source |
|---|---|---|
| Vote transaction | 0xf5559a61c2fe281f5a7a02f14293f90919613ce0d24c7f25c1f35f97dd055648, block 70906975, Status Success | sepolia.basescan.org/tx page, captured live 2026-12-12 UTC; same row in .progress/SEPOLIA.md |
| Sender of the vote | From 0xE7c16dcB69bd682db3559a8E7E8fFFb6e92449da (the relayer), not the member wallet 0xfFB298cEbe05186B8909Cc1a22d33b16ff23FF49 | basescan From field, captured live; SEPOLIA.md names deployer, host and relayer |
| Redeem transaction | 0x07664c4ba3aa3342ed80ace6c4b759ecc452ebd246c1d3c367e752aa8a25e0e5, block 70906995 | sepolia.basescan.org/tx page, captured live; SEPOLIA.md flow table |
| 0.01 share shown at the door | the club minimum, drawn on the wallet panel | holderclub.vercel.app/how-it-works, captured live |
| 25 seats on the perk stub | perk 0 seats | holderclub.vercel.app/club/0/perks, captured live; SEPOLIA.md "one perk (25 seats)" |
| Footage | hero, wallet, key, notes, polls, perks, ticket, end | holderclub.vercel.app, browser profile ship-qa, CDP screencast |
| Chain label | Base Sepolia, chain id 84532 | SEPOLIA.md; basescan page banner "Base Sepolia Network Testnet transaction only" |

Cut: the Remotion render could not run (the mini disk was full, local load above 200), so film.mp4 is an ffmpeg edit of the captured clips with caption plates; every frame is real footage or a real basescan page.

The Sepolia contracts read labelled test share tokens (tTSLA, tNVDA, tAAPL). They are not Coinbase tokens and carry no value.
