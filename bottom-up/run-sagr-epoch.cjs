const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ganache = require("ganache");
const solc = require("solc");
const { BrowserProvider, ContractFactory, formatUnits, parseUnits } = require("ethers");

const root = path.resolve(__dirname, "..");
const agrFile = "contracts/AGR.sol";
const treasuryFile = "contracts/treasury/AegisTreasury.sol";
const stakingFile = "contracts/staking/AegisStaking.sol";
const receiptFile = "contracts/staking/sAGR.sol";
const distributorFile = "contracts/staking/AegisDistributor.sol";
const proxyFile = "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

function compile() {
  const read = (name) => fs.readFileSync(
    name.startsWith("@") ? require.resolve(name) : path.join(root, name), "utf8",
  );
  const input = {
    language: "Solidity",
    sources: Object.fromEntries(
      [agrFile, treasuryFile, stakingFile, receiptFile, distributorFile, proxyFile].map((name) => [name, { content: read(name) }]),
    ),
    settings: {
      evmVersion: "shanghai",
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), {
    import: (name) => {
      try {
        return { contents: read(name) };
      } catch (error) {
        return { error: error.message };
      }
    },
  }));
  const errors = (output.errors || []).filter((error) => error.severity === "error");
  assert.equal(errors.length, 0, errors.map((error) => error.formattedMessage).join("\n"));
  return output.contracts;
}

async function main() {
  const contracts = compile();
  const rpc = ganache.provider({
    chain: { chainId: 31337, hardfork: "shanghai", time: new Date("2026-01-01T00:00:00Z") },
    miner: { timestampIncrement: 0 },
    logging: { quiet: true },
    wallet: { deterministic: true },
  });

  try {
    const provider = new BrowserProvider(rpc);
    provider.pollingInterval = 20;
    const admin = await provider.getSigner(0);
    const trader = await provider.getSigner(1);
    const rewardManager = await provider.getSigner(2);
    const [adminAddress, traderAddress, managerAddress] = await Promise.all(
      [admin, trader, rewardManager].map((signer) => signer.getAddress()),
    );

    function factory(file, name) {
      const artifact = contracts[file][name];
      return new ContractFactory(artifact.abi, artifact.evm.bytecode.object, admin);
    }

    async function deployInitialized(contractFactory, args) {
      const implementation = await contractFactory.deploy();
      await implementation.waitForDeployment();
      const init = contractFactory.interface.encodeFunctionData("initialize", args);
      const proxy = await factory(proxyFile, "ERC1967Proxy").deploy(
        await implementation.getAddress(), init,
      );
      await proxy.waitForDeployment();
      return { implementation, contract: contractFactory.attach(await proxy.getAddress()) };
    }

    const { implementation, contract: agr } = await deployInitialized(
      factory(agrFile, "AGR"), [adminAddress],
    );
    const { contract: treasury } = await deployInitialized(
      factory(treasuryFile, "AegisTreasury"), [adminAddress, await agr.getAddress()],
    );
    const send = async (transaction) => (await transaction).wait();
    const epochLength = 8n * 60n * 60n;
    const latest = await rpc.request({ method: "eth_getBlockByNumber", params: ["latest", false] });
    const firstEnd = BigInt(latest.timestamp) + 60n;
    const { contract: receipt } = await deployInitialized(
      factory(receiptFile, "sAGR"), [adminAddress, await treasury.getAddress(), parseUnits("1", 9)],
    );
    const { contract: staking } = await deployInitialized(
      factory(stakingFile, "AegisStaking"),
      [adminAddress, await agr.getAddress(), await receipt.getAddress(), epochLength, 1n, firstEnd],
    );
    const stakingAddress = await staking.getAddress();
    const { contract: distributor } = await deployInitialized(
      factory(distributorFile, "AegisDistributor"),
      [adminAddress, await treasury.getAddress(), await agr.getAddress(), stakingAddress],
    );
    const rewardRole = await treasury.REWARD_MANAGER_ROLE();
    await send(agr.grantRole(await agr.MINTER_ROLE(), await treasury.getAddress()));
    await send(treasury.grantRole(rewardRole, managerAddress));
    await send(treasury.grantRole(rewardRole, await distributor.getAddress()));
    await send(receipt.setStakingContract(stakingAddress));
    await send(staking.setDistributor(await distributor.getAddress()));
    const rate = 2700n;
    const denominator = await distributor.RATE_DENOMINATOR();
    assert.equal(denominator, 1_000_000n);
    await send(distributor.addRecipient(stakingAddress, rate));

    const principal = parseUnits("10000", 9);
    await send(treasury.connect(rewardManager).mint(traderAddress, principal));
    await send(agr.connect(trader).approve(stakingAddress, principal));
    await send(staking.connect(trader).stake(traderAddress, principal, true));
    assert.equal(await receipt.symbol(), "sAGR");
    assert.equal(await agr.balanceOf(traderAddress), 0n);
    assert.equal(await receipt.balanceOf(traderAddress), principal);
    assert.equal((await staking.epoch())[0], epochLength);
    await assert.rejects(receipt.connect(trader).rebase.staticCall(1n, 1n), { code: "CALL_EXCEPTION" });
    console.log("PASS stake 10000 AGR for 10000 sAGR");

    async function clock(timestamp) {
      await rpc.request({ method: "evm_setTime", params: [Number(timestamp * 1000n)] });
      await rpc.request({ method: "evm_mine", params: [] });
      const block = await rpc.request({ method: "eth_getBlockByNumber", params: ["latest", false] });
      assert.equal(BigInt(block.timestamp), timestamp);
    }

    await clock(firstEnd);
    await send(staking.connect(trader).rebase());
    assert.equal(await receipt.balanceOf(traderAddress), principal);
    assert.equal((await staking.epoch()).distribute, principal * rate / denominator);
    console.log("PASS initial epoch queues rewards for next rebase");

    let expected = principal;
    const balances = [];
    for (let cycle = 1n; cycle <= 3n; cycle++) {
      const end = firstEnd + epochLength * cycle;
      const epoch = await staking.epoch();
      assert.equal(epoch.end, end);
      await clock(end - 1n);
      await send(staking.connect(trader).rebase());
      assert.equal((await staking.epoch()).number, epoch.number);
      assert.equal(await receipt.balanceOf(traderAddress), expected);

      await clock(end);
      assert.equal(await receipt.balanceOf(traderAddress), expected, "time alone cannot rebase");
      const transaction = await send(staking.connect(trader).rebase());
      const block = await rpc.request({
        method: "eth_getBlockByNumber", params: ["0x" + transaction.blockNumber.toString(16), false],
      });
      assert.equal(BigInt(block.timestamp), end, "rebase must execute at the boundary");
      assert.equal((await staking.epoch()).number, epoch.number + 1n);
      expected += expected * rate / denominator;
      assert.equal(await receipt.balanceOf(traderAddress), expected);
      await send(staking.connect(trader).rebase());
      assert.equal((await staking.epoch()).number, epoch.number + 1n);
      assert.equal(await receipt.balanceOf(traderAddress), expected);
      balances.push({ hours: Number(cycle) * 8, sAGR: formatUnits(expected, 9) });
    }

    await send(receipt.connect(trader).approve(stakingAddress, expected));
    await send(staking.connect(trader).unstake(traderAddress, expected, false));
    assert.equal(await receipt.balanceOf(traderAddress), 0n);
    assert.equal(await agr.balanceOf(traderAddress), expected);
    console.log("PASS unstake principal and three applied rewards");
    console.table(balances);
  } finally {
    await rpc.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
