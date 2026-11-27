const address = /^0x[0-9a-fA-F]{40}$/;
function readAddress(params, keys) {
  const values = keys.flatMap(key => params.getAll(key));
  if (!values.length) return null;
  if (values.some(value => !address.test(value) || /^0x0{40}$/i.test(value) ||
      value.toLowerCase() !== values[0].toLowerCase())) throw Error('Invalid address');
  return values[0];
}
export function readInvite(url) {
  return { ref: readAddress(url.searchParams, ['ref','recommId']), project: readAddress(url.searchParams, ['project']) };
}
export function routeUrl(source, route, {ref,project} = {}, hash = '') {
  const next = new URL(source);
  const locale = next.pathname.match(/^\/(ko|fr|ja|ru|zh)(?=\/|$)/);
  next.pathname = (locale ? locale[0] : '') + '/' + route + '/';
  next.search = '';
  next.hash = hash;
  if (project) next.searchParams.set('project',project);
  if (ref) next.searchParams.set('ref',ref);
  return next;
}

// Match AgsProject.subscribe's six-decimal USDT input and nine-decimal AGS output.
export function estimateAgs(input,stage) {
  const value=input.trim().replace(',','.');
  if (!Number.isInteger(stage) || stage<1 || stage>10 || !/^\d{1,15}(?:\.\d{1,6})?$/.test(value)) return null;
  const [whole,fraction='']=value.split('.');
  const paid=BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'));
  return paid<100000000n ? null : paid*BigInt(11-stage)*1000000000n/12000000n;
}
