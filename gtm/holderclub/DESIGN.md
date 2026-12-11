# holderclub: design

## The core loop

Connect holding wallet, join, wait the 60 second season, get seated by the relayer, disconnect, pin notes and claim perks.

## Screens

- Home: headline "The club knows you hold. It never learns which one you are.", three numbered steps, one arched door per stock with members, shares held and value at NAV.
- Club: totals and brass nameplates (yours highlighted), cork board of pinned notes, side column with seat panel and perk ticket stubs. Under 820px the side column comes first.
- Ticket desk: paste a ticket code, see validity, the host admits it once.

## States (empty, loading, error, success)

- Empty: "The cork is bare.", "The host has not posted a perk here."
- Loading: "Reading the club from Base…", step messages while proving and relaying.
- Error: first line of the failure in the error colour.
- Success: "Pinned." with a Basescan link showing the relayer as sender, "Admitted" stamp.

## Visual system

Members' club room. Deep green (#0f2a22), brass (#c99a4b, #ecc77f), paper (#f1e9d6). Serif headings, sans body, mono figures. Paper notes with brass pins, perforated ticket stubs. Reduced motion respected.
