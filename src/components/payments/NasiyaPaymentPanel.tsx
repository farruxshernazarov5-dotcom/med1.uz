import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import { usePaymentLegalGate } from '@/hooks/usePaymentLegalGate';
import { openCheckout } from '@/lib/nativeApp';
import { isNasiyaActivationStale, nasiyaMonthlyAverage, nasiyaPriceForPeriod, type NasiyaPeriodMonths } from '@/lib/nasiyaPricing';
import { getNasiyaContractStatusMeta } from '@/lib/nasiyaSandboxHistory';

interface Props {
 amount: number; purpose: string; referenceId?: string; packageCode?: string;
 returnUrl?: string; org?: {id:string;type:string;name?:string;contractId?:string|null}|null;
 onPaid?: () => void;
}
type Quote = {quote_id:string;total:number;period_months:number};
type Contract = {paymentId:string;checkoutUrl:string|null;status:number|null;total:number;months:number;canRenew?:boolean;createdAt?:string|null};
export default function NasiyaPaymentPanel({amount,purpose,referenceId,packageCode,returnUrl,org,onPaid}:Props) {
 const {requestLegal,legalModal}=usePaymentLegalGate(purpose);
 const phoneId=useId();
 const [restoring,setRestoring]=useState(true);
 const [months,setMonths]=useState<NasiyaPeriodMonths>(3);
 const [phone,setPhone]=useState('');
 const [quote,setQuote]=useState<Quote|null>(null);
 const [contract,setContract]=useState<Contract|null>(null);
 const [busy,setBusy]=useState(false), [error,setError]=useState<string|null>(null);
 const [registration,setRegistration]=useState<string|null>(null);
 const [ambiguous,setAmbiguous]=useState(false);
 const [quoteRetry,setQuoteRetry]=useState(0);
 const [renewConfirm,setRenewConfirm]=useState(false);
 const starting=useRef(false);
 const normalizedPhone=phone.replace(/[\s()-]/g,'');
 const checking=useRef(false);
 const notified=useRef(false);
 const invoke=useCallback(async(body:Record<string,unknown>)=>{
  const {data,error:failure}=await supabase.functions.invoke('uzum-nasiya',{body});
  if(failure){
   const response='context' in failure ? failure.context as Response : null;
   const detail=response ? await response.clone().json().catch(()=>null) : null;
   if(detail?.registration_url) setRegistration(String(detail.registration_url));
   throw new Error(detail?.error??'Uzum Nasiya bilan bog‘lanib bo‘lmadi');
  }
  if(!data?.ok) throw new Error(data?.error??'Bank javobi olinmadi');
  return data;
 },[]);
 useEffect(()=>{
  let active=true;setRestoring(true);setQuote(null);setContract(null);setAmbiguous(false);
  void (async()=>{
   const {data:{user}}=await supabase.auth.getUser();if(!user||!active)return;
   const {data:profile}=await supabase.from('profiles').select('phone').eq('user_id',user.id).maybeSingle();
   if(active&&profile?.phone)setPhone(String(profile.phone));
   let query=supabase.from('nasiya_checkouts').select('payment_id,webview_url,contract_status,quote,state').eq('user_id',user.id).eq('purpose',purpose).eq('base_amount',amount).in('state',['created','creating','unknown']).order('created_at',{ascending:false}).limit(1);
   const invoiceId=['clinic_invoice','dental_invoice'].includes(purpose.split(':')[0])?purpose.split(':')[1]:referenceId;
   query=invoiceId?query.eq('reference_id',invoiceId):query.is('reference_id',null);
   const {data:recent}=await query.maybeSingle();
   if(!active||!recent)return;
   if(recent.state!=='created'){setAmbiguous(true);setError('Avval yuborilgan buyurtma tekshiruvda. Qayta shartnoma yaratmang; administratorga murojaat qiling.');return;}
   const q=recent.quote as Record<string,unknown>;
   if(recent.payment_id){
    // Never reopen a restored signing link without first reading the bank's current status.
    const fresh=await invoke({action:'resume',payment_id:recent.payment_id});
    if(active)setContract({paymentId:recent.payment_id,checkoutUrl:fresh.checkout_url,status:fresh.contract_status,total:Number(q.total),months:Number(q.period_months),canRenew:fresh.can_renew,createdAt:fresh.bank_created_at??fresh.created_at??null});
   }
  })().catch(e=>{if(active){setAmbiguous(true);setError(e instanceof Error?e.message:'Mavjud shartnoma tekshirilmagan. Qayta yaratmang.');}}).finally(()=>{if(active)setRestoring(false);});
  return()=>{active=false;};
 },[amount,purpose,referenceId]);
 const check=async()=>{
  if(!contract||checking.current)return;
  checking.current=true;setBusy(true);
  try{
   const data=await invoke({action:'check',payment_id:contract.paymentId});
   setContract(prev=>prev?{...prev,status:data.contract_status,checkoutUrl:data.checkout_url,canRenew:data.can_renew,createdAt:data.bank_created_at??data.created_at??prev.createdAt}:prev);setError(null);
   if(data.payment?.status==='completed'&&!notified.current){notified.current=true;onPaid?.();}
  }catch(e){setError(e instanceof Error?e.message:'Bank holati olinmadi');}
  finally{checking.current=false;setBusy(false);}
 };
 useEffect(()=>{
  if(!contract||contract.status===1||contract.status===5)return;
  let count=0;
  const run=()=>{if(document.visibilityState==='visible'&&count++<30)void check();};
  const timer=window.setInterval(run,10000);
  window.addEventListener('focus',run);window.addEventListener('med1:checkout-closed',run);
  return()=>{clearInterval(timer);window.removeEventListener('focus',run);window.removeEventListener('med1:checkout-closed',run);};
 },[contract?.paymentId,contract?.status]);
 useEffect(()=>{
  if(restoring||contract||ambiguous)return;
  let active=true;
  setQuote(null);setRegistration(null);setError(null);
  if(!/^\+?998\d{9}$/.test(normalizedPhone)||!Number.isSafeInteger(amount)||amount<=0||amount>100_000_000){setBusy(false);return;}
  setBusy(true);
  const timer=window.setTimeout(()=>{
   void invoke({action:'quote',amount,purpose,reference_id:referenceId,package_code:packageCode,return_url:returnUrl,phone:normalizedPhone,period_months:months,org_id:org?.id||undefined,org_type:org?.type,org_name:org?.name})
    .then(data=>{if(active)setQuote(data);})
    .catch(e=>{if(active)setError(e instanceof Error?e.message:'Hisob-kitob olinmadi');})
    .finally(()=>{if(active)setBusy(false);});
  },500);
  return()=>{active=false;window.clearTimeout(timer);};
 },[restoring,contract,ambiguous,normalizedPhone,months,amount,purpose,referenceId,packageCode,returnUrl,org?.id,org?.type,org?.name,quoteRetry,invoke]);
 const start=async()=>{
  if(!quote||busy||ambiguous||starting.current)return;
  starting.current=true;
  if(!(await requestLegal())){starting.current=false;return;}
  setBusy(true);setError(null);setAmbiguous(true);
  try{
   const data=await invoke({action:'start',quote_id:quote.quote_id});
   setContract({paymentId:data.payment.id,checkoutUrl:data.checkout_url,status:0,total:data.total,months:data.period_months,canRenew:true,createdAt:data.created_at??new Date().toISOString()});
   await openCheckout(data.checkout_url);
  }catch(e){setError(e instanceof Error?e.message:'Bank javobi olinmadi');}finally{starting.current=false;setBusy(false);}
 };
 const openSigning=async()=>{
  if(!contract||busy||checking.current)return;
  checking.current=true;setBusy(true);setError(null);
  try{
   const fresh=await invoke({action:'resume',payment_id:contract.paymentId});
   setContract(prev=>prev?{...prev,status:fresh.contract_status,checkoutUrl:fresh.checkout_url,canRenew:fresh.can_renew,createdAt:fresh.bank_created_at??fresh.created_at??prev.createdAt}:prev);
   if(fresh.checkout_url)await openCheckout(fresh.checkout_url);
  }catch(e){setError(e instanceof Error?e.message:'Bank oynasi ochilmadi');}
  finally{checking.current=false;setBusy(false);}
 };
 const renew=async()=>{
  if(!contract||busy||checking.current)return;
  checking.current=true;setBusy(true);setError(null);
  try{
   await invoke({action:'renew',payment_id:contract.paymentId});
   setContract(null);setQuote(null);setAmbiguous(false);setRenewConfirm(false);notified.current=false;setQuoteRetry(n=>n+1);
  }catch(e){setError(e instanceof Error?e.message:'Eski shartnoma bekor qilinmadi');}
  finally{checking.current=false;setBusy(false);}
 };
 const preview=Number.isSafeInteger(amount)&&amount>0&&amount<=100_000_000?nasiyaPriceForPeriod(amount,months):0;
 const money=(n:number)=>`${n.toLocaleString('uz-UZ')} so‘m`;
 const staleContract=Boolean(contract&&contract.status===0&&isNasiyaActivationStale(contract.createdAt));
 const createdLabel=contract?.createdAt&&Number.isFinite(Date.parse(contract.createdAt))?new Date(contract.createdAt).toLocaleString('uz-UZ'):null;
 return <div className="space-y-3 border-y border-border py-4">
  {legalModal}
  <div className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="h-5 w-5 text-primary"/>Uzum Nasiya</div>
  {!contract&&<>
   <div role="group" aria-label="Nasiya muddati" className="grid grid-cols-3 gap-2">{([3,6,12] as const).map(n=><Button key={n} variant={months===n?'default':'outline'} disabled={restoring||busy||ambiguous} onClick={()=>{setMonths(n);setQuote(null);setError(null);}}>{n} oy</Button>)}</div>
   <Label htmlFor={phoneId}>Bank hisobingizdagi telefon</Label>
   <Input id={phoneId} type="tel" autoComplete="tel" value={phone} disabled={restoring||busy||ambiguous} placeholder="+998" onChange={e=>{setPhone(e.target.value);setQuote(null);}}/>
   <div aria-live="polite" className="space-y-2">
    <div className="flex justify-between gap-3 text-sm"><span>{quote?'Bank hisoblagan jami':months===3?'Nasiya narxi':'Xizmat narxi'}</span><strong className="text-primary text-right">{money(quote?.total??preview)}</strong></div>
    {busy&&!quote&&<p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin"/>Bank tarifi hisoblanmoqda…</p>}
    {quote&&<div className="flex justify-between gap-3 text-sm"><span>Oylik to‘lov (o‘rtacha) · {quote.period_months} oy</span><strong className="text-primary text-right">{money(nasiyaMonthlyAverage(quote.total,quote.period_months as NasiyaPeriodMonths))}</strong></div>}
   </div>
   <p className="text-xs text-muted-foreground">Yakuniy summa, to‘lov sanalari va oylik grafik Uzum Nasiya oynasida ko‘rsatiladi.</p>
   {!quote?<Button className="w-full gap-2" variant="outline" disabled={restoring||busy||ambiguous||!/^\+?998\d{9}$/.test(normalizedPhone)} onClick={()=>setQuoteRetry(n=>n+1)}>{busy?<Loader2 className="h-4 w-4 animate-spin"/>:<RefreshCw className="h-4 w-4"/>}Qayta hisoblash</Button>:<Button className="w-full gap-2" disabled={restoring||busy||ambiguous} onClick={()=>void start()}>{busy?<Loader2 className="h-4 w-4 animate-spin"/>:<ExternalLink className="h-4 w-4"/>}Shartnomani imzolash · {quote.period_months} oy</Button>}
  </>}
  {contract&&<>
   <p className="font-semibold text-foreground">{money(contract.total)} · {contract.months} oy</p>
   <p className="text-sm text-foreground">{getNasiyaContractStatusMeta(contract.status).label}</p>
   <p className="text-xs text-muted-foreground">{getNasiyaContractStatusMeta(contract.status).description}</p>
   {createdLabel&&<p className="text-xs text-muted-foreground">Yaratilgan vaqt: {createdLabel}</p>}
   {staleContract&&<p role="status" className="text-sm font-medium text-destructive">Bu shartnoma avval yaratilgan — bankda faollashtirish muddati tugagan bo‘lishi mumkin. Yangi shartnoma ochib imzolang.</p>}
   {!staleContract&&contract.checkoutUrl&&contract.status===0&&<Button disabled={busy} className="w-full gap-2" onClick={()=>void openSigning()}><ExternalLink className="h-4 w-4"/>Bank tasdiqlash oynasini ochish</Button>}
   {(contract.canRenew||contract.status===5)&&<>
    {!staleContract&&<p className="text-xs text-muted-foreground">Bankda «Faollashtirish muddati tugagan» chiqsa, SMSni qayta so‘rash eski shartnoma muddatini uzaytirmaydi.</p>}
    {!renewConfirm?<Button disabled={busy} variant={staleContract?'default':'outline'} className="w-full gap-2" onClick={()=>setRenewConfirm(true)}><RefreshCw className="h-4 w-4"/>{staleContract?'Yangi shartnoma yaratish':'Shartnomani yangilash'}</Button>:<div className="space-y-2">
     <p className="text-sm text-foreground">Eski imzolanmagan shartnoma yopiladi (eski bank oynasini yoping). Keyin yangi hisob-kitob va rozilik bilan davom etasiz.</p>
     <div className="grid grid-cols-2 gap-2"><Button disabled={busy} variant="outline" onClick={()=>setRenewConfirm(false)}>Ortga</Button><Button disabled={busy} variant="destructive" onClick={()=>void renew()}>Bekor qilib davom etish</Button></div>
    </div>}
   </>}
   {staleContract&&contract.checkoutUrl&&contract.status===0&&<Button disabled={busy} variant="outline" className="w-full gap-2" onClick={()=>void openSigning()}><ExternalLink className="h-4 w-4"/>Eski bank oynasini ochish</Button>}
   <Button variant="outline" className="w-full gap-2" disabled={busy} onClick={()=>void check()}>{busy?<Loader2 className="h-4 w-4 animate-spin"/>:<RefreshCw className="h-4 w-4"/>}Holatni tekshirish</Button>
  </>}
  {error&&<p role="alert" className="text-sm text-destructive break-words">{error}</p>}
  {registration&&<Button variant="outline" onClick={()=>void openCheckout(registration)} className="w-full gap-2"><ExternalLink className="h-4 w-4"/>Bankda ro‘yxatdan o‘tish</Button>}
 </div>;
}
