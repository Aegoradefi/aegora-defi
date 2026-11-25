# December 2026 BOT offering

The full pre-ILO dashboard is preserved at beta/pre-ilo-2026-11-26. The public site builds with `node scripts/build-closed-beta.mjs`. Operator tools are at `/operator/` and do not appear in investor navigation.

## Contract terms

DecemberOffering.sol fixes treasury 0x5dC9cd28dBe17DC11e3DcEB0623C22b551b102b4, 12 USDT per AGR, and 2 gsAGR per 12 USDT. The contract uses integer ratios and rounds once per order to nine decimals. The opening is December 1, 2026 at midnight in Seoul (November 30, 15:00 UTC). Contributions end just before February 1, 2027 at midnight in Seoul (January 31, 15:00 UTC). Hitting the 200,000 USDT cap closes subscriptions early. The 50,000 USDT soft cap, 100 USDT minimum order and 50,000 USDT wallet limit are inherited. Pool allocation and the settlement grace period must be set by the operator before signing transaction two. The treasury receives the LP and the non-pool share of the USDT. When the pool fraction is 50%, the initial supplied liquidity ratio equals the settlement price.

## Deploy with TokenPocket

Open /operator/ on the deployed Worker in a BOT mainnet (677) wallet with BOT for gas. Review each transaction and sign in the wallet. Deployment is permissionless. Only the exact, verified campaign selected in ilo-config.json is exposed on the participant site.

1. The first deployment creates BotSettlement and initializes its AGR proxy. The treasury and price are immutable.
2. The second deploys ClosedBetaLaunch using the first settlement. It atomically creates and binds the ILO, non-transferable gsAGR, and Senator NFT, grants the NFT mint role to the sale and NFT administration to the treasury. It uses the documented BDEX V2 factory. Referral rewards are off. Staking is not needed for ILO issuance. The treasury can later open the original single staking-conversion ballot once matching staking and sAGR contracts exist. The treasury cannot mint ILO receipts by invoking that function.
3. The operator tool shows mined addresses and verifies deployment transaction data and receipt status. It saves submitted hashes per connected account on this device. To recover elsewhere, enter the public deployment transaction hashes. A different sponsor wallet may also import them. Supply the mined ILO and gsAGR addresses in closed-beta/ilo-config.json and release main after verifying the deployment transactions.
4. Before subscribing, a sponsor must supply 33,333.333333333 AGR, covering the hard cap. With no AGR inventory this costs 400,000 USDT at the fixed primary issuance price, plus gas. No sponsor funds are moved by deploying the contracts. The console quotes separate exact-value approval, purchase and funding transactions and requires an explicit wallet signature for each. Treasury-to-self USDT cannot satisfy the settlement's net inflow check. A sponsor can instead fund directly with previously acquired AGR. Never send funds directly to the public treasury as an ILO subscription.
5. The same console can call finalize when eligible. Participants can then claim their gsAGR. If settlement fails or expires they can claim refunds. On redemption 5% of the AGR is burned and the remainder is paid to the holder.

Reproduce the published operator bytecode with Solidity 0.8.24 and the pinned packages: `cd contracts && npm install && node operator/compile.cjs && npm test`. The integration test checks reproducibility, exercises both production deployment calls and sponsored funding, tests time boundaries, and settles or refunds on a local EVM using fixture USDT and V2 factory. Local addresses are never production configuration.
