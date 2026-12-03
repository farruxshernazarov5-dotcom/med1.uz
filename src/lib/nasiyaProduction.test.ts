import { describe, expect, it } from 'vitest';
import { NASIYA_PRODUCTION_URL, resolveNasiyaProductionUrl, productionNasiyaTariff, canConfirmNasiya, canRenewNasiya, nasiyaCancellationOrderId, isUnsignedCancelUnsupported, isNasiyaActivationStale } from '../../supabase/functions/_shared/nasiya-production';
import { nasiyaThreeMonthQuote, nasiyaPriceForPeriod } from './nasiyaPricing';
describe('Production Nasiya rules',()=>{
 it('uses the bank production server',()=>{expect(NASIYA_PRODUCTION_URL).toBe('https://merchants-api.uzumnasiya.uz');});
 it('accepts only uzumnasiya.uz production URLs and rejects sandbox or untrusted hosts',()=>{
  expect(resolveNasiyaProductionUrl(undefined)).toBe('https://merchants-api.uzumnasiya.uz');
  expect(resolveNasiyaProductionUrl('https://merchants-api.uzumnasiya.uz/')).toBe('https://merchants-api.uzumnasiya.uz');
  expect(resolveNasiyaProductionUrl('https://merchants-api.unfintech.uz')).toBeNull();
  expect(resolveNasiyaProductionUrl('http://merchants-api.uzumnasiya.uz')).toBeNull();
  expect(resolveNasiyaProductionUrl('https://uzumnasiya.uz.evil.test')).toBeNull();
 });
 it('adds 13% to a 1,000,000 sum service only for three months',()=>{
  expect(nasiyaPriceForPeriod(1_000_000,3)).toBe(1_130_000);
  expect(nasiyaPriceForPeriod(1_000_000,6)).toBe(1_000_000);
  expect(nasiyaPriceForPeriod(1_000_000,12)).toBe(1_000_000);
 });
 it('leaves 1,017,000 after the agreed ten percent merchant deduction',()=>{expect(nasiyaThreeMonthQuote(1_000_000).total*90/100).toBe(1_017_000);});
 it('uses the bank total for six and twelve months, without adding another surcharge',()=>{
  const bank=[{tariff:'six',period_months:6,is_available:true,origin:1000000,total:1290000},{tariff:'twelve',period_months:12,is_available:true,origin:1000000,total:1200000}];
  expect(productionNasiyaTariff(bank,1000000,6)).toMatchObject({price:1000000,total:1290000});
  expect(productionNasiyaTariff(bank,1000000,12)).toMatchObject({price:1000000,total:1200000});
 });
 it('does not silently finance a different term when three months is unavailable',()=>{expect(productionNasiyaTariff([{tariff:'six',period_months:6,is_available:true,origin:1130000,total:1400000}],1000000,3)).toBeNull();});
 it('rejects unavailable or undersized three-month quotes',()=>{
  expect(productionNasiyaTariff([{tariff:'three',period_months:3,is_available:false,origin:1130000,total:1130000}],1000000,3)).toBeNull();
  expect(productionNasiyaTariff([{tariff:'three',period_months:3,is_available:true,origin:1120000,total:1120000}],1000000,3)).toBeNull();
 });
 it('confirms only after the bank reports status 2',()=>{expect(canConfirmNasiya(2)).toBe(true);for(const s of [null,0,1,5,9])expect(canConfirmNasiya(s)).toBe(false);});
 it('replaces only unsigned pending contracts, never signed or completed debts',()=>{
  expect(canRenewNasiya(0,false,'pending')).toBe(true);
  expect(canRenewNasiya(0,true,'pending')).toBe(false);
  for(const status of [null,1,2,3,4,5,9])expect(canRenewNasiya(status,false,'pending')).toBe(false);
  for(const status of ['paid','completed','cancelled','refunded'])expect(canRenewNasiya(0,false,status)).toBe(false);
 });
 it('uses the bank order ID for cancellation and rejects missing/unsafe IDs',()=>{
  expect(nasiyaCancellationOrderId('68221101')).toBe(68221101);
  expect(nasiyaCancellationOrderId(68221101)).toBe(68221101);
  for(const value of [null,undefined,'',0,-1,'68221101junk',Number.MAX_SAFE_INTEGER+1])expect(nasiyaCancellationOrderId(value)).toBeNull();
 });
 it('recognizes the bank refusal to cancel unsigned draft contracts only on HTTP 400/422',()=>{
  expect(isUnsignedCancelUnsupported(400,'Полная отмена невозможна для данного контракта')).toBe(true);
  expect(isUnsignedCancelUnsupported(422,'Полная отмена невозможна')).toBe(true);
  expect(isUnsignedCancelUnsupported(500,'Полная отмена невозможна для данного контракта')).toBe(false);
  expect(isUnsignedCancelUnsupported(400,'Неверный токен')).toBe(false);
  expect(isUnsignedCancelUnsupported(400,null)).toBe(false);
 });
 it('flags unsigned contracts older than 10 minutes as stale',()=>{
  const now=Date.parse('2026-12-03T05:00:00Z');
  expect(isNasiyaActivationStale('2026-12-03T04:55:00Z',now)).toBe(false);
  expect(isNasiyaActivationStale('2026-12-03T04:49:00Z',now)).toBe(true);
  expect(isNasiyaActivationStale('2026-12-02T08:00:25Z',now)).toBe(true);
  expect(isNasiyaActivationStale(null,now)).toBe(false);
  expect(isNasiyaActivationStale('invalid-date',now)).toBe(false);
 });
});
