# Simple 2, working prototype

December 27, 2026. Built on a separate copy of the first Simple prototype. **Not on the live map**, which is still Round 7F. Advanced and `zoning.js` are unchanged. `SIMPLE-MODE.md` still describes the files; its steps 2 to 5 and its form audit are replaced by this page.

## The rules now
1. **Stays at every scale:** individual landmarks, contributing buildings (only while preservation is On), public sites, buildings standing on more than one lot, lots whose homes today are not on record, lots with no street frontage.
2. **Scale is a ceiling.** The chosen scale and every smaller one in the same group are tried, each with its own lot sizes, zoning cap and forms. The one with the most homes is drawn. A tie goes to the smaller.
3. **Two tests, no other hurdle:** at least one more home, and no less floor area. The 60% rule is gone (`keep: 1` everywhere in `table.js`).
4. **Shares are 5, 15, 35, 70 and 100% of eligible lots.**

## How shares stay stable
Taking the first 35% of one long list would swap lots out when a larger scale adds eligible lots. Sorting by scale first would leave the lots that need a big form until last. So lots are grouped by the smallest scale that works on them, and each group gives its share in the supplied fixed order. A larger share or a larger scale then only adds lots.

**Tradeoff:** exact percentages and never dropping a lot can conflict by one lot when groups are very small. The lot is kept, so a total could be one over per group. It never happened in the 140 cases tested. Turning preservation on or off is a different set of eligible lots, so the lots shown can differ, but switching back restores them exactly.

## Not asked for, worth knowing
- An area of one lot shows "Preview this lot" and sets the share to All, so rounding cannot hide it. Undo restores the share.
- The highlight now stays on at street level, softer. Turn it off for natural color.
- Picking an area now centers it in the part of the map the card leaves open, on desktop and phone. Before, on a phone it landed behind the card.
- The chosen area is tinted blue. Red is only for changes.

## Known failures
- **Changed lots from the first prototype:** the same settings now give different totals, because more lots are eligible.
- **Small and Moderate on narrow lots look alike.** At Large, a 20 ft lot keeps its Moderate building. That is intended.
- Some new buildings have blank side walls or loud colors.
- On wide lots the most homes wins, so a small lot can go from a house to a much larger building in one step.
- Today's floor area is an estimate on some lots. The Appendix counts them.
- Speed and touch have not been tried on a real Mac or phone.
