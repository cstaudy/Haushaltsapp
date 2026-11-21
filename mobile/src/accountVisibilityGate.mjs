// Read-only display gate. The server must independently authorize every request.
// Never infer permission from account name, a local household ID, or cached membership.
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const deny=reason=>Object.freeze({allowed:false,reason});
export function authorizeAccountVisibility({account,authenticatedUserId,authorizedHouseholds,requestedScope,sessionVerified=false}={}){
 if(sessionVerified!==true||!validId(authenticatedUserId))return deny('unverified_identity');
 if(!plain(account)||!validId(account.id)||!['private','shared'].includes(account.scope))return deny('invalid_account');
 if(requestedScope!==account.scope)return deny('scope_mismatch');
 if(account.scope==='private'){
  if(!validId(account.owner_user_id)||account.owner_user_id!==authenticatedUserId||
     account.household_id!==null)return deny('private_owner_mismatch');
  return Object.freeze({allowed:true,reason:'private_owner'});
 }
 if(account.owner_user_id!==null||!validId(account.household_id))return deny('invalid_shared_ownership');
 if(!Array.isArray(authorizedHouseholds))return deny('missing_membership_snapshot');
 const matches=authorizedHouseholds.filter(h=>plain(h)&&h.id===account.household_id);
 if(matches.length!==1||!['owner','admin','member'].includes(matches[0].role)||
    matches[0].verified!==true)return deny('membership_missing_or_unverified');
 return Object.freeze({allowed:true,reason:'verified_shared_membership'});
}
export function filterVisibleAccounts(accounts,context){
 if(!Array.isArray(accounts))return Object.freeze([]);
 // One malformed row must never leak into a view or silently alter the rest.
 const visible=accounts.filter(account=>authorizeAccountVisibility({...context,account,requestedScope:account?.scope}).allowed);
 return Object.freeze(visible);
}
