# Aegora ILO

The public build serves the ILO in five languages. BOT USDT and Polygon PoS native USDC have separate sale and receipt addresses in `closed-beta/ilo-config.json`. Polygon ATH has no payment route. Build the site with `node scripts/build-closed-beta.mjs`. The Worker and the static build exclude the dashboard and operator pages.

## Offering and settlement

New deployments open on November 28, 2026 at 00:00 UTC once the sponsor has supplied the full reward budget. Subscriptions close at the hard cap or on February 5, 2027 at 00:00 UTC. Existing deployments keep their on-chain dates. Each asset uses its own escrow, total, target, cap, allowance, refund and receipt contract. Counts and wallet limits apply per chain. Twelve stablecoin units entitle the participant to two gsAGR after successful settlement. A failed offering refunds the participant on the contributing chain.

On BOT the minimum is 100 USDT, the wallet limit is 50,000 USDT, the soft cap is 50,000 USDT and the hard cap is 200,000 USDT. The treasury is 0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4. On Polygon the operator supplies the approved USDC tranche limits at deployment. Polygon purchases use existing treasury-held AGR. The Polygon inventory settlement has no mint permission. Both sales fund the entire reward inventory in advance and send LP to their own configured treasury.

## Activate a payment route

Use a wallet on the intended chain to review and sign deployment and funding transactions. The operator artifacts can be generated locally with Solidity 0.8.24 using the pinned dependencies in `contracts/package.json`.

1. On BOT (677), deploy BotSettlement and then ClosedBetaLaunch with the settlement, pool basis points and settlement deadline. The launch binds the sale, receipt and Senator NFT. The 200,000 USDT hard cap requires 33,333.333333333 AGR in sponsor inventory.
2. On Polygon PoS (137), generate the Polygon artifacts with `node operator/compile.cjs --polygon > polygon-artifacts.json` from the contracts directory. Deploy PolygonInventorySettlement with the verified existing nine-decimal Polygon AGR and the authorized inventory treasury. Deploy PolygonILOLaunch with that settlement, pool basis points, deadline and the approved soft and hard caps in six-decimal USDC units. The treasury calls bindSale once with the emitted sale, then approves its settlement to spend the AGR needed for pool settlement. The launcher uses the QuickSwap V2 factory. No bridged USDC.e is accepted.
3. On each chain, the sponsor approves the sale for its exact rewardBudget and calls fundRewards. Verify the mined Launched event, payment token, treasury, AGR, reward funding, receipt issuer, caps and dates. Set the chain's sale and gsAGR pair in the config and release. Sending tokens to a treasury address does not create a subscription.
4. At the hard cap or closing time, an eligible sale can finalize. Participants then claim gsAGR on the contributing chain. If the minimum is missed or the settlement deadline expires, they can request a refund. Redeeming gsAGR burns 5% of the underlying AGR.

From the contracts directory, `npm install && node operator/compile.cjs && npm test` reproduces the BOT artifacts and tests both payment lifecycles on local EVMs.
