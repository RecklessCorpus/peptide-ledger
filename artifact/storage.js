/* ---------- storage ---------- */
function loadLocal(){
  try{var raw=lsGet(LS_KEY);if(raw){var o=JSON.parse(raw);S.vials=o.vials||[];S.doses=o.doses||[];S.schedules=o.schedules||[];S.checkins=o.checkins||[];S.water=o.water||[];S.settings=Object.assign({syringe:100},o.settings||{})}}catch(e){}
  try{var p=lsGet(PREF_KEY);if(p)Object.assign(prefs,JSON.parse(p))}catch(e){}
}
function saveLocal(){lsSet(LS_KEY,JSON.stringify(S))}
function savePrefs(){lsSet(PREF_KEY,JSON.stringify(prefs))}

var base=null, synced=false, gotV=false, gotD=false, gotC=false, remoteV=null, remoteM={}, remoteC=[];
var dirtyV=false, dirtyC=false, dirtyM={}, flushTimer=null, chain=Promise.resolve(), flushing=false, lastWrite=0;
function setSync(kind,text){var el=$('#sync');el.className='chip '+(kind||'');$('span',el).textContent=text}
function persist(opts){
  opts=opts||{};saveLocal();if(!base)return;
  if(opts.vials)dirtyV=true;if(opts.checkins)dirtyC=true;(opts.months||[]).forEach(function(m){dirtyM[m]=1});
  lastWrite=Date.now();setSync('acc','Saving…');clearTimeout(flushTimer);
  flushTimer=setTimeout(function(){chain=chain.then(flush)},350);
}
async function flush(){
  flushing=true;
  try{
    if(dirtyV){dirtyV=false;await base.set({v:1,vials:S.vials,schedules:S.schedules,water:S.water,settings:S.settings,updated:Date.now()})}
    if(dirtyC){dirtyC=false;await base.collection('progress').doc('checkins').set({items:S.checkins})}
    var ms=Object.keys(dirtyM);dirtyM={};
    for(var i=0;i<ms.length;i++){
      var m=ms[i];var items=S.doses.filter(function(d){return monthOf(d.ts)===m});
      var ref=base.collection('doses').doc(m);
      if(items.length)await ref.set({items:items});else await ref.delete();
    }
    setSync('ok','Synced');
  }catch(e){
    setSync('crit','Not saved');
    dirtyV=true;dirtyC=true;S.doses.forEach(function(d){dirtyM[monthOf(d.ts)]=1});
  }
  flushing=false;lastWrite=Date.now();
}
function applyRemote(){
  if(!gotV||!gotD||!gotC)return;
  // never let an older cloud copy overwrite changes that are still being saved
  if(synced&&(dirtyV||dirtyC||Object.keys(dirtyM).length||flushing||Date.now()-lastWrite<3000))return;
  var rv=remoteV||{vials:[],settings:null};
  var rd=[];Object.keys(remoteM).forEach(function(k){rd=rd.concat(remoteM[k])});
  if(!synced&&!rv.vials.length&&!rd.length&&!remoteC.length&&!(rv.schedules||[]).length&&!(rv.water||[]).length&&(S.vials.length||S.doses.length||S.schedules.length||S.checkins.length||S.water.length)){
    synced=true;dirtyV=true;dirtyC=true;S.doses.forEach(function(d){dirtyM[monthOf(d.ts)]=1});
    persist({vials:true});return;
  }
  synced=true;
  // cloud data arrives frozen (read-only), so work on a plain copy
  var cp=function(x){return JSON.parse(JSON.stringify(x))};
  S.vials=cp(rv.vials||[]);S.doses=cp(rd).sort(function(a,b){return a.ts<b.ts?1:-1});
  if(rv.settings)S.settings=Object.assign({syringe:100},cp(rv.settings));
  S.schedules=cp(rv.schedules||[]);S.water=cp(rv.water||[]);S.checkins=cp(remoteC||[]).sort(function(a,b){return a.ts<b.ts?1:-1});
  saveLocal();setSync('ok','Synced');renderAll();
}
async function initCloud(){
  try{
    var c=window.claude;if(!c||!c.use)return;
    var r=await Promise.all([c.use('db'),c.use('user')]);
    var db=r[0],user=r[1];if(!db||!user)return;
    var id=await user.id();if(!id)return;
    base=db.doc('data/users/'+id+'/ledger');
    setSync('acc','Connecting…');
    var t=setTimeout(function(){if(!synced)setSync('warn','Offline copy')},10000);
    base.onSnapshot(function(snap){
      if(snap.metadata.hasPendingWrites)return;
      if(snap.metadata.fromCache&&!synced)return;
      remoteV=snap.exists?snap.data():null;gotV=true;clearTimeout(t);applyRemote();
    },function(){setSync('crit','Not saved')});
    base.collection('doses').onSnapshot(function(qs){
      if(qs.metadata.hasPendingWrites)return;
      if(qs.metadata.fromCache&&!synced)return;
      remoteM={};qs.docs.forEach(function(d){remoteM[d.id]=(d.data()||{}).items||[]});gotD=true;applyRemote();
    },function(){setSync('crit','Not saved')});
    base.collection('progress').doc('checkins').onSnapshot(function(snap){
      if(snap.metadata.hasPendingWrites)return;
      if(snap.metadata.fromCache&&!synced)return;
      remoteC=snap.exists?((snap.data()||{}).items||[]):[];gotC=true;applyRemote();
    },function(){setSync('crit','Not saved')});
  }catch(e){base=null}
}

