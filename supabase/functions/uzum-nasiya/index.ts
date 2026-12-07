import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { safeReturnUrl, resolvePackagePrice } from '../_shared/payment-guard.ts';
import { requireSubscriptionContract } from '../_shared/subscription-contract.ts';
import { eligibleNasiyaBuyer, extractNasiyaOrderIds, extractNasiyaContractStatus, extractProviderError, nasiyaWebview, parseNasiyaContractId } from '../_shared/nasiya-sandbox.ts';
import { resolveNasiyaProductionUrl, productionNasiyaTariff, canConfirmNasiya, canRenewNasiya, nasiyaCancellationOrderId, isUnsignedCancelUnsupported } from '../_shared/nasiya-production.ts';
import { nasiyaPriceForPeriod } from '../_shared/nasiya-pricing.ts';
import { canArchiveNasiyaDocument, fetchNasiyaDocument, nasiyaDocumentUrl } from '../_shared/nasiya-document.ts';
const purchase = z.object({
 amount: z.number().int().positive().max(100_000_000), purpose: z.string().min(1).max(180),
 reference_id: z.string().max(160).nullish(), package_code: z.string().max(64).optional(),
 return_url: z.string().url().optional(), phone: z.string().regex(/^\+?998\d{9}$/),
 period_months: z.union([z.literal(3),z.literal(6),z.literal(12)]),
 org_id: z.string().uuid().optional(), org_type: z.string().max(40).optional(), org_name: z.string().max(160).optional(), contract_id: z.string().uuid().optional(),
});
const input = z.discriminatedUnion('action', [
 z.object({action:z.literal('availability')}),
 purchase.extend({action:z.literal('quote')}),
 z.object({action:z.literal('start'),quote_id:z.string().uuid()}),
 z.object({action:z.literal('check'),payment_id:z.string().uuid()}),
 z.object({action:z.literal('resume'),payment_id:z.string().uuid()}),
 z.object({action:z.literal('renew'),payment_id:z.string().uuid()}),
 z.object({action:z.literal('document'),payment_id:z.string().uuid()}),
]);
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
 if(req.method!=='POST') return json({error:'POST talab qilinadi'},405);
 try{
  const url=Deno.env.get('SUPABASE_URL'), anon=Deno.env.get('SUPABASE_ANON_KEY'), key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!anon||!key) return json({error:'Server sozlanmagan'},503);
  const authorization=req.headers.get('Authorization')??'';
  const auth=createClient(url,anon,{global:{headers:{Authorization:authorization}}});
  const {data:{user},error}=await auth.auth.getUser();
  if(error||!user) return json({error:'To‘lov uchun hisobga kiring'},401);
  const parsed=input.safeParse(await req.json().catch(()=>null));
  if(!parsed.success) return json({error:'To‘lov parametrlari noto‘g‘ri'},400);
  const body=parsed.data, token=Deno.env.get('UZUM_NASIYA_API_TOKEN');
  const prodUrl=resolveNasiyaProductionUrl(Deno.env.get('UZUM_NASIYA_API_URL'));
  if(body.action==='availability') return json({configured:Boolean(token&&prodUrl),environment:'production',periods:[3,6,12]});
  if(!token||!prodUrl) return json({error:'Uzum Nasiya haqiqiy sozlamalari kiritilmagan'},503);
  const admin=createClient(url,key);
  const call=async(path:string,payload:unknown)=>{
   const response=await fetch(prodUrl+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(25000),headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)});
   const result=await response.json().catch(()=>null);
   return {ok:response.ok&&result?.status==='success',data:result?.data,code:Number(result?.response_code),http:response.status,providerError:extractProviderError(result)};
  };
  const rememberDocumentSource=async(q:any,source:unknown)=>{
   const sourceUrl=nasiyaDocumentUrl(source);
   if(sourceUrl){
    const {error}=await admin.from('nasiya_contract_documents').upsert({checkout_id:q.id,user_id:q.user_id,payment_id:q.payment_id,contract_id:q.contract_id,source_url:sourceUrl},{onConflict:'checkout_id',ignoreDuplicates:true});
    if(error) throw new Error('document_record');
    const {error:updateError}=await admin.from('nasiya_contract_documents').update({source_url:sourceUrl}).eq('checkout_id',q.id).is('storage_path',null);
    if(updateError) throw new Error('document_source');
   }
  };
  const archiveDocument=async(q:any,source:unknown)=>{
   await rememberDocumentSource(q,source);
   const {data:doc}=await admin.from('nasiya_contract_documents').select('*').eq('checkout_id',q.id).maybeSingle();
   if(doc?.storage_path) return true;
   if(!doc?.source_url) return false;
   const file=await fetchNasiyaDocument(doc.source_url);
   const path=`${q.user_id}/${q.contract_id}.${file.extension}`;
   const {error:uploadError}=await admin.storage.from('nasiya-documents').upload(path,file.bytes,{contentType:file.mime,upsert:false});
   if(uploadError&&(uploadError as any).statusCode!=='409'&&(uploadError as any).statusCode!==409) throw new Error('document_upload');
   const {error:saveError}=await admin.from('nasiya_contract_documents').update({storage_path:path,mime_type:file.mime,archived_at:new Date().toISOString()}).eq('checkout_id',q.id).is('storage_path',null);
   if(saveError) throw new Error('document_archive');
   return true;
  };
  if(body.action==='quote'){
   const returnUrl=safeReturnUrl(body.return_url);
   if(!returnUrl) return json({error:'Qaytish manzili ruxsat etilmagan'},400);
   const gate=await requireSubscriptionContract(admin,user.id,body.purpose);
   if(!gate.allowed) return json({error:'Avval xizmat shartnomasini imzolang',code:'CONTRACT_REQUIRED'},403);
   let base=body.amount, packageId:string|null=null;
   const kind=body.purpose.split(':')[0];
   let referenceId=body.reference_id??null;
   if(kind==='doctor_appointment'){
    const {data:a}=await admin.from('doctor_ext_appointments').select('price,patient_id,status,payment_status').eq('id',body.reference_id??'').maybeSingle();
    if(!a||a.patient_id!==user.id||['cancelled','rejected'].includes(a.status)||a.payment_status==='paid') return json({error:'To‘lanadigan qabul topilmadi'},400);
    base=Number(a.price);
   }else if(kind==='med1_ad'){
    const {data:a}=await admin.from('med1_ad_campaigns').select('bid_amount,owner_id,status').eq('id',body.reference_id??'').maybeSingle();
    if(!a||a.owner_id!==user.id||a.status!=='pending_payment') return json({error:'To‘lanadigan reklama topilmadi'},400);
    base=Number(a.bid_amount);
   }else if(kind==='clinic_invoice'||kind==='dental_invoice'){
    const id=body.purpose.split(':')[1];
    if(!id||!z.string().uuid().safeParse(id).success) return json({error:'Invoys ID noto‘g‘ri'},400);
    if(kind==='clinic_invoice'){
     const {data:invoice}=await admin.from('clinic_payments').select('amount,patient_id,status').eq('id',id).maybeSingle();
     if(!invoice||invoice.patient_id!==user.id||['paid','completed','cancelled'].includes(invoice.status)) return json({error:'To‘lanadigan invoys topilmadi'},400);
     base=Number(invoice.amount);
    }else{
     const {data:invoice}=await admin.from('dental_transactions').select('total_amount,paid_amount,patient_id,status').eq('id',id).maybeSingle();
     if(!invoice||invoice.patient_id!==user.id||['paid','completed','cancelled'].includes(invoice.status)) return json({error:'To‘lanadigan invoys topilmadi'},400);
     base=Number(invoice.total_amount)-Number(invoice.paid_amount);
    }
    referenceId=id;
   }else if(kind==='cash_wallet_topup'){
    // A top-up is a chosen amount, not a client-chosen service grant.
    if(base<1000) return json({error:'Eng kam summa 1 000 so‘m'},400);
   }else{
    const priced=await resolvePackagePrice(admin,body.package_code??null,base);
    if(!priced.ok) return json({error:priced.error},400);
    if(!priced.packageId&&['med_coin','ai_credits','ai_subscription','org_med_coin'].includes(kind)) return json({error:'Tasdiqlangan xizmat paketi topilmadi'},400);
    base=priced.amount; packageId=['med_coin','ai_credits','ai_subscription','org_med_coin'].includes(kind)?priced.packageId:null;
   }
   if(!Number.isSafeInteger(base)||base<=0||base>100_000_000) return json({error:'Xizmat narxi noto‘g‘ri'},400);
   // The Nasiya buyer must be the signed-in account holder: bind the phone to the account.
   const digits=(v:unknown)=>String(v??'').replace(/\D/g,'').slice(-9);
   const {data:prof}=await admin.from('profiles').select('phone').eq('user_id',user.id).maybeSingle();
   const owned=[digits(prof?.phone),digits(user.phone)].filter((d)=>d.length===9);
   if(!owned.includes(digits(body.phone))) return json({error:'Nasiya faqat hisobingizga bog‘langan telefon raqami bilan rasmiylashtiriladi. Profilda telefon raqamingizni tasdiqlang.',code:'PHONE_NOT_OWNED'},403);
   const buyer=await call('/api/v1/buyers/check-status',{phone:Number(body.phone.replace('+',''))});
   if(!buyer.ok) return json({error:'Bank telefon raqamini tekshira olmadi. Telefon va Nasiya ulanishini tekshiring.'},400);
   if(!eligibleNasiyaBuyer(buyer.data??{})) return json({error:'Bank tasdig‘i yoki Nasiya limiti yetarli emas.',registration_url:nasiyaWebview(buyer.data?.webview)},400);
   const price=nasiyaPriceForPeriod(base,body.period_months);
   const calculated=await call('/api/v1/orders/calculate',{user_id:buyer.data.buyer_id,products:[{product_id:1,price,amount:1}]});
   if(!calculated.ok) return json({error:'Bank to‘lov jadvalini hisoblay olmadi.'},400);
   const tariff=productionNasiyaTariff(calculated.data,base,body.period_months);
   if(!tariff) return json({error:'Tanlangan muddat bankda mavjud emas. Boshqa muddatni tanlang.'},400);
   const {data:quote,error:saveError}=await admin.from('nasiya_checkouts').insert({user_id:user.id,base_amount:base,purpose:body.purpose,reference_id:referenceId,package_id:packageId,phone:body.phone,quote:{...tariff,buyer_id:buyer.data.buyer_id},context:{return_url:returnUrl,org_id:body.org_id,org_type:body.org_type,org_name:body.org_name,contract_id:gate.contractId,package_code:body.package_code}}).select('id').single();
   if(saveError||!quote) return json({error:'Bank hisob-kitobi saqlanmadi'},500);
   return json({ok:true,quote_id:quote.id,total:tariff.total,period_months:tariff.period_months,tariff:tariff.tariff});
  }
  if(body.action==='start'){
   const {data:q}=await admin.from('nasiya_checkouts').select('*').eq('id',body.quote_id).eq('user_id',user.id).maybeSingle();
   if(!q) return json({error:'Hisob-kitob topilmadi'},404);
   if(q.state!=='quoted') return json({error:'Buyurtma avval yuborilgan. Yangi shartnoma yaratmay, mavjud to‘lov holatini tekshiring.',payment:{id:q.payment_id},checkout_url:q.webview_url},409);
   const {data:claimed,error:claimError}=await admin.rpc('claim_nasiya_checkout',{_id:q.id});
   if(claimError||claimed!==true) return json({error:'Hisob-kitob eskirgan yoki allaqachon yuborilgan. Qayta tekshiring.'},409);
   const quote=q.quote as Record<string,any>, context=q.context as Record<string,any>;
   const gate=await requireSubscriptionContract(admin,user.id,q.purpose);
   if(!gate.allowed) return json({error:'Xizmat shartnomasi talab qilinadi'},403);
   const {data:payment,error:payError}=await admin.from('platform_payments').insert({user_id:user.id,provider:'uzum_nasiya',amount:q.base_amount,purpose:q.purpose,reference_id:q.reference_id,package_id:q.package_id,status:'pending',metadata:{...context,environment:'production',nasiya_total:quote.total,nasiya_period:quote.period_months,nasiya_quote_id:q.id}}).select('id').single();
   if(payError||!payment) return json({error:'To‘lov saqlanmadi. Qayta yaratishdan oldin tekshiring.'},500);
   const {error:linkError}=await admin.from('nasiya_checkouts').update({payment_id:payment.id}).eq('id',q.id);
   if(linkError) return json({error:'Buyurtma bog‘lanmadi. Administratorga murojaat qiling.'},500);
   const callback=new URL('https://med1.uz/payment/success'); callback.searchParams.set('payment_id',payment.id);callback.searchParams.set('provider','uzum_nasiya');
   let created;
   try{created=await call('/api/v1/orders',{user_id:quote.buyer_id,period:quote.tariff,products:[{product_id:1,name:'MED ALL xizmat to‘lovi',price:quote.price,amount:1,category:12,unit_id:1}],callback:callback.href,ext_order_id:Number(q.ext_order_id)});}catch{
    await admin.from('nasiya_checkouts').update({state:'unknown'}).eq('id',q.id);
    return json({error:'Bank javobi olinmadi. Shartnoma yaratilgan bo‘lishi mumkin; qayta yaratmang, administratorga murojaat qiling.',payment:{id:payment.id}},502);
   }
   if(!created.ok){
    const uncertain=created.http>=500;
    await admin.from('nasiya_checkouts').update({state:uncertain?'unknown':'rejected'}).eq('id',q.id);
    if(!uncertain) await admin.from('platform_payments').update({status:'failed'}).eq('id',payment.id);
    return json({error:'Bank shartnoma yaratishni qabul qilmadi. Qayta yuborishdan oldin administrator bilan tekshiring.',payment:{id:payment.id}},400);
   }
   const ids=extractNasiyaOrderIds(created.data), contractId=parseNasiyaContractId(ids.contract_id);
   const webview=nasiyaWebview(created.data?.webview_path??created.data?.webview??created.data?.paymart_client?.webview_path);
   const {error:contractError}=await admin.from('nasiya_checkouts').update({state:contractId?'created':'unknown',contract_id:contractId,bank_order_id:ids.order_id==null?null:String(ids.order_id),webview_url:webview,contract_status:0}).eq('id',q.id);
   if(contractError||!contractId||!webview) return json({error:'Shartnoma yaratildi, ammo tasdiqlash havolasi yoki ID olinmadi. Qayta yaratmang; administratorga murojaat qiling.',payment:{id:payment.id}},502);
   // Preserve the bank act URL at creation, but do not download/announce unsigned documents.
   try{await rememberDocumentSource({...q,payment_id:payment.id,contract_id:contractId},created.data?.client_act_pdf);}catch{console.error('Nasiya document source could not be saved',q.id);}
   return json({ok:true,payment,checkout_url:webview,contract_id:contractId,total:quote.total,period_months:quote.period_months,can_renew:true,created_at:new Date().toISOString()});
  }
  const {data:q}=await admin.from('nasiya_checkouts').select('*').eq('payment_id',body.payment_id).eq('user_id',user.id).maybeSingle();
  if(!q||!q.contract_id) return json({error:'Shartnoma topilmadi. Administrator bilan tekshiring.'},404);
  if(body.action==='document'){
   if(!canArchiveNasiyaDocument(q.contract_status,q.state)) return json({error:'Shartnoma hali bank tomonidan tasdiqlanmagan'},409);
   const {data:stored}=await admin.from('nasiya_contract_documents').select('storage_path').eq('checkout_id',q.id).maybeSingle();
   if(!stored?.storage_path){
    const live=await call('/api/v1/contracts/check-status',{contract_id:q.contract_id});
    if(!live.ok||extractNasiyaContractStatus(live.data).contract_status!==1) return json({error:'Bank shartnoma tasdig‘ini tekshirib bo‘lmadi'},409);
    let source=live.data?.client_act_pdf;
    if(!nasiyaDocumentUrl(source)){
     // Already confirmed contracts: the bank's idempotent confirm can return the original act.
     const original=await call('/api/v1/contracts/confirm',{contract_id:q.contract_id});
     source=original.data?.client_act_pdf;
    }
    try{await archiveDocument(q,source);}catch{return json({error:'Bank hujjati hozir yuklanmadi. Keyinroq qayta urining.'},502);}
   }
   const {data:doc}=await admin.from('nasiya_contract_documents').select('storage_path,mime_type').eq('checkout_id',q.id).maybeSingle();
   if(!doc?.storage_path) return json({error:'Bank shartnoma faylini hali qaytarmadi. Keyinroq qayta urining.'},409);
   const filename=`Uzum-Nasiya-${q.contract_id}.${doc.mime_type==='application/pdf'?'pdf':'html'}`;
   const {data:link,error:linkError}=await admin.storage.from('nasiya-documents').createSignedUrl(doc.storage_path,60,{download:filename});
   if(linkError||!link) return json({error:'Hujjat havolasi yaratilmadi'},500);
   return json({ok:true,url:link.signedUrl,filename,mime_type:doc.mime_type});
  }
  const checked=await call('/api/v1/contracts/check-status',{contract_id:q.contract_id});
  if(!checked.ok) return json({error:'Bank holatini tekshirib bo‘lmadi'},502);
  const bankStatus=extractNasiyaContractStatus(checked.data);
  let status=bankStatus.contract_status;
  let documentSource:unknown=checked.data?.client_act_pdf;
  const {data:existingPayment}=await admin.from('platform_payments').select('status').eq('id',q.payment_id).maybeSingle();
  const canRenew=canRenewNasiya(status,bankStatus.is_signed,existingPayment?.status??'');
  if(body.action==='renew'){
   const orderId=nasiyaCancellationOrderId(q.bank_order_id);
   const contractId=parseNasiyaContractId(q.contract_id);
   if(status!==5){
    if(!canRenew||(!contractId&&!orderId)) return json({error:'Imzolangan yoki holati noma’lum shartnomani almashtirib bo‘lmaydi. Avval holatini tekshiring.'},409);
    // Try public contract_id first, then bank_order_id if distinct (Uzum Nasiya docs differ between contract_id and order_id).
    const cancelIds=[contractId,orderId].filter((v,i,a):v is number=>v!==null&&a.indexOf(v)===i);
    let cancelled=await call('/api/v1/contracts/cancel',{contract_id:cancelIds[0]});
    if(!cancelled.ok&&cancelIds.length>1){
     cancelled=await call('/api/v1/contracts/cancel',{contract_id:cancelIds[1]});
    }
    if(cancelled.ok){
     const fresh=await call('/api/v1/contracts/check-status',{contract_id:q.contract_id});
     if(!fresh.ok||extractNasiyaContractStatus(fresh.data).contract_status!==5) return json({error:'Bekor qilishning yakuniy holati olinmadi. Yangi shartnoma yaratilmaydi; holatini tekshiring.'},502);
    }else if(isUnsignedCancelUnsupported(cancelled.http,cancelled.providerError)){
     // Bank rejects /contracts/cancel on unsigned status=0 drafts; re-verify it is still unsigned before closing locally.
     const fresh=await call('/api/v1/contracts/check-status',{contract_id:q.contract_id});
     const freshStatus=extractNasiyaContractStatus(fresh.data);
     if(!fresh.ok||freshStatus.contract_status!==0||freshStatus.is_signed){
      return json({error:'Shartnoma holati o‘zgargan; avval holatini tekshiring.'},409);
     }
    }else{
     return json({error:'Bank eski shartnomani bekor qilishni tasdiqlamadi. Yangi shartnoma yaratilmaydi; holatini tekshiring.',provider_error:cancelled.providerError,http:cancelled.http},502);
    }
   }
   const {error:settleError}=await admin.rpc('settle_nasiya_checkout',{_id:q.id,_bank_status:5});
   if(settleError) return json({error:'Bekor qilish saqlanmadi. Administrator tekshiruvi kerak.'},500);
   return json({ok:true,contract_status:5,renewed:true});
  }
  if(body.action==='check'&&q.state!=='cancelled'&&canConfirmNasiya(status)){
   const confirmed=await call('/api/v1/contracts/confirm',{contract_id:q.contract_id});
   if(!confirmed.ok&&confirmed.code!==4010) return json({error:'Bank tasdiqlamadi; holatni keyinroq qayta tekshiring'},502);
   documentSource=confirmed.data?.client_act_pdf??documentSource;
   // Persist the one-time confirm response before the subsequent status request can fail.
   try{await rememberDocumentSource(q,documentSource);}catch{console.error('Nasiya confirm document source could not be saved',q.id);}
   // Read authoritative status after confirmation, never trust a browser callback.
   const fresh=await call('/api/v1/contracts/check-status',{contract_id:q.contract_id});
   if(!fresh.ok) return json({error:'Bankning yakuniy holati hali olinmadi'},502);
   status=extractNasiyaContractStatus(fresh.data).contract_status;
  }
  if(status!==null){
   const {error:settleError}=await admin.rpc('settle_nasiya_checkout',{_id:q.id,_bank_status:status});
   if(settleError) return json({error:'Bank holati olingan, xizmatni yakunlash uchun administrator tekshiruvi kerak'},500);
  }
  let documentArchived=false;
  if(canArchiveNasiyaDocument(status,q.state)){
   try{documentArchived=await archiveDocument(q,documentSource);}catch{console.error('Nasiya document archival deferred',q.id);}
  }
  const {data:payment}=await admin.from('platform_payments').select('id,status').eq('id',q.payment_id).single();
  return json({ok:true,contract_status:status,payment,document_archived:documentArchived,checkout_url:status===0&&!bankStatus.is_signed?q.webview_url:null,can_renew:canRenew,is_signed:bankStatus.is_signed,bank_created_at:checked.data?.created_at??null,created_at:q.created_at,total:(q.quote as any).total,period_months:(q.quote as any).period_months});
 }catch{return json({error:'Uzum Nasiya bilan aloqa yakunlanmadi. Qayta shartnoma yaratishdan oldin mavjud buyurtmani tekshiring.'},502);}
});
