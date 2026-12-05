'use strict';
// Зөвхөн хэтэвчийн баталгаажуулалт. Тоглолтын өрөө болон оноо энд хадгалахгүй.
const {createHmac,timingSafeEqual,createHash}=require('node:crypto');
const ROOT='https://mobile.mongolai.mn';
const hash=s=>createHash('sha256').update(s).digest('hex');
const key=s=>createHmac('sha256',process.env.PAYMENT_SIGNING_SECRET).update(s).digest('base64url');
const sign=o=>{const s=Buffer.from(JSON.stringify(o)).toString('base64url');return s+'.'+key(s)};
function read(s){try{const [p,h,...rest]=String(s).split('.');if(rest.length||!p||!h)return null;const a=Buffer.from(h),b=Buffer.from(key(p));if(a.length!==b.length||!timingSafeEqual(a,b))return null;return JSON.parse(Buffer.from(p,'base64url').toString())}catch{return null}}
const config=()=>{const amount=Number(process.env.USIONS_CREDITS_PER_100_MNT);return process.env.PAYMENTS_ENABLED==='true'&&process.env.USIONS_SERVICE_ID&&process.env.PAYMENT_SIGNING_SECRET?.length>=32&&Number.isSafeInteger(amount)&&amount>0?{amount,service:process.env.USIONS_SERVICE_ID}:null};
async function post(path,body){const r=await fetch(ROOT+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});let data={};try{data=await r.json()}catch{}return {ok:r.ok,status:r.status,data}}
module.exports=async function handler(req,res){
 // Cross-origin Usions iframe uses scoped tokens, not cookies. Optional allowlist.
 const origin=req.headers?.origin;const allowed=(process.env.PAYMENT_ALLOWED_ORIGINS||'*').split(',').map(s=>s.trim());
 if(origin){if(!allowed.includes('*')&&!allowed.includes(origin))return res.status(403).json({ok:false,code:'origin'});res.setHeader('Access-Control-Allow-Origin',allowed.includes('*')?'*':origin);res.setHeader('Vary','Origin');}
 res.setHeader('Access-Control-Allow-Methods','POST, GET, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Max-Age','600');
 if(req.method==='OPTIONS')return res.status(204).end();
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 const out=(n,o)=>res.status(n).json(o);if(req.method==='GET')return out(200,{ok:true,configured:!!config()});if(req.method!=='POST')return out(405,{ok:false});
 const cfg=config();if(!cfg)return out(503,{ok:false,code:'disabled'});
 let body=req.body;if(typeof body==='string')try{body=JSON.parse(body)}catch{return out(400,{ok:false})}if(!body||typeof body!=='object')return out(400,{ok:false});
 const {step,token,receipt,ticket,intent,action}=body;
 if(typeof token!=='string'||token.length>8192)return out(401,{ok:false,code:'auth'});
 try{
  const auth=await post('/iframe/verify-token',{token,expected_service_id:cfg.service});const u=auth.data;
  if(!auth.ok||!u.user_id)return out(401,{ok:false,code:'auth'});
  if(u.is_guest||String(u.user_id).startsWith('guest_'))return out(403,{ok:false,code:'guest'});
  if(u.is_adult!==true)return out(403,{ok:false,code:'adult'});
  if(step==='config')return out(200,{ok:true,credits:cfg.amount,price:100,service:cfg.service});
  if(!['swap','retry'].includes(action)||typeof intent!=='string'||!/^[a-zA-Z0-9-]{16,100}$/.test(intent)||typeof receipt!=='string'||receipt.length>8192||receipt.length<20)return out(400,{ok:false,code:'invalid'});
  const expected={uid:String(u.user_id),service:cfg.service,amount:cfg.amount,intent,action,receiptHash:hash(receipt)};
  if(step==='verify'){
   const check=await post('/wallet/receipt/verify-pending',{receipt_token:receipt,expected_service_id:cfg.service,expected_amount:cfg.amount});const d=check.data;
   if(!check.ok||d.valid!==true||String(d.user_id)!==expected.uid||Number(d.amount)!==cfg.amount||d.status!=='pending')return out(409,{ok:false,code:'receipt'});
   return out(200,{ok:true,ticket:sign({...expected,expires:Date.now()+72*3600000})});
  }
  if(step!=='settle')return out(400,{ok:false});
  const t=read(ticket);if(!t||t.expires<Date.now()||Object.entries(expected).some(([k,v])=>t[k]!==v))return out(403,{ok:false,code:'ticket'});
  const r=await post('/wallet/receipt/settle',{receipt_token:receipt});
  if(r.data.outcome==='already_refunded')return out(409,{ok:false,code:'refunded'});
  if(r.ok&&['settled','already_settled'].includes(r.data.outcome))return out(200,{ok:true});
  return out(502,{ok:false,code:'pending'});
 }catch{return out(502,{ok:false,code:'network'})}
};
