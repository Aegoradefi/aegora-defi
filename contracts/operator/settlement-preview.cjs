// Internal BOT ILO settlement preview. All amounts use BOT USDT base units.
'use strict';

const { parseUnits, formatUnits } = require('ethers');

function splitSettlement(gross, referralAccrued) {
  if (gross < 0n || referralAccrued < 0n || referralAccrued > gross / 10n) {
    throw new RangeError('Invalid gross receipts or aggregate accrued referral amount');
  }

  const treasury = gross / 4n;
  const investmentBeforeTransfer = gross - treasury;
  const allowances = gross / 4n;
  const investmentAfterTransfer = investmentBeforeTransfer - allowances;
  return {
    treasury, investmentBeforeTransfer, allowances, investmentAfterTransfer,
    referralAccrued,
    allowanceUnassigned: allowances - referralAccrued,
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    if (args.length !== 2) {
      throw Error('Usage: npm run preview:settlement -- <successful ILO gross> <total referral accrued>');
    }
    const [gross, referral] = args.map(value => {
      if (!/^\d+(?:\.\d{1,6})?$/.test(value)) throw Error('Enter BOT USDT amounts to at most six decimal places.');
      return parseUnits(value, 6);
    });
    const preview = splitSettlement(gross, referral);
    const printable = Object.fromEntries(Object.entries(preview).map(([key, value]) => [key, formatUnits(value, 6)]));
    console.log(JSON.stringify(printable, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { splitSettlement };
