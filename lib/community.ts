import {supabase} from './supabase';

export type CommunityStats={
  total_members:number; online_total:number; online_members:number; online_guests:number;
  today_visitors:number; total_visitors:number;
};
export type OnlineMember={id:string; nickname:string; last_seen:string};
export type AdminStats=CommunityStats & {members:OnlineMember[]};
let memoryId:string|undefined;

export function browserId():string{
  if(memoryId)return memoryId;
  try{
    const id=localStorage.getItem('thanks-community-browser-v1');
    if(id&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){memoryId=id;return id;}
    memoryId=crypto.randomUUID();
    localStorage.setItem('thanks-community-browser-v1',memoryId);
  }catch{memoryId=memoryId||crypto.randomUUID();}
  return memoryId;
}
export function isStats(value:unknown):value is CommunityStats{
  if(!value||typeof value!=='object')return false;
  const v=value as Record<string,unknown>;
  return ['total_members','online_total','online_members','online_guests','today_visitors','total_visitors'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k])&&(v[k] as number)>=0);
}
export const numberText=(value?:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,value).toLocaleString('ko-KR'):'—';

export async function heartbeat():Promise<CommunityStats>{
  if(!supabase)throw new Error('Supabase 연결이 필요합니다.');
  const {data,error}=await supabase.rpc('thanks_presence_tick',{p_browser:browserId()});
  if(error)throw error;
  if(!isStats(data))throw new Error('통계 형식이 올바르지 않습니다.');
  return data;
}
export async function recordView(postId:string):Promise<number|undefined>{
  if(!supabase)return;
  try{
    const {data,error}=await supabase.rpc('thanks_record_view',{p_post_id:postId,p_browser:browserId()});
    if(!error&&typeof data==='number'&&Number.isFinite(data))return data;
  }catch{/* 게시글 조회는 조회수 집계 오류와 별개로 계속된다. */}
}
