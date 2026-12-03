# Aegora ILO

The public build serves the ILO in five languages. BOT USDT and Polygon PoS native USDC have separate sale and receipt addresses in `closed-beta/ilo-config.json`. Polygon ATH has no payment route. At the repository root, `npm ci` prepares the ILO assets in `dist/` for preview packaging. Use `npm run build` for an explicit rebuild and `npm test` for web and Worker tests. The site build has no npm dependencies. The Worker and the static build exclude the dashboard and operator pages.

## Offering and settlement

New deployments open on December 5, 2026 at 00:00 UTC once the sponsor has supplied the full reward budget. Subscriptions close at the hard cap or on February 5, 2027 at 00:00 UTC. Existing deployments keep their on-chain dates. Each asset uses its own escrow, total, target, cap, allowance, refund and receipt contract. Counts and wallet limits apply per chain. Each 24 USDT or USDC buys 1 AGR. The sale escrows the gross subscription and delivers the prepaid AGR balance to the buyer upon claim after successful settlement. A failed offering refunds the participant on the contributing chain.

On BOT the minimum is 100 USDT, the wallet limit is 50,000 USDT, the soft cap is 50,000 USDT and the hard cap is 200,000 USDT. The treasury is 0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4. On Polygon the operator supplies the approved USDC tranche limits at deployment. Polygon purchases use existing treasury-held AGR. The Polygon inventory settlement has no mint permission. Both sales fund the entire reward inventory in advance and send LP to their own configured treasury.

## Referral membership

New BOT USDT and Polygon USDC launches each create an ILOMembership registry. Read its address from the sale's `referralRegistry()`. At deployment only `0xfba46849FF30982b7cF1747780f4B13669f122Cb` is registered (level 1, no parent). Each other wallet signs `join(referrer, signature)` with a valid invitation issued by a registered member. Members share a reusable EIP-712 signature for `ReferralInvite(address referrer)` under domain name `Aegora ILO`, version `1`, the chain ID, and the registry as verifying contract. Anyone holding that invitation can use it to join once. The registration itself is a separate wallet transaction. Membership cannot be reassigned. Wallets can inspect `members`, follow `referrerOf` up to a root, and page through `childrenOf(account, offset, limit)` (up to 100 addresses per call). The ILO page shares the selected asset with the address and accepts `ref` or `recommId` with the required `sig` parameter.

On each ILO subscription, the direct referrer accrues 10% of the actual gross payment, rounded down to the smallest stablecoin unit. The root has no referrer. Each buyer receives AGR on the full gross amount. The referral liability is kept apart from liquidity and treasury settlement. Upon success, the sale settles the unreserved balance at the configured pool/treasury ratio. Each referrer claims their reserved USDT or USDC with `claimReferral()`. On failure all deposits remain available for full refunds and referral credits cannot be claimed. Registrations and credits are local to the offering on the contributing chain. Earlier deployments retain their original contract behavior.

## Activate a payment route

Use a wallet on the intended chain to review and sign deployment and funding transactions. The operator artifacts can be generated locally with Solidity 0.8.24 using the pinned dependencies in `contracts/package.json`.

1. On BOT (677), deploy BotSettlement and then ClosedBetaLaunch with the settlement, pool basis points and settlement deadline. The settlement deployer calls bindSale once with the launched sale. The 200,000 USDT hard cap requires 8,333.333333333 AGR in sponsor inventory. The deployer can acquire that inventory at the 24 USDT rate before the deadline.
2. On Polygon PoS (137), generate the Polygon artifacts with `node operator/compile.cjs --polygon > polygon-artifacts.json` from the contracts directory. Deploy PolygonInventorySettlement with the verified existing nine-decimal Polygon AGR and the authorized inventory treasury. Deploy PolygonILOLaunch with that settlement, pool basis points, deadline and the approved soft and hard caps in six-decimal USDC units. The treasury calls bindSale once with the launched sale and approves the AGR needed for pool settlement. Calculate pool inventory using the net treasury leg after referral reserves and pool allocation. Divide that leg by 24 for early hard-cap finalization, or by 12 for finalization on or after the scheduled close. The quote queried before finalization can still use 24. The launcher uses the QuickSwap V2 factory. No bridged USDC.e is accepted.
3. On each chain, the sponsor approves the sale for its exact rewardBudget and calls fundRewards. Verify the mined Launched event, payment token, treasury, AGR, reward funding, receipt issuer, caps and dates. Set the chain's sale and gsAGR pair in the config and release. Sending tokens to a treasury address does not create a subscription.
4. At the hard cap or closing time, an eligible sale can finalize. Participants then claim their AGR on the contributing chain. If the minimum is missed or the settlement deadline expires, they can request a refund.

From the contracts directory, `npm install && node operator/compile.cjs && npm test` reproduces the BOT artifacts and tests both payment lifecycles on local EVMs.

## USDR issuance and staking draft

On chain 677, issue 1 USDR for each BOT USDT received. On chain 137, issue 1 USDR for each native USDC received. Each vault keeps its own six-decimal collateral until a holder burns liquid USDR for the same asset. ILO purchases and USDR deposits are independent operations. No bridge is involved.

A new deposit starts its own eight-hour clock. At each completed period, convert the eligible USDR principal to AGR using the historical price at the start of the period, add unclaimed AGR in that position, then apply the sum of the fixed and variable rates. AGR has nine decimal places. Partial withdrawals reduce the principal for the current unfinished period. Claiming AGR removes it from subsequent compounding. A full exit stops new accrual.

The candidate rate policy starts at 15 basis points per epoch in addition to the fixed 10 basis points. The initial USDR price of one AGR is a constructor parameter. The optional schedule allows a governance address to enter prospective rate and price changes at UTC eight-hour boundaries. The tests use 12 USDR per AGR as an example. Confirm the rate rule, price source, treasury and funding before activating a mainnet route.

Each 100 USDR of withdrawn principal pays 90 liquid USDR to its owner and credits 10 USDR to the designated fee recipient. Rounding is cumulative per deposit. Liquid USDR can be redeemed against its local reserve at face value. Reserve collateral cannot be used for AGR payouts. Send existing AGR to the vault to fund claims. Accrued rewards may exceed inventory. In that event the owner can claim up to available inventory, with the remainder still recorded, and can always withdraw principal independently of reward funding or price data.

Generate artifacts from the contracts directory with `node operator/compile.cjs --usdr`. Once independently verified, register the vault and canonical AGR as a pair under the corresponding chain in `closed-beta/ilo-config.json`. The existing ILO page supports issuance, deposit positions, partial exits, claims and redemption. Anyone can checkpoint in batches of 32 epochs. Newly accrued AGR is transferred to the owner's wallet upon claim.

The proposed Polygon Aegis ATH intake fixes the exchange at 10 BOT USDR per ATH. The draft tab provides a read-only quote. The reserve, settlement and refund design is in [ATH-INTAKE.md](usdr/ATH-INTAKE.md).

## Regular sale

The 12 USDT or USDC price opens only after successful ILO settlement and the published ILO end time. The participant page enables signed purchases through buyRegular. A registered wallet can buy multiple times, with a sequential order number for each transaction. Each 240 stablecoin units buys 10 AGR during the ILO or 20 AGR in the regular sale. The 10% direct-referral commission applies to ILO entry only. Regular payments go to the treasury. BOT settlement issues canonical AGR against the payment. Polygon delivers existing treasury inventory and needs sufficient AGR balance and allowance for each purchase. Failed ILOs remain refundable and do not open the regular sale.
