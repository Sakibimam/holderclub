# Holder Club design system

## Direction
A members' club you walk through: a brass knocker on a painted door, a warm reading room, then rooms of its own (board, perks desk, members wall). Deep green walls, brass hardware, cream paper only on the things you hold: notes, stubs, passes.

## Sources (measured, see design-research/REFS.md)
- Green rgb(21,70,50) and engraved tracked capitals: The Ned.
- Cardo with HK Grotesk, cream rgb(255,254,247): Soho House. Hanken Grotesk is the maintained successor of HK Grotesk.
- Requirement panel beside content, member counts on every entry: Guild.xyz.
- Notched admission ticket: DICE.

## Colour (70/20/10)
- wall #0f3527, room #154632, panel #1c5340, edge #2f6a52
- paper #fbf6ea, ink #17231d, ink-soft #4d5c52
- text #f4efe2, text-soft #bcd2c3
- accent: brass #d2ac62 (primary action, focus, active room). One job.
- ok #9fe0b5, danger #ffb3a3

## Type
- Cardo 400/700: headlines, room names, nameplates, note text. Roman only.
- Hanken Grotesk: everything else. Tabular figures wherever numbers align.
- Scale: 13, 15, 17, 22, 30, 44, 72. Display tracking -0.02em. Nameplates uppercase, 0.12em.

## Space and shape
8px scale: 8, 16, 24, 32, 48, 80, 128. Panels 2px radius. Buttons and chips fully round. No hairline dividers on marketing pages; separate by tone.

## Components
- Door: tall panel, Cardo ticker on a brass nameplate, live figures.
- Note: paper with a brass pin, signed "one of the members".
- Stub: paper with notched sides, seats left, one action.
- Nameplate: brass, identical for every member; yours is paper.
- Pass (door check): paper card, one address field, one button.

## Motion
One orchestrated sequence: the wallet comes to the door, shows its shares, drops a key and leaves; the key stays and signs a note. Transform and opacity only. Reduced motion shows the final frame of every step.

## Refusals
Gradients as decoration, glows, violet, glass, icon-topped feature cards, three equal cards, eyebrow labels, monospace outside codes, scale(0) entries, em dashes.
