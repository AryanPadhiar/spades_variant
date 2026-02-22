# Trump Builder (Spades x Euchre Variant)

A lightweight browser game prototype for your described 4-player trick-taking variant.

## Features
- Exactly 4 seats each round, with bot autofill when fewer humans join.
- Opening bid starts after a 5-card initial deal.
- Bidders choose both contract size and trump suit.
- Remaining cards are dealt after bidding to complete 13-card hands.
- Must-follow-suit and must-beat-if-possible rule implemented.
- Contract scoring for bidder; trick-point scoring for others.

## Run locally
```bash
python3 -m http.server 4173
```
Then open: `http://localhost:4173`

## Notes
- This is a playable MVP and can be extended with networking (real multiplayer rooms), richer AI, and better visuals.
