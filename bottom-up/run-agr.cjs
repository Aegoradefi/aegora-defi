const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ganache = require("ganache");
const solc = require("solc");
const { BrowserProvider, ContractFactory, formatUnits, parseUnits } = require("ethers");

const root = path.resolve(__dirname, "..");
const agrFile = "contracts/AGR.sol";
const treasuryFile = "contracts/treasury/AegisTreasury.sol";
const proxyFile = "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

function compile() {
  const read = (name) => fs.readFileSync(
    name.startsWith("@") ? require.resolve(name) : path.join(root, name), "utf8",
  );
  const input = {
    language: "Solidity",
    sources: Object.fromEntries(
      [agrFile, treasuryFile, proxyFile].map((name) => [name, { content: read(name) }]),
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
    chain: { chainId: 31337, hardfork: "shanghai" },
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
    const minter = await agr.MINTER_ROLE();
    const rewardRole = await treasury.REWARD_MANAGER_ROLE();
    assert.equal(await agr.name(), "Aegora");
    assert.equal((await agr.eip712Domain()).name, "Aegora");
    assert.equal(await agr.symbol(), "AGR");
    assert.equal(await agr.decimals(), 9n);
    assert.equal(await agr.totalSupply(), 0n);
    console.log("PASS token metadata and zero initial supply");

    await assert.rejects(implementation.initialize.staticCall(adminAddress), { code: "CALL_EXCEPTION" });
    await assert.rejects(agr.initialize.staticCall(adminAddress), { code: "CALL_EXCEPTION" });
    console.log("PASS implementation and proxy initialization locks");

    await (await agr.grantRole(minter, await treasury.getAddress())).wait();
    await (await treasury.grantRole(rewardRole, managerAddress)).wait();
    await assert.rejects(agr.mint.staticCall(traderAddress, 1n), { code: "CALL_EXCEPTION" });
    await assert.rejects(agr.connect(rewardManager).mint.staticCall(traderAddress, 1n), { code: "CALL_EXCEPTION" });
    await assert.rejects(treasury.connect(trader).mint.staticCall(traderAddress, 1n), { code: "CALL_EXCEPTION" });
    console.log("PASS direct mint and unauthorized Treasury mint rejected");

    const supply = parseUnits("10000", 9);
    const receipt = await (await treasury.connect(rewardManager).mint(traderAddress, supply)).wait();
    assert.equal(await agr.balanceOf(traderAddress), supply);
    assert.equal(await agr.totalSupply(), supply);
    assert.equal(await treasury.baseSupply(), supply);
    assert.equal(await treasury.totalReserves(), 0n);
    console.log("PASS Treasury mints 10000 AGR without a reserve deposit");

    const transferred = parseUnits("25", 9);
    await (await agr.connect(trader).transfer(adminAddress, transferred)).wait();
    assert.equal(await agr.balanceOf(traderAddress), supply - transferred);
    assert.equal(await agr.balanceOf(adminAddress), transferred);
    assert.equal(await agr.totalSupply(), supply);
    console.log("PASS transfer preserves total supply");

    console.log(JSON.stringify({
      network: "in-memory Ganache",
      chainId: 31337,
      agr: await agr.getAddress(),
      treasury: await treasury.getAddress(),
      mintTransaction: receipt.hash,
      mintedAgr: formatUnits(supply, 9),
      traderBalance: formatUnits(await agr.balanceOf(traderAddress), 9),
    }, null, 2));
  } finally {
    await rpc.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
