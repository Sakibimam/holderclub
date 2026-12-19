# Series sources

Every number, hash and figure on screen or in the post copy, with the call or page that produced it. All reads 2026-12-19 UTC unless a row says otherwise. Footage is captured from the live app with browser profile render (CDP screenshots of holderclub.vercel.app and sepolia.basescan.org); app and explorer frames are captured, not generated. The two Base Sepolia cards (ep05 latestPosts, ep06 ticketRedeemed) are typeset from eth_call results. Test share tokens (tTSLA, tNVDA, tAAPL) on Base Sepolia are labelled test tokens and carry no value.

## Live app reads (holderclub.vercel.app)

| On screen or in copy | Value | Source |
|---|---|---|
| ep01, banner: NAV per share | TSLAc $393.30, NVDAc $142.02, AAPLc $337.96 | holderclub.vercel.app/clubs, captured 2026-12-19 04:21 UTC; the page states it reads the club contract, the tokens and Chainlink at Base block 72,318,123 |
| ep01, banner: shares on Base, their value | TSLAc 6,668 and $2.6M, NVDAc 109,619 and $15.6M, AAPLc 7,777 and $2.6M | same page, same block 72,318,123 |
| ep01, copy: door minimum | 0.01 share, $3.93 (TSLAc), $1.42 (NVDAc), $3.38 (AAPLc), dated 19 Dec on screen and in copy | same page, "To get in" row of each club, block 72,318,123 |
| ep02: address typed into the door check | 0x498581ff718922c3f8e6a244956af099b2652b2b, a public contract address that holds the tokens. Found from the Transfer logs of the NVDAc token 0xb20000000000000000000078ee7ce2fe4908108c (eth_getLogs, Base mainnet, publicnode RPC, last 9,000 blocks at head 72,316,197); no personal wallet is shown | holderclub.vercel.app/clubs door check, 2026-12-19 04:21 UTC |
| ep02: balances returned | TSLAc 79.3086 shares, NVDAc 2,966.3488 shares, AAPLc 367.2852 shares, "Door opens" x3 | the page's own balance reads through the door check at Base block 72,318,526 (page header), captured 04:21:33 UTC |
| ep02: "Nothing is signed", "nothing is sent" | page copy | holderclub.vercel.app/clubs, text under the door check and "Which doors open for you?" |
| ep03: poll page | "One vote per poll. Nobody can see which one was yours." and "Holder sentiment from club members. It is not a shareholder vote and carries no company right." | holderclub.vercel.app/club/0/polls, captured 04:21:38 UTC; poll closes 20 Dec 04:53 as printed |
| ep04: relayer copy | "Gas for the one transaction your wallet signs. The relayer pays for everything after it." | holderclub.vercel.app/club/0, captured 04:21:56 UTC |
| ep05: board rules | 3 notes a day, 500 bytes each | holderclub.vercel.app/club/0/board, captured 04:21:42 UTC |
| ep06: perk stub | "25 of 25 seats left", "One claim per seat, one entry per ticket." | holderclub.vercel.app/club/0/perks, captured 04:21:47 UTC (the live page reads the Base mainnet club contract; no seat is claimed there) |
| ep07, copy: 60 second season | "A seat is taken at least 60 seconds after joining, and the balance is read again, so borrowed shares do not count." and "Anyone can remove a member whose balance falls below the minimum." | holderclub.vercel.app/club/0/members, captured 04:21:51 UTC |

## Base Sepolia (chain id 84532) receipts, sepolia.basescan.org pages read 2026-12-19 04:41 to 04:43 UTC

| On screen or in copy | Value | Source |
|---|---|---|
| ep03: vote transaction | 0xf5559a61c2fe281f5a7a02f14293f90919613ce0d24c7f25c1f35f97dd055648, block 70906975, Status Success, From 0xE7c16dcB69bd682db3559a8E7E8fFFb6e92449da (the relayer), To 0x29c658589A96c2719029967fb7F0daC2FA5B1b40 (club contract) | sepolia.basescan.org/tx/0xf5559a61...055648 Overview; same row in .progress/SEPOLIA.md flow table |
| ep03: log of that vote | event Voted, topic proposalId 0, data 0x...01, no member address in the log | same page, Logs (1) tab |
| ep04: transaction count | "Latest 15 from a total of 15 transactions" to the club contract | sepolia.basescan.org/address/0x29c658589a96c2719029967fb7f0dac2fa5b1b40, Transactions tab |
| ep04: the one member-wallet row | block 70906632, From 0xfFB298cE...6ff23FF49 (member wallet 0xfFB298cEbe05186B8909Cc1a22d33b16ff23FF49), the join; join tx 0x68f9d209491d4fb15d59327e89baa28216c73d65ab8528c59713022d6f9bac9d | same Transactions tab; .progress/SEPOLIA.md |
| ep04: relayer rows | blocks 70906963 (post), 70906975 (vote), 70906987 (claim), 70906995 (redeem), 70906950 (activate), From 0xE7c16dcB...6e92449da on every row | same Transactions tab; .progress/SEPOLIA.md |
| ep05: post transaction | 0xc67e4d74fb479513a1021bf6ab5f6f0a0014873164376273dbcf77ba34861a7a, block 70906963, From the relayer | sepolia.basescan.org/tx/0xc67e4d74...861a7a Overview |
| ep05: note text and shape | "Test note from a verified tTSLA holder on Base Sepolia." returned as (at, text), no author field | eth_call latestPosts(0, 5) on 0x29c658589a96c2719029967fb7f0dac2fa5b1b40, rpc https://sepolia.base.org, block 73,660,029; ABI in web/src/lib/abi.ts |
| ep06: claim transaction log | tx 0x6bcc85d08aea8257857aba27ca357cc6789a00a726b9047a791ebc08e37a86cb, block 70906987, event Claimed, tokenId 0, data 0xebf483f8e012bad81f66921d5e8e79ccdbbb0660a15022fce7ff996bf23dd0e4 (ticket hash), no wallet in the log | sepolia.basescan.org Logs (1) tab |
| ep06: redeem transaction | 0x07664c4ba3aa3342ed80ace6c4b759ecc452ebd246c1d3c367e752aa8a25e0e5, block 70906995, Redeem, Status Success | sepolia.basescan.org/tx/0x07664c4b...25e0e5 Overview |
| ep06: ticketRedeemed | true for 0xebf483f8...23dd0e4 | eth_call ticketRedeemed(bytes32) on the club contract, block 73,660,029 |
| ep06: wrong code reverts BadTicket() | selector 0x58b1509d equals toFunctionSelector("BadTicket()") | viem simulateContract redeem(0x1111...11) from the relayer address, block 73,660,029; selector computed with viem toFunctionSelector |
| ep07: join and seat blocks | join row block 70906632, activate row block 70906950 | club contract Transactions tab; .progress/SEPOLIA.md (JoinRequested, then Activated) |
| ep07: SEASON | 60 (seconds) | eth_call SEASON() at block 73,660,029; also printed by the live app as "Season before a seat 60 s" |

## Copy that carries no figure of its own

Post copy repeats only the figures above. "Club polls are holder sentiment, not shareholder votes" repeats the footer of every page of holderclub.vercel.app. The banner and episode captions use no other number.

## Re-read before delivery, 2026-12-19

Base Sepolia RPC https://sepolia.base.org at block 73708836: SEASON() = 60; latestPosts(0,5) returns the one test note; ticketRedeemed(0xebf483f8...23dd0e4) = true; redeem of a wrong code reverts BadTicket(); receipts succeed for join (block 70906632, from 0xfFB298cE...23FF49), post (70906963), vote (70906975), claim (70906987), redeem (70906995), the last four from 0xE7c16dcB...92449da. holderclub.vercel.app/clubs answers HTTP 200. Live app figures stay as captured at 04:21 UTC.

## Framing

caps/r-*.png are crops of the captures above, padded with the page's own background colour (work/derive.mjs). No text or figure inside a crop is edited.
