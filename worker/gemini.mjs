export async function askGemini(env, prompt, language, send = fetch) {
  const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
  const response = await send(endpoint, {
    method: 'POST',
    headers: {'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      systemInstruction: {parts:[{text:'You are Aegora AI. Answer the question in '+language+'. You cannot see wallet balances, access private accounts, sign transactions or move funds. Do not request private keys or seed phrases.'}]},
      contents: [{role:'user',parts:[{text:prompt}]}],
      generationConfig: {maxOutputTokens:1024}
    })
  });
  if (!response.ok) throw Error('provider');
  const candidate = (await response.json()).candidates?.[0];
  const answer = candidate?.content?.parts?.filter(part=>!part.thought && typeof part.text==='string').map(part=>part.text).join('').trim();
  if (!answer || !['STOP','MAX_TOKENS'].includes(candidate.finishReason)) throw Error('no_answer');
  return answer;
}
