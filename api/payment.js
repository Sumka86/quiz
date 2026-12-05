'use strict';
// Usions Wallet: prepare -> native confirmation -> verify pending -> unique receipt claim -> settle.
// MongoDB is used ONLY for the payment ledger, not multiplayer, questions or rankings.
const {createHash}=require('node:crypto');
const ROOT='https://mobile.mongolai.mn';
const hash=s=>createHash('sha256').update(s).digest('hex');
let connection;
async function mongoStore(){
 if(!connection)connection=(async()=>{
  const {MongoClient}=require('mongodb');
  const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:6000,connectTimeoutMS:6000});
  try{await client.connect();const db=client.db(process.env.MONGODB_DB||'50_saya');const c=db.collection('wallet_intents_v60');
   await c.createIndex({receiptHash:1},{unique:true,sparse:true});
   return {
    ready:()=>db.command({ping:1}),
    get:id=>c.findOne({_id:id}),
    prepare:async row=>{try{await c.insertOne(row)}catch(e){if(e.code!==11000)throw e}return c.findOne({_id:row._id})},
    bind:async(id,receiptHash)=>{try{await c.updateOne({_id:id,receiptHash:{$exists:false}},{$set:{receiptHash,state:'pending',boundAt:new Date()}})}catch(e){if(e.code!==11000)throw e}return c.findOne({_id:id})},
    mark:(id,state,tx)=>c.updateOne({_id:id},{$set:{state,txId:tx||null,updatedAt:new Date()}})
   };
  }catch(e){await client.close().catch(()=>{});throw e}
 })().catch(e=>{connection=null;throw e});
 return connection;
}
function settings(){
 const raw=process.env.USIONS_CREDITS_PER_100_MNT;
 const amount=Number(raw||'100');const service=(process.env.USIONS_SERVICE_ID||process.env.USION_SERVICE_ID||'').trim();
 const missing=[];if(!service)missing.push('USIONS_SERVICE_ID');if(!process.env.MONGODB_URI?.trim())missing.push('MONGODB_URI');
 if(!Number.isSafeInteger(amount)||amount<=0||!raw?.trim())missing.push('USIONS_CREDITS_PER_100_MNT');
 // No separate activation setting is required once the owner has supplied the actual price and settlement settings.
 // An explicit false remains an emergency stop. Existing explicit true is supported.
 const valid=missing.length===0;const enabled=valid&&(!process.env.PAYMENTS_ENABLED||process.env.PAYMENTS_ENABLED==='true');
 return {amount,service,enabled,valid,missing};
}

function validPlan(plan,action){if(typeof plan!=='string'||plan.length>32768)return false;try{const {snapshot:s,q}=JSON.parse(plan);return s?.questionCount===10&&Number.isInteger(s.campaignStage)&&s.campaignStage>=1&&s.campaignStage<=100&&Number.isInteger(s.round)&&s.round>=0&&s.round<10&&Number.isInteger(s.swaps)&&s.swaps>=0&&s.swaps<=3&&Number.isInteger(s.retries)&&s.retries>=0&&s.retries<=3&&typeof q?.id==='string'&&typeof q.c==='string'&&Array.isArray(q.w)&&q.w.length===3&&!q.w.includes(q.c)&& (action==='swap'?s.swaps<3&&s.balance>0&&s.balance<=50:s.retries<3&&s.balance===0&&s.checkpoint>0&&s.checkpoint<=50)}catch{return false}}
function createHandler(storeFactory=mongoStore,fetcher=(...a)=>fetch(...a)){
 async function post(path,body){const r=await fetcher(ROOT+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});let data={};try{data=await r.json()}catch{}return {ok:r.ok,status:r.status,data}}
 return async function handler(req,res){
  const origin=req.headers?.origin;const allowed=(process.env.PAYMENT_ALLOWED_ORIGINS||'*').split(',').map(s=>s.trim());
  if(origin){if(!allowed.includes('*')&&!allowed.includes(origin))return res.status(403).json({ok:false,code:'origin'});res.setHeader('Access-Control-Allow-Origin',allowed.includes('*')?'*':origin);res.setHeader('Vary','Origin')}
  res.setHeader('Access-Control-Allow-Methods','POST, GET, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Max-Age','600');
  if(req.method==='OPTIONS')return res.status(204).end();res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
  const out=(n,o)=>res.status(n).json(o);const fail=(n,code)=>{if(n>=500)console.warn('[50 САЯ payment]',code);return out(n,{ok:false,code})};const cfg=settings();
  if(req.method==='GET')return out(200,{ok:true,configured:cfg.valid&&cfg.enabled,version:'6.6',ledger:!!process.env.MONGODB_URI,missing:cfg.missing,enabled:cfg.enabled});
  if(req.method!=='POST')return fail(405,'method');if(!cfg.valid)return fail(503,'configuration');
  let b=req.body;if(typeof b==='string')try{b=JSON.parse(b)}catch{return fail(400,'invalid')}if(!b||typeof b!=='object')return fail(400,'invalid');
  const {step,token,receipt,intent,action,plan,credits}=b;if(typeof token!=='string'||!token||token.length>8192)return fail(401,'auth');
  try{
   const auth=await post('/iframe/verify-token',{token,expected_service_id:cfg.service});const u=auth.data;
   if(!auth.ok||!u.user_id)return fail(auth.status>=500?502:401,auth.status>=500?'network':'auth');
   const uid=String(u.user_id);if(u.is_guest||uid.startsWith('guest_'))return fail(403,'guest');
   if(step==='config'){if(!cfg.enabled)return fail(503,'disabled');try{await (await storeFactory()).ready()}catch{return fail(503,'ledger')}return out(200,{ok:true,credits:cfg.amount,price:100,service:cfg.service,userId:uid})}
   if(!['prepare','complete','direct'].includes(step)||!['swap','retry'].includes(action)||typeof intent!=='string'||!/^[a-zA-Z0-9-]{16,100}$/.test(intent)||!validPlan(plan,action))return fail(400,'invalid');
   const id=hash(JSON.stringify([cfg.service,uid,intent]));const planHash=hash(plan);let store;try{store=await storeFactory()}catch{return fail(503,'ledger')}
   if(step==='prepare'){
    if(!cfg.enabled)return fail(503,'disabled');
    const row=await store.prepare({_id:id,uid,service:cfg.service,action,planHash,amount:cfg.amount,state:'prepared',createdAt:new Date()});
    if(!row||row.planHash!==planHash||row.action!==action||row.amount!==cfg.amount)return fail(409,'intent');
    return out(200,{ok:true,credits:row.amount});
   }
   if(typeof receipt!=='string'||receipt.length<20||receipt.length>8192)return fail(400,'receipt');
   let row=await store.get(id);
   // Direct flow: authenticate and claim the genuine receipt before settlement.
   // A paid receipt can be completed even if the emergency stop was turned on afterwards.
   if(!row&&step==='direct'){
    if(credits!==cfg.amount)return fail(409,'price');
    const v=await post('/wallet/receipt/verify-pending',{receipt_token:receipt,expected_service_id:cfg.service,expected_amount:cfg.amount});const d=v.data;
    if(!v.ok||d.valid!==true||String(d.user_id)!==uid||Number(d.amount)!==cfg.amount||d.status!=='pending'){
     // Another request for the same intent might already have claimed the receipt.
     row=await store.get(id);if(!row||row.receiptHash!==hash(receipt))return fail(v.status>=500?502:409,v.status>=500?'network':'receipt');
    }else row=await store.prepare({_id:id,uid,service:cfg.service,action,planHash,amount:cfg.amount,state:'prepared',createdAt:new Date()});
   }
   if(!row||row.planHash!==planHash||row.action!==action||row.uid!==uid||row.service!==cfg.service)return fail(409,'intent');
   const receiptHash=hash(receipt);
   if(row.receiptHash&&row.receiptHash!==receiptHash)return fail(409,'receipt');
   if(row.state==='refunded')return fail(409,'refunded');
   if(row.state==='settled'&&row.receiptHash===receiptHash)return out(200,{ok:true,restored:true});
   if(!row.receiptHash){
    const v=await post('/wallet/receipt/verify-pending',{receipt_token:receipt,expected_service_id:row.service,expected_amount:row.amount});const d=v.data;
    if(!v.ok||d.valid!==true||String(d.user_id)!==uid||Number(d.amount)!==row.amount||d.status!=='pending'){
     // A concurrent completion may already have bound and settled the same receipt.
     const latest=await store.get(id);if(latest?.receiptHash!==receiptHash)return fail(v.status>=500?502:409,v.status>=500?'network':'receipt');row=latest;
    }else row=await store.bind(id,receiptHash);
    if(row?.receiptHash!==receiptHash)return fail(409,'receipt');
   }
   if(row.state==='refunded')return fail(409,'refunded');if(row.state==='settled')return out(200,{ok:true,restored:true});
   // Only a verified, uniquely bound receipt is settled. Retries never create a new charge.
   const r=await post('/wallet/receipt/settle',{receipt_token:receipt});const d=r.data;
   if(d.outcome==='already_refunded'){await store.mark(id,'refunded',d.tx_id);return fail(409,'refunded')}
   if(!r.ok||!['settled','already_settled'].includes(d.outcome))return fail(502,'pending');
   await store.mark(id,'settled',d.tx_id);return out(200,{ok:true});
  }catch{return fail(502,'network')}
 };
}
module.exports=createHandler();module.exports.createHandler=createHandler;
