import { describe,it,expect,vi } from 'vitest';
vi.mock('./nativeApp',()=>({isNativeApp:()=>false}));
vi.stubGlobal('Audio', undefined);
import {voiceKind,voicePhrase,speakNotification,setVoiceNotify} from './voiceNotify';
describe('Spoken MED ALL messages',()=>{
 it('uses a distinct transfer phrase',()=>{expect(voiceKind('Yangi o‘tkazma','Pul qabul qilindi')).toBe('transfer');expect(voicePhrase('transfer')).toBe("MED ALL. Sizda yangi o'tkazma bor.");});
 it('speaks a private-safe phrase, not patient content, and skips appointment reminders',async()=>{
  const speak=vi.fn();vi.stubGlobal('SpeechSynthesisUtterance',class{constructor(public text:string){}});vi.stubGlobal('speechSynthesis',{speak,getVoices:()=>[]});setVoiceNotify(true);
  await speakNotification('new-private-message','Yangi xabar','Private patient diagnosis');
  expect(speak.mock.calls[0][0].text).toBe('Med Oll. Sizda yangi xabar bor.');
  await speakNotification('appointment-test','Qabul eslatmasi');expect(speak).toHaveBeenCalledTimes(1);vi.unstubAllGlobals();
 });
});
import { uzForRussianVoice } from './voiceNotify';
describe('uzForRussianVoice', () => {
  it('transliterates Uzbek phrase for Russian voices', () => {
    expect(uzForRussianVoice("MED ALL. Sizda yangi o'tkazma bor.")).toBe('Мед Олл. Сизда янги утказма бор.');
  });
});

import { voicePhraseRu } from './voiceNotify';
describe('Russian fallback phrases', () => {
  it('uses natural Russian for transfers', () => { expect(voicePhraseRu('transfer')).toBe('Мед Олл. У вас новый перевод.'); });
  it('speaks Russian when only a Russian voice exists', async () => {
    vi.stubGlobal('Audio', undefined);const speak=vi.fn();vi.stubGlobal('SpeechSynthesisUtterance',class{lang='';constructor(public text:string){}});
    vi.stubGlobal('speechSynthesis',{speak,getVoices:()=>[{lang:'ru-RU'}]});setVoiceNotify(true);
    await speakNotification('ru-msg','Yangi xabar');
    expect(speak.mock.calls[0][0].text).toBe('Мед Олл. У вас новое сообщение.');
  });
});

import { voiceClipUrl } from './voiceNotify';
describe('recorded voices', () => {
  it('maps chosen voice and kind to a recorded clip', () => { expect(voiceClipUrl('transfer','leda')).toBe('/voice/leda-transfer.mp3'); });
});

describe('voice vs chime classification', () => {
  it('speaks payments that say "qabul qilindi" instead of chiming', () => { expect(voiceKind("To'lov qabul qilindi", '50 000 so‘m')).toBe('wallet'); });
  it('speaks generic reminders/messages', () => { expect(voiceKind('Yangi eslatma', 'Sizga xabar keldi')).toBe('message'); });
  it('keeps real visit reminders as appointment', () => { expect(voiceKind('Qabul eslatmasi', 'Ertaga 10:00')).toBe('appointment'); });
  it('speaks every confirmed cash wallet top-up as a wallet alert', () => {
    expect(voiceKind('Avans karta to‘ldirildi', '10 000 so‘m avans kartangizga qo‘shildi.', 'wallet')).toBe('wallet');
    expect(voicePhrase('wallet')).toBe("MED ALL. Hisobingiz to'ldirildi.");
  });
});
