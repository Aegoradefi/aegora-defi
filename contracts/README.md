# BOT participation programs

## Edition 3 · independent projects and transferable AGS

The default site uses `{"edition":3,"hub":null}`. A connected wallet can choose to create an independent project or join through an existing member. Membership and the referral parent are permanent for that wallet in this hub. A founder controls the project's consent to links. Each root has its own ILO calendar, 60,000 USDT staking threshold, AGS supply, collateral, referral ledger, voting NFT, participation statistics and AGR reward inventory. All projects use the same hub-issued AGR. The first stage starts at the later of project creation and 5 December 2026 at 00:00 UTC. Ten six-calendar-month stages and a personal five-calendar-year maturity apply. Month ends clamp to the last valid day in UTC.

| For a 1,000 USDT ILO payment | Direct referrer | Second referrer | AGS collateral |
| --- | ---: | ---: | ---: |
| Founder without a referrer | 0 | 0 | 1,000 |
| One upstream member | 30 | 0 | 970 |
| Two upstream members | 30 | 20 | 950 |

The project accrues each commission once on a paid ILO subscription, rounding down to micro-USDT. Each recipient can withdraw it. Other operations generate no referral commissions. Project USDT liabilities are outstanding series collateral plus unclaimed commissions. Direct donations, if any, do not count as sales or alter the price floor. Staking rewards use separately funded AGR.

**Transferable participation.** Each subscription creates a divisible AGS series (ERC-1155, nine decimals) with its own maturity and backing. The 10× to 1× schedule determines its quantity. A holder can transfer some or all units and can exchange the units held for the same quantity of AGR after maturity. At conversion, the corresponding proportion of USDT collateral is released to the designated treasury. Remaining rounding dust stays with the series until the last unit is converted. There is no USDT redemption. The final-stage NFT and original ILO voting power stay with the original participant.

**P2P settlement.** The official order book accepts seller orders above or at `ceil(remaining series USDT × units sold / remaining series units)`, with no protocol maximum price. One order specifies an entire quantity and **total** USDT price. On-chain buyers match a seller, series, order nonce and maximum spend. Sellers can cancel; any positive outgoing transfer in the series cancels its order. Payment and delivery are atomic. The UI's orders expire after seven days and active sell orders have shareable links in the seller's holdings. A free wallet transfer or off-platform sale can occur at a different price.

**30-day staking.** An ordinary stake keeps the existing 4–32% gross rate, opens on the project's own amount or time threshold, and charges 5% of principal at withdrawal. Holders may opt into an additional `2 percentage points × their AGS units / that project's outstanding AGS units`. The denominator spans all series of that project. At 0%, 25%, 50% and 100% ownership the addition is 0, 0.5, 1 and 2 percentage points. The quote fixes both components at entry. The contract reserves the entire AGR payout before accepting the stake. A credited bonus pledges that wallet's then-current AGS quantity until stake maturity; incoming AGS above it can move. A later boosted term re-pledges the then-current balance to the latest maturity. An unboosted term creates no lock. The founder receives the same proportional treatment as any holder. Anyone with project AGS can use that project's staking after it opens, including a P2P buyer who is a member of another project.

**Linked projects.** Each founder can enable or revoke a link to another registered project. After both founders consent, `AgsHub.linkedShare(source,target,holder)` returns the holder's current source-project share as a fraction scaled by 1e18. Integrations can use that fraction for their own benefits. No cash distribution or legal equity is created by linking projects.

**Release.** The signed operator page deploys the AgsProject implementation and AgsHub in separate transactions. Configure the verified **hub** address only. Each root registration atomically creates and initializes a project clone and its assets. Older edition 1 and 2 configurations remain available for their original deployments. On the participant page the wallet can register, subscribe, inspect and trade series, claim matured AGR and referral USDT, fund rewards, stake with or without the bonus, and manage reciprocal links. A shared project URL selects that project independently of the viewer's membership.

Rebuild the operator artifact with `node operator/compile.cjs ags` from `contracts/`. Run `npm test` there. From the repository root, run `node scripts/build-closed-beta.mjs` followed by `node --test scripts/test-*.mjs`.

## Edition 2 · paid issuance and 30-day staking

The participant entry is `/ilo/`. The dashboard staking menu links to `/ilo/#stake`. Both paths use the signed BOT wallet session. An edition 2 configuration with a null program has no mainnet address. It displays the terms and enables transactions only after a program address is configured and its parameters are verified.

### ILO receipts

The campaign opens 2026-12-05 00:00 UTC. Ten calendar half-years start every December 5 and June 5, and the final stage closes 2031-12-05 00:00 UTC (exclusive). Multipliers are 10, 9, 8, 7, 6, 5, 4, 3, 2, 1. The minimum order is 100 BOT USDT. The 120,000 USDT business target is not a cap. There is no initial inventory requirement and no seed contribution is counted automatically.

Each successful subscription moves the exact USDT amount to the configured project treasury and records an independent lot. It issues non-transferable gsAGR at `floor(paidMicroUSDT × stageMultiplier × 10^9 / 12,000,000)` in base units. On the fifth UTC anniversary of that payment, the owner may burn the receipt for equal AGR units, once per lot, with no conversion fee. February 29 matures on February 28 in a non-leap year. A 120 USDT purchase receives 100 gsAGR in stage 1 and 10 gsAGR in stage 10. These are token quantities. The treasury controls funds upon receipt. This edition offers no USDT refund, price floor, or dollar redemption. Cumulative ILO receipts measure sales and do not attest to the treasury's remaining reserves.

Voting uses OpenZeppelin IVotes checkpoints and delegation by block number. Each paid USDT confers one vote (six decimal places). Stage 10 confers two votes per USDT paid **in that stage** and one non-transferable ERC-721 badge per wallet. Voting units default to self-delegation. Splitting the same amount across wallets does not increase total voting units. The badge carries no equity or claim on treasury assets. Governance integrations can read `voting().getPastVotes(holder, blockNumber)`.

### Regular staking

`stakingOpen()` becomes true when cumulative ILO purchases reach 60,000 USDT **or** from 2027-12-05 00:00 UTC (stage 3). The first eligible transaction can stake immediately. ILO continues independently through stage 10. Users stake existing AGR or pay USDT and buy AGR at 12 USDT per AGR in the staking transaction. Each order is a separate 30-day term with a fixed AGR reward.

The participation factor is active staked AGR including the proposed order, capped at 10,000 AGR. The market factor is paid BOT USDT volume in `subscribe` and `buyAndStake` over the preceding 30 complete UTC days, capped at 120,000 USDT. The model measures on-program demand. Exchange prices, the current UTC day, ordinary settlement transfers and reward funding are excluded. Each factor is expressed in basis points of its cap. The gross term rate is 400 bps plus 2,800 bps times the lower factor, divided by 10,000 and rounded down. The thresholds are design parameters fixed in the bytecode. For example, 5,000 AGR exposure with 120,000 USDT of measured demand quotes 18%.

Anyone can deposit existing AGR through `fundRewards`. A stake locks its entire 30-day reward from the free reserve before acceptance. Principal and outstanding rewards are accounted separately. Insufficient rewards revert the entire transaction, including a USDT purchase. At maturity a single withdrawal sends 5% of principal to the treasury and returns the remainder plus the reserved reward to the staker. A 100 AGR stake at the 4% gross rate returns 99 AGR net. There is no automatic reinvestment. The ILO conversion is independent of the staking reserve.

### Release and verification

Use the edition 2 operator page at `/operator/` with the authorized wallet on BOT (677). One signed deployment creates a **new settlement with its own AGR**, receipt, and voting contracts. This is a separate asset deployment. Existing edition 1 assets and balances have no automatic migration. Verify the mined creation transaction and addresses, then set the public `program` field in `closed-beta/ilo-config.json` to the verified settlement address. The operator page then offers an exact-amount AGR approval followed by a separate reward funding transaction. The previous sale/gsAGR configuration schema continues to build the legacy participant and operator pages for existing deployments.

With Node and the pinned dependencies in `contracts/package.json`, run `npm install` in `contracts/`, then `npm test`. Regenerate the operator artifact with `node operator/compile.cjs program` from the same directory. From the repository root, run `node scripts/build-closed-beta.mjs` and `node --test scripts/test-*.mjs`. Contract tests compile production bytecode and exercise a local EVM configured with BOT's chain ID and a fixture at the USDT address.

---

## Edition 1 · December 2026 BOT offering

The full pre-ILO dashboard is preserved at beta/pre-ilo-2026-11-26. The public site builds with `node scripts/build-closed-beta.mjs`. Operator tools are at `/operator/` and do not appear in investor navigation.

## Contract terms

DecemberOffering.sol fixes treasury 0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4, 12 USDT per AGR, and 2 gsAGR per 12 USDT. The contract uses integer ratios and rounds once per order to nine decimals. The opening is December 5, 2026 at 00:00 UTC. Contributions close at February 5, 2027 at 00:00 UTC (exclusive). Hitting the 200,000 USDT cap closes subscriptions early. The 50,000 USDT soft cap, 100 USDT minimum order and 50,000 USDT wallet limit are inherited. Pool allocation and the settlement grace period must be set by the operator before signing transaction two. The treasury receives the LP and the non-pool share of the USDT. When the pool fraction is 50%, the initial supplied liquidity ratio equals the settlement price.

## Deploy with TokenPocket

Open /operator/ on the deployed Worker in a BOT mainnet (677) wallet with BOT for gas. Review each transaction and sign in the wallet. Deployment is permissionless. Only the exact, verified campaign selected in ilo-config.json is exposed on the participant site.

1. The first deployment creates BotSettlement and initializes its AGR proxy. The treasury and price are immutable.
2. The second deploys ClosedBetaLaunch using the first settlement. It atomically creates and binds the ILO, non-transferable gsAGR, and Senator NFT, grants the NFT mint role to the sale and NFT administration to the treasury. It uses the documented BDEX V2 factory. Referral rewards are off. Staking is not needed for ILO issuance. The treasury can later open the original single staking-conversion ballot once matching staking and sAGR contracts exist. The treasury cannot mint ILO receipts by invoking that function.
3. The operator tool shows mined addresses and verifies deployment transaction data and receipt status. It saves submitted hashes per connected account on this device. To recover elsewhere, enter the public deployment transaction hashes. A different sponsor wallet may also import them. Supply the mined ILO and gsAGR addresses in closed-beta/ilo-config.json and release main after verifying the deployment transactions.
4. Before subscribing, a sponsor must supply 33,333.333333333 AGR, covering the hard cap. With no AGR inventory this costs 400,000 USDT at the fixed primary issuance price, plus gas. No sponsor funds are moved by deploying the contracts. The console quotes separate exact-value approval, purchase and funding transactions and requires an explicit wallet signature for each. Treasury-to-self USDT cannot satisfy the settlement's net inflow check. A sponsor can instead fund directly with previously acquired AGR. Never send funds directly to the public treasury as an ILO subscription.
5. The same console can call finalize when eligible. Participants can then claim their gsAGR. If settlement fails or expires they can claim refunds. On redemption 5% of the AGR is burned and the remainder is paid to the holder.

Reproduce the published operator bytecode with Solidity 0.8.24 and the pinned packages: `cd contracts && npm install && node operator/compile.cjs && npm test`. The integration test checks reproducibility, exercises both production deployment calls and sponsored funding, tests time boundaries, and settles or refunds on a local EVM using fixture USDT and V2 factory. Local addresses are never production configuration.
