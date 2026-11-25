# BOT closed beta ILO

The public site deploys from main. The full interactive dashboard before the closed beta is preserved at beta/pre-ilo-2026-11-26. Run `node scripts/build-closed-beta.mjs` in the repository root to build the same public files as Cloudflare. Only files selected by that build are served.

## Offering

BotGsAGRILO retains the BOT ILO's USDT escrow, hard and soft caps, settlement window, AGR/USDT liquidity creation, treasury LP custody and failure refunds. The sponsor escrows enough AGR for all possible gsAGR issuance, including referral credits. The immutable gsAgrPerUsdt constructor argument sets the number of 9-decimal gsAGR base units for one whole USDT. The test rate is fixture data. No production rate is configured here.

A successful subscriber calls claimRewards after finalization. The ILO supplies the sponsor's AGR to the bound receipt contract and mints the same number of gsAGR units to the claimant. Failed or expired subscriptions can be refunded in USDT and cannot issue gsAGR. The receipt retains the original non-transferability and 5% AGR burn on redemption. The existing GsAGR conversion constructor snapshots eligible sAGR balances for its original eight-hour conversion window. Confirm those parameters before deployment. The earlier beta's local artifacts do not implement the new ILO entry points.

## Connect a real offering

1. Select the canonical BOT settlement, AGR, sAGR, staking, DEX factory, NFT and optional membership contracts. Confirm the settlement treasury and the intended collection and settlement dates, pool share and issuance rate. The settlement and its AGR must be the project's intended production deployment.
2. For this implementation deploy ILOGsAGR with the future sale address as its immutable issuer. For two consecutive deployments from the same signer, compute the sale address for the second nonce with ethers.getCreateAddress. Deploy BotGsAGRILO with the receipt address. Its constructor checks receipt issuer, underlying AGR, chain, payment token and decimals. Use the actual deployment receipts and verify both contracts, their immutables and liquidity configuration before publishing.
3. Set any NFT mint permission needed for this ILO. Sponsor-approve exactly rewardBudget() AGR and call fundRewards(). A subscription cannot succeed before funding and the opening timestamp.
4. Put the two verified BOT addresses in closed-beta/ilo-config.json (sale and gsAGR) and deploy through main. With both entries null, the page is visible and wallet approvals and payments stay disabled. The client verifies both contracts and the BOT USDT identity before constructing a transaction.
5. After the hard cap or the closing date and before settleBy, anyone may call finalize() when the soft cap has been met. The participant then uses the same wallet on the ILO page to mint gsAGR. If the soft cap or settlement deadline is missed, the same page offers refunds.

Run the local contract lifecycle and website integration tests with `cd contracts && npm install && npm test`. They use a local EVM and fixture funding only.
