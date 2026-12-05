const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const ganache = require('ganache');
const { ethers } = require('ethers');

const root = path.resolve(__dirname, '..');
const harness = `
pragma solidity 0.8.24;
import "./OfferingAllocation.sol";
contract AllocationHarness {
    function quote(uint256 paid, uint256 paymentLot, uint256 rewardLot) external pure returns (uint256) {
        return OfferingAllocation.quote(paid, paymentLot, rewardLot);
    }
    function unlocked(uint256 total, uint64 start, uint64 cliff, uint64 now_) external pure returns (uint256) {
        return OfferingAllocation.unlocked(total, start, cliff, now_);
    }
}`;
const compiled = JSON.parse(solc.compile(JSON.stringify({
    language: 'Solidity',
    sources: { 'Harness.sol': { content: harness } },
    settings: { evmVersion: 'shanghai', outputSelection: { '*': { '*': ['abi','evm.bytecode.object'] } } }
}), { import(file) {
    const source = file.startsWith('@') ? require.resolve(file) : path.join(root, file);
    return { contents: fs.readFileSync(source, 'utf8') };
} }));
assert.deepEqual((compiled.errors || []).filter(e => e.severity === 'error'), []);
const artifact = compiled.contracts['Harness.sol'].AllocationHarness;
const day = 86400;
const timestamp = date => Date.parse(date) / 1000;
const start = timestamp('2026-12-05T00:00:00Z');
const cliff = timestamp('2028-12-05T00:00:00Z');

for (const [name, chainId, decimals] of [['BOT',677,6], ['Polygon',137,6], ['BNB',56,18]]) {
    test(name + ' installment arithmetic in native token units and unlock boundaries', async t => {
        const rpc = ganache.provider({ chain: { chainId }, wallet: { deterministic: true }, logging: { quiet: true } });
        const provider = new ethers.BrowserProvider(rpc, undefined, { pollingInterval: 20 });
        t.after(async () => { provider.destroy(); await rpc.disconnect(); });
        const factory = new ethers.ContractFactory(artifact.abi, artifact.evm.bytecode.object, await provider.getSigner());
        const calc = await factory.deploy();
        await calc.waitForDeployment();
        const price = ethers.parseUnits('24', decimals);
        const reward = ethers.parseUnits('1', 9);
        for (const lot of [reward, 4n * reward, 24n * reward]) {
            assert.equal(await calc.quote(price, price, lot), lot);
            assert.equal(await calc.quote(price / 2n, price, lot), lot / 2n);
        }
        const total = 24n * reward;
        assert.equal(await calc.unlocked(total,start,cliff,start-1),0n);
        assert.equal(await calc.unlocked(total,start,cliff,start),12n * reward);
        assert.equal(await calc.unlocked(total,start,cliff,start + 180 * day),13504155124n);
        assert.equal(await calc.unlocked(total,start,cliff,start + 360 * day),18n * reward);
        assert.equal(await calc.unlocked(total,start,cliff,cliff-1),18n * reward);
        assert.equal(await calc.unlocked(total,start,cliff,cliff),total);
        assert.equal(await calc.unlocked(7n,start,cliff,cliff),7n);
        await assert.rejects(calc.unlocked(total,start,start+day,start));
    });
}
