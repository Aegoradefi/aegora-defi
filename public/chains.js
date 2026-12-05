'use strict';
globalThis.AegoraRevenueWallet = '0x524b999661CA6b83d39c03c79Cb279aB634f9598';
globalThis.AegoraChains = (() => {
  // The asset identifier is chain + contract (or Move coin type). Symbols are display metadata.
  const evmToken = (symbol, name, address, decimals) => ({
    symbol, name, address: ethers.getAddress(address.toLowerCase()), decimals
  });
  return {
    bnb: {
      name: 'BNB Smart Chain', id: 56n, gas: 'BNB', rpc: 'https://bsc-dataseed.bnbchain.org',
      explorer: 'https://bscscan.com',
      assets: [
        evmToken('USDT', 'Binance-Peg USDT', '0x55d398326f99059ff775485246999027b3197955', 18),
        evmToken('USDC', 'Binance-Peg USDC', '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d', 18)
      ]
    },
    polygon: {
      name: 'Polygon PoS', id: 137n, gas: 'POL', rpc: 'https://polygon-bor-rpc.publicnode.com',
      explorer: 'https://polygonscan.com',
      assets: [
        evmToken('USDT', 'USDT0', '0xc2132d05d31c914a87c6611c10748aeb04b58e8f', 6),
        evmToken('USDC', '네이티브 USDC', '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359', 6)
      ]
    },
    bot: {
      name: 'BOT Chain', id: 677n, gas: 'BOT', rpc: 'https://rpc.botchain.ai',
      explorer: 'https://scan.botchain.ai',
      assets: [evmToken('USDT', 'BOT USDT', '0xababc7ddc03e501d190c676bf3d92ef0e6e87a3c', 6)]
    },
    sui: {
      name: 'Sui', genesis: '4btiuiMPvEENsttpZC7CZ53DruC3MAgfznDbASZ7DR6S', gas: 'SUI', rpc: 'https://graphql.mainnet.sui.io/graphql',
      explorer: 'https://suiscan.xyz/mainnet', gasType: '0x2::sui::SUI',
      assets: [
        {symbol: 'USDT', name: 'Sui Bridge USDT', decimals: 6,
          type: '0x375f70cf2ae4c00bf37117d0c85a2c71545e6ee05c4a5c7d282cd66a4504b068::usdt::USDT'},
        {symbol: 'USDT', name: 'Wormhole USDT (wUSDT)', decimals: 6,
          type: '0xc060006111016b8a020ad5b33834984a437aaa7d3c74c18e09a95d48aceab08c::coin::COIN'},
        {symbol: 'USDC', name: '네이티브 USDC', decimals: 6,
          type: '0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC'}
      ]
    }
  };
})();
