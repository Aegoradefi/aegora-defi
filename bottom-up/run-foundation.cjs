// Runs the original Solidity libraries in a local EVM. No RPC or private key required.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const solc = require("solc");
const ganache = require("ganache");
const { BrowserProvider, ContractFactory, id, AbiCoder } = require("ethers");
const root = path.resolve(__dirname, "..");
const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, status: "PASS" });
  } catch (e) {
    results.push({ name, status: "FAIL", error: e.shortMessage || e.message });
  }
}
async function reverts(fn, data) {
  try {
    await fn();
  } catch (e) {
    assert.equal(e.code, "CALL_EXCEPTION", "must be an EVM revert");
    if (data !== undefined)
      assert.equal(e.data, data, "revert payload mismatch");
    return;
  }
  assert.fail("expected revert, but call succeeded");
}
const customError = (signature, types, args) =>
  id(signature).slice(0, 10) +
  AbiCoder.defaultAbiCoder().encode(types, args).slice(2);
async function main() {
  const input = {
    language: "Solidity",
    sources: {
      "bottom-up/FoundationHarness.sol": {
        content: fs.readFileSync(
          path.join(__dirname, "FoundationHarness.sol"),
          "utf8",
        ),
      },
    },
    settings: {
      optimizer: { enabled: true, runs: 10000 },
      evmVersion: "shanghai",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };
  const compiled = JSON.parse(
    solc.compile(JSON.stringify(input), {
      import: (n) => {
        const p = path.resolve(root, n);
        return p.startsWith(root + path.sep) && fs.existsSync(p)
          ? { contents: fs.readFileSync(p, "utf8") }
          : { error: "Missing import " + n };
      },
    }),
  );
  const errors = (compiled.errors || []).filter((e) => e.severity === "error");
  if (errors.length)
    throw Error(errors.map((e) => e.formattedMessage).join("\n"));
  const artifact =
    compiled.contracts["bottom-up/FoundationHarness.sol"].FoundationHarness;
  const rpc = ganache.provider({
    logging: { quiet: true },
    chain: { hardfork: "shanghai" },
    wallet: { deterministic: true },
  });
  try {
    const provider = new BrowserProvider(rpc);
    provider.pollingInterval = 10;
    const harness = await new ContractFactory(
      artifact.abi,
      artifact.evm.bytecode.object,
      await provider.getSigner(),
    ).deploy();
    await harness.waitForDeployment();
    const max = (1n << 256n) - 1n;
    const vectors = [
      [0n, 1n, 1n],
      [7n, 10n, 3n],
      [max, max, max],
      [1n << 200n, 1n << 100n, 1n << 100n],
      [10n ** 18n, 10n ** 6n, 3n * 10n ** 6n],
    ];
    let seed = 1729n;
    const random = () => {
      seed = (seed * 6364136223846793005n + 1442695040888963407n) & max;
      return seed;
    };
    for (let i = 0; i < 32; i++) {
      const a = random(),
        b = random();
      vectors.push([a, b, (a > b ? a : b) || 1n]);
    }
    for (let i = 0; i < vectors.length; i++) {
      const [a, b, d] = vectors[i];
      await test(`FullMath.mulDiv.vector${i}`, async () =>
        assert.equal(
          await harness.mulDiv(a, b, d),
          (a * b) / d,
          "floor result differs from BigInt oracle",
        ));
      await test(`FullMath.mulDivUp.vector${i}`, async () =>
        assert.equal(
          await harness.mulDivUp(a, b, d),
          (a * b + d - 1n) / d,
          "ceil result differs from BigInt oracle",
        ));
    }
    await test("FullMath.mulDiv.zeroDenominator", () =>
      reverts(() => harness.mulDiv(1, 1, 0), "0x"));
    await test("FullMath.mulDiv.resultOverflow", () =>
      reverts(() => harness.mulDiv(max, max, 1), "0x"));
    await test("FullMath.mulDivUp.roundingOverflow", () =>
      reverts(() => harness.mulDivUp(max - 1n, max - 1n, max - 2n), "0x"));
    for (const bits of [8, 16, 32, 48, 96, 112, 128]) {
      const limit = (1n << BigInt(bits)) - 1n;
      for (const x of [0n, limit])
        await test(`SafeCast.uint${bits}.${x === 0n ? "zero" : "maximum"}`, async () =>
          assert.equal(
            await harness.cast(x, bits),
            x,
            "cast changed accepted value",
          ));
      await test(`SafeCast.uint${bits}.overflow`, () =>
        reverts(
          () => harness.cast(limit + 1n, bits),
          customError("Overflow(uint256)", ["uint256"], [limit + 1n]),
        ));
    }
    for (const x of [0n, 1n, 10n, 10n ** 18n, max])
      await test(`Uint2Str.${x}`, async () =>
        assert.equal(
          await harness.uintString(x),
          x.toString(),
          "integer text mismatch",
        ));
    for (const date of [
      "1970-01-01",
      "2000-02-29",
      "2026-11-08",
      "2100-03-01",
      "2345-12-31",
    ]) {
      await test(`Timestamp.${date}`, async () =>
        assert.equal(
          Array.from(
            await harness.date(BigInt(Date.parse(date + "T00:00:00Z") / 1000)),
          ).join("-"),
          date,
          "UTC calendar conversion mismatch",
        ));
    }
    for (const [v, d, p, want] of [
      [0n, 6, 2, "0"],
      [1234567n, 6, 2, "1.23"],
      [1000000n, 6, 2, "1"],
      [123n, 6, 4, "0.0001"],
      [42n, 0, 2, "42"],
      [999999n, 6, 0, "0"],
    ]) {
      await test(`DecimalString.${v}.${d}.${p}`, async () =>
        assert.equal(
          await harness.decimalString(v, d, p),
          want,
          "decimal formatting mismatch",
        ));
    }
    await test("String.substring.range", async () =>
      assert.equal(
        await harness.substring("abcdef", 1, 4),
        "bcd",
        "substring mismatch",
      ));
    await test("String.substring.empty", async () =>
      assert.equal(
        await harness.substring("abcdef", 2, 2),
        "",
        "empty slice mismatch",
      ));
    await test("String.substring.reversed", () =>
      reverts(
        () => harness.substring("abcdef", 4, 2),
        customError(
          "EndBeforeStartIndex(uint256,uint256)",
          ["uint256", "uint256"],
          [4, 2],
        ),
      ));
    await test("String.substring.outOfBounds", () =>
      reverts(
        () => harness.substring("abcdef", 0, 7),
        customError(
          "EndIndexOutOfBounds(uint256,uint256)",
          ["uint256", "uint256"],
          [7, 6],
        ),
      ));
    const a = "0x0000000000000000000000000000000000000011",
      b = "0x0000000000000000000000000000000000000022",
      c = "0x0000000000000000000000000000000000000033";
    await test("AddressStorageArray.remove.empty", () =>
      reverts(
        () => harness.remove.staticCall(0),
        customError(
          "AddressStorageArray_IndexOutOfBounds(uint256,uint256)",
          ["uint256", "uint256"],
          [0, 0],
        ),
      ));
    await test("AddressStorageArray.insert.outOfBounds", () =>
      reverts(
        () => harness.insert.staticCall(a, 1),
        customError(
          "AddressStorageArray_IndexOutOfBounds(uint256,uint256)",
          ["uint256", "uint256"],
          [1, 0],
        ),
      ));
    await test("AddressStorageArray.insert.appendAndMiddle", async () => {
      await (await harness.insert(a, 0)).wait();
      await (await harness.insert(c, 1)).wait();
      await (await harness.insert(b, 1)).wait();
      assert.deepEqual(
        Array.from(await harness.addresses()),
        [a, b, c],
        "insertion must preserve order",
      );
    });
    await test("AddressStorageArray.remove.middle", async () => {
      assert.equal(
        await harness.remove.staticCall(1),
        b,
        "removed address mismatch",
      );
      await (await harness.remove(1)).wait();
      assert.deepEqual(
        Array.from(await harness.addresses()),
        [a, c],
        "removal must preserve remaining order",
      );
    });
    await test("AddressStorageArray.remove.firstAndLast", async () => {
      await (await harness.remove(0)).wait();
      await (await harness.remove(0)).wait();
      assert.deepEqual(
        Array.from(await harness.addresses()),
        [],
        "array must be empty",
      );
    });
  } finally {
    await rpc.disconnect();
  }
  const output = {
    compiler: solc.version(),
    evm: "Ganache 7.9.2 / Shanghai",
    scope: "7 original libraries; does not run existing Foundry tests",
    passed: results.filter((x) => x.status === "PASS").length,
    failed: results.filter((x) => x.status === "FAIL").length,
    results,
  };
  fs.writeFileSync(
    path.join(__dirname, "foundation-results.json"),
    JSON.stringify(output, null, 2) + "\n",
  );
  console.log(
    JSON.stringify({
      passed: output.passed,
      failed: output.failed,
      failures: results.filter((x) => x.status === "FAIL"),
    }),
  );
  process.exitCode = output.failed ? 1 : 0;
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
