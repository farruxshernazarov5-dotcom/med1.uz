import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CreditCard } from 'lucide-react';
import NasiyaPaymentPanel from './NasiyaPaymentPanel';
export default function NasiyaPayButton({amount,purpose,referenceId,returnUrl,disabled=false}: {amount:number;purpose:string;referenceId?:string;returnUrl?:string;disabled?:boolean}) {
 const [open,setOpen]=useState(false);
 return <>
  <Button variant="outline" className="gap-2" disabled={disabled||amount<=0} onClick={()=>setOpen(true)}><CreditCard className="h-4 w-4"/>Uzum Nasiya</Button>
  <Dialog open={open} onOpenChange={setOpen}><DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Uzum Nasiya orqali to‘lash</DialogTitle></DialogHeader><NasiyaPaymentPanel amount={amount} purpose={purpose} referenceId={referenceId} returnUrl={returnUrl}/></DialogContent></Dialog>
 </>;
}
