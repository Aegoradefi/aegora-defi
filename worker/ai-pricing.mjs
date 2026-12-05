// USD cents per answer. The AGR illustration uses the BOT regular offering price,
// with 1 USDT valued at 1 USD and AGR quantities rounded down to 9 decimals.
const feeCents = 10;
const agrPriceCents = 1200;
const agrUnits = Math.floor(feeCents * 1_000_000_000 / agrPriceCents);

export const answerFee = Object.freeze({usdCents:feeCents, agrPriceCents, agrUnits});

// Standard short-context text rates in US dollars per million tokens.
export const gptReference = Object.freeze({
  asOf:'2026-12-05',
  source:'https://developers.openai.com/api/docs/pricing',
  models:[
    {name:'GPT-6.2 Sol',input:2,output:10},
    {name:'GPT-6.2 Astra',input:8,output:40}
  ]
});
