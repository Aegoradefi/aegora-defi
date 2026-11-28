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

## USDR issuance and staking draft

On chain 677, issue 1 USDR for each BOT USDT received. On chain 137, issue 1 USDR for each native USDC received. Each vault keeps its own six-decimal collateral until a holder burns liquid USDR for the same asset. ILO purchases and USDR deposits are independent operations. No bridge is involved.

A new deposit starts its own eight-hour clock. At each completed period, convert the eligible USDR principal to AGR using the historical price at the start of the period, add unclaimed AGR in that position, then apply the sum of the fixed and variable rates. AGR has nine decimal places. Partial withdrawals reduce the principal for the current unfinished period. Claiming AGR removes it from subsequent compounding. A full exit stops new accrual.

The candidate rate policy starts at 15 basis points per epoch in addition to the fixed 10 basis points. The initial USDR price of one AGR is a constructor parameter. The optional schedule allows a governance address to enter prospective rate and price changes at UTC eight-hour boundaries. The tests use 12 USDR per AGR as an example. Confirm the rate rule, price source, treasury and funding before activating a mainnet route.

Each 100 USDR of withdrawn principal pays 90 liquid USDR to its owner and credits 10 USDR to the designated fee recipient. Rounding is cumulative per deposit. Liquid USDR can be redeemed against its local reserve at face value. Reserve collateral cannot be used for AGR payouts. Send existing AGR to the vault to fund claims. Accrued rewards may exceed inventory. In that event the owner can claim up to available inventory, with the remainder still recorded, and can always withdraw principal independently of reward funding or price data.

Generate artifacts from the contracts directory with `node operator/compile.cjs --usdr`. Once independently verified, register the vault and canonical AGR as a pair under the corresponding chain in `closed-beta/ilo-config.json`. The existing ILO page supports issuance, deposit positions, partial exits, claims and redemption. Anyone can checkpoint in batches of 32 epochs. Newly accrued AGR is transferred to the owner's wallet upon claim.

The proposed Polygon Aegis ATH intake fixes the exchange at 10 BOT USDR per ATH. The draft tab provides a read-only quote. The reserve, settlement and refund design is in [ATH-INTAKE.md](usdr/ATH-INTAKE.md).
