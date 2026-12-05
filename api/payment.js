'use strict';
// v7.0: minimal instant-delivery settlement relay (Usions SDK reference).
// The receipt token itself is the credential; only the platform can mint/verify it.
// No MongoDB, service ID, user token, external libraries or preflight required.
const URL='https://mobile.mongolai.mn/wallet/receipt/settle';
function createHandler(fetcher=(...a)=>fetch(...a)){
 return async function handler(req,res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Max-Age','600');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const out=(n,o)=>res.status(n).json(o);
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method==='GET')return out(200,{ok:true,version:'7.0',ready:true,mode:'receipt-settlement',credits:100,requiredEnvironmentVariables:[]});
  if(req.method!=='POST')return out(405,{ok:false,code:'method'});
  let b=req.body;if(typeof b==='string')try{b=JSON.parse(b)}catch{return out(400,{ok:false,code:'invalid_receipt'})}
  const token=b?.receiptToken;
  if(typeof token!=='string'||token.length<20||token.length>8192)return out(400,{ok:false,code:'invalid_receipt'});
  try{
   const r=await fetcher(URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({receipt_token:token}),signal:AbortSignal.timeout(15000)});
   let d={};try{d=await r.json()}catch{}
   if(d.outcome==='already_refunded'||d.outcome==='refunded')return out(409,{ok:false,code:'refunded'});
   if(r.ok&&['settled','already_settled'].includes(d.outcome))return out(200,{ok:true,outcome:d.outcome});
   // Do not discard a pending receipt on uncertain transport or platform errors.
   // Retrying settlement on the same receipt never debits the wallet again.
   return out(502,{ok:false,code:'pending'});
  }catch{return out(502,{ok:false,code:'pending'})}
 };
}
module.exports=createHandler();module.exports.createHandler=createHandler;
