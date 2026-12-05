# Aegora ILO

## December BOT offering

The new offering runs on BOT mainnet (677). Record subscriptions, reserve referral payments, allocate AGR and process claims there. BNB USDT and Polygon native USDC are prospective source assets. Their transfer alone does not create a BOT subscription. No cross-chain relay is configured.

The ILO allocates 2 AGR per 24 USD of recognized BOT USDT. The regular sale charges 12 BOT USDT per AGR. At 240 USDT both allocate 20 AGR. At 240 BOT USDT the direct referrer accrues 12 BOT USDT. With ten registered ancestors the combined commission is 24 BOT USDT. The regular sale pays no referral commission.

The offering window is 2026-12-05 00:00 UTC through 2027-02-05 00:00 UTC, end exclusive. The per-call minimum is 100 USDT, the per-wallet cap 50,000 USDT, and the hard cap 200,000 USDT. Rewards must be funded before subscription. Each successful purchase has its own unlock clock: 50% becomes claimable on successful settlement, 25% unlocks with increasing daily increments over 360 days from that purchase and the remainder unlocks on its second anniversary.

## Referral membership

The BOT launcher creates an ILOMembership registry. Read its address from the sale's `referralRegistry()`. At deployment only `0xfba46849FF30982b7cF1747780f4B13669f122Cb` is registered (level 1, no parent). Each other wallet signs `join(referrer, signature)` with a valid invitation issued by a registered member. Members share a reusable EIP-712 signature for `ReferralInvite(address referrer)` under domain name `Aegora ILO`, version `1`, the chain ID, and the registry as verifying contract. Anyone holding that invitation can use it to join once. The registration itself is a separate wallet transaction. Membership cannot be reassigned. Wallets can inspect `members`, follow `referrerOf` up to a root, and page through `childrenOf(account, offset, limit)` (up to 100 addresses per call). The ILO page shares the selected asset with the address and accepts `ref` or `recommId` with the required `sig` parameter.

On each subscription, walk the immutable referral chain from the buyer’s parent for at most ten ancestors. The percentages of the same gross payment are 5, 2, 1, 0.50, 0.40, 0.35, 0.30, 0.20, 0.15 and 0.10. Round each credit down to the smallest payment unit. Stop at the root. A missing tier earns nothing and its share is not transferred to another member. The root has no referrer. Each buyer receives AGR on the full gross amount. On BOT the sale retains the full referral budget and transfers the operating and exit-reserve allocations at finalization. Each referrer claims their reserved BOT USDT with `claimReferral()`. At closing, or earlier at the hard cap, anyone can finalize actual receipts. An empty offering closes with zero distributions and creates no pair. There is no minimum raise or deadline for finalization. A low raise or a settlement delay gives participants no right to reclaim principal. Claims remain pending until finalization succeeds. Registrations and credits are local to the offering on BOT. Earlier deployments retain their original contract behavior.

## BOT ILO settlement and launch

At closing or at the hard cap, anyone can finalize the gross receipts once. The sale retains 10% for referral claims, rounds down in six-decimal token units, and sends 70% of the remainder to the operating wallet. The balance goes to the exit-reserve wallet. For 1,000 USDT the split is 100 / 630 / 270. Tier credits use the amount of each purchase. An unearned tier remains in the sale's referral budget. There is no withdrawal method for that surplus. No AMM liquidity is created. Run `npm run preview:settlement -- 1000 80` from `contracts` to reconcile receipts and earned credits.

The designated BOT signer opens `/ilo-launch/` in the wallet browser. Review the two receiving addresses before signing the BotSettlement deployment. Both addresses are immutable. The launcher then creates the sale and receipt contracts, and the deployer binds the sale. The existing AGR issuance treasury is a separate role. At the 200,000 USDT cap the sponsor must fund 16,666.666666666 AGR. Acquiring that entire inventory from the settlement contract at 12 USDT per AGR would transfer 200,000 USDT to the issuance treasury.

Before publishing sale and gsAGR in `closed-beta/ilo-config.json`, verify the mined deployments, linked sale, receivers, BOT payment token, issuer, active dates, sponsor, and funded reward balance. Participants submit purchases through the ILO. A direct transfer to a wallet does not register a purchase.

## Historical USDR implementation and staking draft

On chain 677, issue 1 USDR for each BOT USDT received. On chain 137, issue 1 USDR for each native USDC received. Each vault keeps its own six-decimal collateral until a holder burns liquid USDR for the same asset. ILO purchases and USDR deposits are independent operations. No bridge is involved.

A new deposit starts its own eight-hour clock. At each completed period, convert the eligible USDR principal to AGR using the historical price at the start of the period, add unclaimed AGR in that position, then apply the sum of the fixed and variable rates. AGR has nine decimal places. Partial withdrawals reduce the principal for the current unfinished period. Claiming AGR removes it from subsequent compounding. A full exit stops new accrual.

The candidate rate policy starts at 15 basis points per epoch in addition to the fixed 10 basis points. The initial USDR price of one AGR is a constructor parameter. The optional schedule allows a governance address to enter prospective rate and price changes at UTC eight-hour boundaries. The tests use 12 USDR per AGR as an example. Confirm the rate rule, price source, treasury and funding before activating a mainnet route.

Each 100 USDR of withdrawn principal pays 90 liquid USDR to its owner and credits 10 USDR to the designated fee recipient. Rounding is cumulative per deposit. Liquid USDR can be redeemed against its local reserve at face value. Reserve collateral cannot be used for AGR payouts. Send existing AGR to the vault to fund claims. Accrued rewards may exceed inventory. In that event the owner can claim up to available inventory, with the remainder still recorded, and can always withdraw principal independently of reward funding or price data.

Generate artifacts from the contracts directory with `node operator/compile.cjs --usdr`. The BOT rollout registers the verified canonical BOT vault and AGR pair. The existing ILO page supports issuance, deposit positions, partial exits, claims and redemption. Anyone can checkpoint in batches of 32 epochs. Newly accrued AGR is transferred to the owner's wallet upon claim.

The proposed Polygon Aegis ATH intake fixes the exchange at 10 BOT USDR per ATH. The draft tab provides a read-only quote. The reserve, settlement and refund design is in [ATH-INTAKE.md](usdr/ATH-INTAKE.md).

## Regular sale

Registered members buy on BOT using `buyRegular`. Each 12 BOT USDT buys 1 AGR. Each order has a sequential identifier and sends payment to the treasury. Regular purchases require a finalized ILO and the scheduled close.

## USDR wallet interest and Aegora tokenomics

`AegoraYieldUSDR` extends the collateralized six-decimal USDR vault. A wallet earns base interest without a deposit transaction. Transferring or redeeming USDR ends accrual on the outgoing amount at that timestamp; the sender keeps earlier interest. Product principal stays eligible exactly once until released. No interest is earned by the vault's escrow balance. Existing, immutable USDR contracts require a separately verified migration to adopt this accounting. Never switch the canonical vault address as a substitute for redeeming or migrating old balances.

`FedRateBook` records the Federal Reserve's **target range upper limit**, series [DFEDTARU](https://fred.stlouisfed.org/series/DFEDTARU). Each official observation applies to its UTC calendar day. Base APR in basis points is `max(upperBps - 200, 0)`. Accrual uses the time-weighted eligible balance and actual seconds over a 365-day denominator. A missing observation leaves that interval pending. The next report backfills the original dates. The rate book accepts contiguous dates once from its designated reporter and does not extrapolate or revise finalized observations. The reporter is a trusted data publisher, not a cryptographic proof of FRED data.

The tokenomics page reads the latest published observation and its date from the Worker. Settlement uses the configured on-chain feed. To run the reporter, configure `BOT_RPC`, `FED_RATE_BOOK`, and the funded reporter's `FED_REPORTER_KEY` in the operator's secret store. Run `node contracts/operator/report-fed.mjs` for an unsigned preview; `node contracts/operator/report-fed.mjs --publish --watch` polls every 15 minutes. A restart resumes at the first unreported date. Monitor missing observations and the reporter's gas balance.

The four durations are 0, 365, 540, and 720 days, with respective daily AGR reward rates of 15, 45, 48, and 54 basis points. Simple AGR value accrues per second on outstanding principal, ending at fixed maturity, or on withdrawal for the flexible product. The holder can withdraw principal partially or fully once unlocked, independently of either feed or reward inventory. Claiming converts the unpaid USDR-denominated value to nine-decimal AGR at the configured terms contract's price at execution, subject to the wallet's minimum AGR output. Term principal continues earning base USDR interest while locked and after maturity until withdrawn, then under ordinary wallet accounting.

Deploy and verify a rate book and the yield-enabled vault with the existing AGR price policy and fee recipient. Confirm price policy, underlying BOT USDT, AGR and reward inventory addresses before registering the vault/AGR pair in `closed-beta/ilo-config.json`. Fund USDR interest via `fundBase(amount)`; transfer AGR for term products to the vault's separate `inventory()` address. Principal and collateral do not fund interest. The wallet needs no enrollment or transfers to start accruing; claiming accrued balances is a separate signed action. Claims are payable only from available rewards. Long wallet histories can be advanced with permissionless `checkpointBase(holder)` in batches of 64 intervals.
