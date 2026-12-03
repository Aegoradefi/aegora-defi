// Local design only: not imported by browser builds, no contract or chain effects.
const choices=new Set(['for','against','abstain']);
const validBps=n=>Number.isInteger(n)&&n>=0&&n<=10000;
export function createWithdrawalLimitDraft({currentBps,proposedBps,opensAt,closesAt}){
  if(!validBps(currentBps)||!validBps(proposedBps)||currentBps===proposedBps)
    throw new RangeError('Provide two different percentages in basis points');
  if(!Number.isSafeInteger(opensAt)||!Number.isSafeInteger(closesAt)||opensAt<0||closesAt<=opensAt)
    throw new RangeError('Invalid proposal window');
  return Object.freeze({currentBps,proposedBps,opensAt,closesAt,votes:Object.freeze([])});
}
export function addLocalVote(draft,{voter,choice,now}){
  if(!Number.isSafeInteger(now)||now<draft.opensAt||now>=draft.closesAt) throw new Error('Voting closed');
  if(typeof voter!=='string'||!/^0x[0-9a-fA-F]{40}$/.test(voter)||!choices.has(choice)) throw new Error('Invalid vote');
  voter=voter.toLowerCase();
  if(draft.votes.some(x=>x.voter===voter)) throw new Error('Already voted');
  return Object.freeze({...draft,votes:Object.freeze([...draft.votes,Object.freeze({voter,choice})])});
}
export function localVoteCounts(draft){
  const totals={for:0,against:0,abstain:0};
  for(const {choice} of draft.votes) totals[choice]++;
  return totals;
}
