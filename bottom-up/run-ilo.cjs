const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const solc = require("solc");
const ganache = require("ganache");
const {
  BrowserProvider,
  ContractFactory,
  Contract,
  ZeroAddress,
  MaxUint256,
  id,
} = require("ethers");
const root = path.resolve(__dirname, "..");
const results = [];
const USDC = 10n ** 6n;
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
  } catch (e) {
    results.push({ name, status: "FAIL", error: e.shortMessage || e.message });
  }
}
async function reverts(fn, selector) {
  try {
    await fn();
  } catch (e) {
    assert.equal(e.code, "CALL_EXCEPTION", "must revert in EVM");
    if (selector)
      assert.equal(e.data.slice(0, 10), selector, "unexpected revert selector");
    return;
  }
  assert.fail("expected EVM revert");
}
async function main() {
  const sources = {};
  for (const n of ["contracts/ILOV1.sol", "bottom-up/ILOMocks.sol"])
    sources[n] = { content: fs.readFileSync(path.join(root, n), "utf8") };
  const input = {
    language: "Solidity",
    sources,
    settings: {
      evmVersion: "shanghai",
      optimizer: { enabled: true, runs: 10000 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };
  const output = JSON.parse(
    solc.compile(JSON.stringify(input), {
      import: (n) => {
        try {
          return {
            contents: fs.readFileSync(
              n.startsWith("@") ? require.resolve(n) : path.join(root, n),
              "utf8",
            ),
          };
        } catch {
          return { error: "Missing import " + n };
        }
      },
    }),
  );
  const errors = (output.errors || []).filter((e) => e.severity === "error");
  if (errors.length)
    throw Error(errors.map((e) => e.formattedMessage).join("\n"));
  const rpc = ganache.provider({
    logging: { quiet: true },
    wallet: { deterministic: true },
    chain: { hardfork: "shanghai" },
  });
  try {
    const provider = new BrowserProvider(rpc);
    provider.pollingInterval = 10;
    const admin = await provider.getSigner(0),
      user = await provider.getSigner(1),
      referrer = await provider.getSigner(2),
      treasury = await provider.getSigner(3);
    const u = await user.getAddress(),
      r = await referrer.getAddress(),
      t = await treasury.getAddress();
    async function deploy(file, name, args = []) {
      const a = output.contracts[file][name];
      const c = await new ContractFactory(
        a.abi,
        a.evm.bytecode.object,
        admin,
      ).deploy(...args);
      await c.waitForDeployment();
      return c;
    }
    const usdc = await deploy("bottom-up/ILOMocks.sol", "MockUSDC"),
      gath = await deploy("bottom-up/ILOMocks.sol", "MockGATH"),
      nft = await deploy("bottom-up/ILOMocks.sol", "MockNFT"),
      membership = await deploy("bottom-up/ILOMocks.sol", "MockMembership");
    const implementation = await deploy("contracts/ILOV1.sol", "ILOV1");
    const initArgs = [
      await usdc.getAddress(),
      await gath.getAddress(),
      await nft.getAddress(),
      await membership.getAddress(),
      await admin.getAddress(),
    ];
    const proxy = await deploy("bottom-up/ILOMocks.sol", "TestILOProxy", [
      await implementation.getAddress(),
      implementation.interface.encodeFunctionData("initialize", initArgs),
    ]);
    const ilo = new Contract(
        await proxy.getAddress(),
        output.contracts["contracts/ILOV1.sol"].ILOV1.abi,
        admin,
      ),
      iu = ilo.connect(user);
    const send = async (p) => (await p).wait();
    await send(usdc.mint(u, 1000000n * USDC));
    await test("initialize.implementationLocked", () =>
      reverts(
        () => implementation.initialize.staticCall(...initArgs),
        "0x08c379a0",
      ));
    await test("initialize.proxyCannotInitializeTwice", () =>
      reverts(() => ilo.initialize.staticCall(...initArgs), "0x08c379a0"));
    await test("subscribe.belowMinimum", () =>
      reverts(() => iu.subscribe.staticCall(99n * USDC), "0x08c379a0"));
    await test("subscribe.noAllowance", () =>
      reverts(() => iu.subscribe.staticCall(100n * USDC), "0x08c379a0"));
    await send(usdc.connect(user).approve(await ilo.getAddress(), MaxUint256));
    await test("subscribe.minimumMints5GATH", async () => {
      // 100e6 USDC raw * 5e10 = 5e18 gATH raw.
      const receipt = await send(iu.subscribe(100n * USDC));
      assert.equal(
        await gath.balanceOf(u),
        5n * 10n ** 18n,
        "100 USDC must mint 5 gATH",
      );
      assert.equal(
        await ilo.totalRaised(),
        100n * USDC,
        "raised total mismatch",
      );
      assert.equal(
        await ilo.participantCount(),
        1n,
        "first participant counted once",
      );
      assert.equal(await nft.count(u), 0n, "below 1000 USDC must not mint NFT");
      const event = receipt.logs
        .map((l) => {
          try {
            return ilo.interface.parseLog(l);
          } catch {
            return null;
          }
        })
        .find((x) => x?.name === "Subscribed");
      assert.equal(
        event.args.amount,
        100n * USDC,
        "Subscribed event amount mismatch",
      );
    });
    await test("subscribe.cumulativeNFTThreshold", async () => {
      await send(iu.subscribe(900n * USDC));
      assert.equal(await nft.count(u), 1n, "cumulative 1000 must mint one NFT");
      assert.equal(
        await ilo.participantCount(),
        1n,
        "repeat subscriber must not be recounted",
      );
    });
    await send(membership.setReferrer(u, r));
    await test("subscribe.referrerGets10PercentExtra", async () => {
      await send(iu.subscribe(100n * USDC));
      assert.equal(
        await gath.balanceOf(r),
        5n * 10n ** 17n,
        "referrer must receive 0.5 gATH",
      );
      assert.equal(
        await gath.balanceOf(u),
        55n * 10n ** 18n,
        "bonus must not reduce subscriber gATH",
      );
    });
    await test("getUserPosition.currentState", async () => {
      const p = await ilo.getUserPosition(u);
      assert.equal(p.contributed, 1100n * USDC, "contribution mismatch");
      assert.equal(p.nftCount, 1n, "NFT count mismatch");
      assert.equal(p.referrer, r, "current referrer mismatch");
    });
    await send(
      membership.setReferrer(u, "0x0000000000000000000000000000000000000001"),
    );
    await test("subscribe.rootSentinelNoBonus", async () => {
      await send(iu.subscribe(100n * USDC));
      assert.equal(
        await gath.balanceOf(r),
        5n * 10n ** 17n,
        "root sentinel must not pay previous referrer",
      );
    });
    await send(membership.setFail(true));
    await test("subscribe.membershipFailureContinuesWithoutBonus", async () => {
      await send(iu.subscribe(100n * USDC));
      assert.equal(
        await gath.balanceOf(r),
        5n * 10n ** 17n,
        "lookup failure must not pay bonus",
      );
    });
    await send(membership.setFail(false));
    await send(gath.setFail(true));
    await test("subscribe.failedMintRollsBackUSDCAndAccounting", async () => {
      const before = [
        await usdc.balanceOf(u),
        await ilo.totalRaised(),
        await ilo.usdcContributed(u),
        await nft.count(u),
      ];
      // Force a mined transaction, not just eth_call or estimateGas.
      let failed = false;
      try {
        await send(iu.subscribe(1000n * USDC, { gasLimit: 1000000 }));
      } catch (e) {
        assert.equal(
          e.code,
          "CALL_EXCEPTION",
          "mint failure must revert transaction",
        );
        failed = true;
      }
      assert.equal(failed, true, "mint failure must reject deposit");
      assert.deepEqual(
        [
          await usdc.balanceOf(u),
          await ilo.totalRaised(),
          await ilo.usdcContributed(u),
          await nft.count(u),
        ],
        before,
        "failed mint must roll back USDC, counters and NFT",
      );
    });
    await send(gath.setFail(false));
    await test("withdraw.unauthorized", () =>
      reverts(() => iu.withdraw.staticCall(t), "0x08c379a0"));
    await test("withdraw.zeroTreasury", () =>
      reverts(() => ilo.withdraw.staticCall(ZeroAddress), "0x08c379a0"));
    await test("withdraw.adminCanWithdrawBelowSoftCap", async () => {
      assert.ok(
        (await ilo.totalRaised()) < (await ilo.SOFT_CAP()),
        "fixture must be below soft cap",
      );
      const amount = await usdc.balanceOf(await ilo.getAddress());
      await send(ilo.withdraw(t));
      assert.equal(
        await usdc.balanceOf(t),
        amount,
        "all contract USDC must reach treasury",
      );
      assert.equal(
        await usdc.balanceOf(await ilo.getAddress()),
        0n,
        "ILO balance must be zero",
      );
      assert.equal(await ilo.finalized(), false, "withdraw does not finalize");
      assert.equal(
        await ilo.totalRaised(),
        1300n * USDC,
        "withdraw preserves historical raised counter",
      );
    });
    await test("subscribe.personalCapRejectsExcess", () =>
      reverts(() => iu.subscribe.staticCall(50000n * USDC), "0x08c379a0"));
    await test("subscribe.personalCapExact", async () => {
      await send(iu.subscribe(48700n * USDC));
      assert.equal(
        await ilo.usdcContributed(u),
        50000n * USDC,
        "exact cap must be accepted",
      );
      assert.equal(
        await nft.count(u),
        50n,
        "cumulative NFT count must equal 50",
      );
    });
    for (let i = 4; i <= 6; i++) {
      const s = await provider.getSigner(i),
        addr = await s.getAddress();
      await send(usdc.mint(addr, 50000n * USDC));
      await send(usdc.connect(s).approve(await ilo.getAddress(), MaxUint256));
      await send(ilo.connect(s).subscribe(50000n * USDC));
    }
    await test("subscribe.hardCapExact", async () => {
      assert.equal(
        await ilo.totalRaised(),
        200000n * USDC,
        "global hard cap mismatch",
      );
      assert.equal(
        await ilo.participantCount(),
        4n,
        "participant count mismatch",
      );
    });
    await test("subscribe.afterHardCapRejected", () =>
      reverts(() => iu.subscribe.staticCall(100n * USDC), "0x08c379a0"));
    await test("finalized.remainsFalseAtHardCap", async () =>
      assert.equal(
        await ilo.finalized(),
        false,
        "current code does not automatically finalize",
      ));
  } finally {
    await rpc.disconnect();
  }
  const report = {
    compiler: solc.version(),
    openzeppelin:
      "4.9.6 (test environment selection; original ZIP has no upgradeable dependency pin)",
    scope:
      "Original ILOV1 behind ERC1967Proxy with test doubles; not production integration",
    passed: results.filter((r) => r.status === "PASS").length,
    failed: results.filter((r) => r.status === "FAIL").length,
    results,
  };
  fs.writeFileSync(
    path.join(__dirname, "ilo-results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: report.passed,
      failed: report.failed,
      failures: results.filter((r) => r.status === "FAIL"),
    }),
  );
  process.exitCode = report.failed ? 1 : 0;
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
