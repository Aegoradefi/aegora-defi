# Aegora ILO

## December BOT offering

The new offering runs on BOT mainnet (677). Record subscriptions, reserve referral payments, allocate AGR and process claims there. The predeployment Polygon intake accepts only native USDC through reserved orders. Its gateway funds each order in BOT USDT. The BNB Smart Chain (56) path accepts the 18-decimal Binance-Peg USDT and settles reserved six-decimal USDT on BOT. External routes require separate verified contract pairs and provider funding.

The BOT ILO issues net USDR and AGR together as soon as its bound settlement contract receives the exact BOT USDT payment into sale escrow. A 120 USDT subscription mints 108 USDR and 20 AGR to the buyer. USDR equals gross payment less the 10% referral budget rounded down to six decimals. The ILO grants twice the regular AGR quantity for the gross payment (1 AGR per 6 USDT during the ILO, 1 AGR per 12 USDT in the regular sale). Round once to nine decimals. The regular sale charges 12 BOT USDT per AGR. At 240 USDT the ILO issues 216 USDR and 40 AGR. The regular sale delivers 216 USDR and 20 AGR. At 240 BOT USDT the direct referrer accrues 12 BOT USDT. With ten registered ancestors the combined commission is 24 BOT USDT. The regular sale credits the same referral tiers and settles its 10% / 63% / 27% allocation in each purchase.

The public launch is December 14, 2026. The BOT ILO accepts real early subscriptions once the sale is deployed and bound. Its offering window is 2026-12-06 00:00 UTC through 2027-02-05 00:00 UTC, end exclusive. The per-call minimum is 100 USDT, the per-wallet cap 50,000 USDT, and the hard cap 200,000 USDT. Each BOT ILO subscription issues both tokens in the payment transaction. It creates no deferred AGR claim.

## Referral membership

The BOT launcher creates an ILOMembership registry. Read its address from the sale's `referralRegistry()`. At deployment only `0xfba46849FF30982b7cF1747780f4B13669f122Cb` is registered (level 1, no parent). Each other wallet signs `join(referrer, signature)` with a valid invitation issued by a registered member. Members share a reusable EIP-712 signature for `ReferralInvite(address referrer)` under domain name `Aegora ILO`, version `1`, the chain ID, and the registry as verifying contract. Anyone holding that invitation can use it to join once. The registration itself is a separate wallet transaction. Membership cannot be reassigned. Wallets can inspect `members`, follow `referrerOf` up to a root, and page through `childrenOf(account, offset, limit)` (up to 100 addresses per call). The ILO page shares the selected asset with the address and accepts `ref` or `recommId` with the required `sig` parameter.

On each subscription, walk the immutable referral chain from the buyer’s parent for at most ten ancestors. The percentages of the same gross payment are 5, 2, 1, 0.50, 0.40, 0.35, 0.30, 0.20, 0.15 and 0.10. Round each credit down to the smallest payment unit. Stop at the root. A missing tier earns nothing and its share is not transferred to another member. The root has no referrer. Each buyer receives AGR on the full gross amount. On BOT the sale retains the full referral budget and transfers the operating and exit-reserve allocations at finalization. Each referrer claims their reserved BOT USDT with `claimReferral()`. At closing, or earlier at the hard cap, anyone can finalize actual receipts. An empty offering closes with zero distributions and creates no pair. There is no minimum raise or deadline for finalization. A low raise or a settlement delay gives participants no right to reclaim principal. Referral claims remain pending until finalization succeeds. Registrations and credits are local to the offering on BOT. Earlier deployments retain their original contract behavior.

## BOT ILO settlement and launch

At closing or at the hard cap, anyone can finalize the gross receipts once. The sale retains 10% for referral claims, rounds down in six-decimal token units, and sends 70% of the remainder to the operating wallet. The balance goes to the exit-reserve wallet. For 1,000 USDT the split is 100 / 630 / 270. Tier credits use the amount of each purchase. An unearned tier remains in the sale's referral budget. There is no withdrawal method for that surplus. No AMM liquidity is created. Run `npm run preview:settlement -- 1000 80` from `contracts` to reconcile receipts and earned credits.

The designated BOT signer opens `/ilo-launch/` in the wallet browser. Review the two receiving addresses before signing the BotSettlement deployment. Both addresses are immutable. The launcher then creates the sale and receipt contracts, and the deployer binds the sale. The existing AGR issuance treasury is a separate role. The sale opens to members once bound and in its scheduled window. Sponsor inventory is unnecessary. The settlement address is the USDT approval spender for both ILO and regular BOT purchases.

After the binding is finalized, run `node contracts/operator/verify-bot-ilo.cjs <settlement-deployment-tx> <launch-deployment-tx>`. The read-only command prints the configuration with the verified BOT sale and receipt addresses.

Before publishing sale and gsAGR in `closed-beta/ilo-config.json`, verify the mined deployments, linked sale, receivers, BOT payment token, issuer, active dates, subscription readiness and the settlement-issued USDR address. This six-decimal ILO token has no automatic USDT redemption route. Do not configure it as a historical USDR vault. At a 120 USDT subscription, the final settlement earmarks 32.4 USDT for exits against 108 USDR issued. Participants submit purchases through the ILO. A direct transfer to a wallet does not register a purchase.

## Historical USDR implementation and staking draft

On chain 677, issue 1 USDR for each BOT USDT received. On chain 137, issue 1 USDR for each native USDC received. Each vault keeps its own six-decimal collateral until a holder burns liquid USDR for the same asset. ILO purchases and USDR deposits are independent operations. No bridge is involved.

A new deposit starts its own eight-hour clock. At each completed period, convert the eligible USDR principal to AGR using the historical price at the start of the period, add unclaimed AGR in that position, then apply the sum of the fixed and variable rates. AGR has nine decimal places. Partial withdrawals reduce the principal for the current unfinished period. Claiming AGR removes it from subsequent compounding. A full exit stops new accrual.

The candidate rate policy starts at 15 basis points per epoch in addition to the fixed 10 basis points. The initial USDR price of one AGR is a constructor parameter. The optional schedule allows a governance address to enter prospective rate and price changes at UTC eight-hour boundaries. The tests use 12 USDR per AGR as an example. Confirm the rate rule, price source, treasury and funding before activating a mainnet route.

A principal withdrawal on the first day sends 95 of every 100 USDR to the owner and 5 USDR to the revenue wallet, `0x524b999661CA6b83d39c03c79Cb279aB634f9598`, in one transaction. The fee decreases by 0.25 percentage points per full day since that deposit and reaches zero after 20 full days (day 21). Rounding is cumulative per deposit across partial withdrawals. The vault constructor requires the designated revenue address as its third argument. Liquid USDR can be redeemed against its local reserve at face value. Reserve collateral cannot be used for AGR payouts. Send existing AGR to the vault to fund claims. Accrued rewards may exceed inventory. In that event the owner can claim up to available inventory, with the remainder still recorded, and can always withdraw principal independently of reward funding or price data.

Generate artifacts from the contracts directory with `node operator/compile.cjs --usdr`. The BOT rollout registers the verified canonical BOT vault and AGR pair. The existing ILO page supports issuance, deposit positions, partial exits, claims and redemption. Anyone can checkpoint in batches of 32 epochs. Newly accrued AGR is transferred to the owner's wallet upon claim.

## Polygon and BNB participation

120 native USDC has a gross participation value of 120 USD. A configured pair of contracts and a certified, funded reservation are required before a participant can deposit.

## Regular sale

Registered members buy on BOT using `buyRegular`. Every 120 BOT USDT issues 108 USDR and 10 AGR. Each order through the sale uses a sequential identifier. Direct and funded BOT-side orders verify the same incoming USDT and apply the same issuance and three-way split. Regular purchases require a finalized ILO and the scheduled close.

## BOT ILO USDR redemption candidate

`BotIloRedemption` uses the six-decimal USDR already issued by the registered BOT offering. Its constructor reads the sale and settlement contracts and checks their reciprocal links, the BOT USDT address and token decimals. The nine-decimal AGR amount for a wallet redemption is rounded up using the settlement price. The holder supplies a maximum AGR burn with the redemption transaction. Both burns and the USDT payout must succeed together. Payment is limited to the BOT USDT balance held by the redemption contract itself. Treasury allocations recorded elsewhere do not fund this balance.

From `contracts`, run `node operator/preview-ilo-redemption.cjs` to verify the live bindings and simulate deployment at a finalized block. The script only reads BOT and prints code hashes and a gas estimate. Passing a deployment transaction hash also checks the operator, exact creation code, finalized receipt and deployed runtime. A deployment receipt and an approved withdrawal policy are required before registering a participant-facing route. The historical USDR vault address field remains reserved for separately issued deposit positions.
