'use client';
import {useEffect,useState} from 'react';
import {RefreshCw,UserRound} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {heartbeat,isStats,numberText,type CommunityStats,type AdminStats} from '../lib/community';
import {fmt} from '../lib/data';

export function useCommunityStats(ready:boolean,memberId?:string){
  const [stats,setStats]=useState<CommunityStats|null>(null),[delayed,setDelayed]=useState(false);
  useEffect(()=>{
    if(!ready||!supabase)return;
    let active=true,running=false;
    const refresh=async()=>{
      if(!active||running||document.visibilityState==='hidden')return;
      running=true;
      try{const data=await heartbeat();if(active){setStats(data);setDelayed(false);}}
      catch{if(active)setDelayed(true);}
      finally{running=false;}
    };
    void refresh();
    const timer=window.setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return()=>{active=false;window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[ready,memberId]);
  return {stats,delayed};
}
export function AdminPresence(){
  const [data,setData]=useState<AdminStats|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!supabase)return;
    let active=true,running=false;
    const client=supabase;
    const refresh=async()=>{
      if(running||!active)return;
      running=true;
      try{
        const {data:value,error:err}=await client.rpc('thanks_admin_stats');
        if(err)throw err;
        if(!isStats(value)||!Array.isArray((value as AdminStats).members))throw new Error('통계 형식 오류');
        if(active){setData(value as AdminStats);setError('');}
      }catch{if(active)setError('접속 현황을 불러오지 못했습니다. Supabase 설정을 확인해 주세요.');}
      finally{running=false;}
    };
    void refresh();
    const timer=window.setInterval(refresh,15000);
    return()=>{active=false;clearInterval(timer);};
  },[retry]);
  return <section className="admin-presence">
    <div className="admin-presence-heading"><h3>회원·접속 현황</h3><button type="button" aria-label="접속 현황 새로고침" className="outline" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={14}/> 새로고침</button></div>
    <div className="admin-metrics">
      {[['총 가입자',data?.total_members],['현재 접속',data?.online_total],['접속 회원',data?.online_members],['접속 비회원',data?.online_guests],['오늘 방문',data?.today_visitors],['누적 방문',data?.total_visitors]].map(([label,value])=><div key={String(label)}><b>{numberText(typeof value==='number'?value:undefined)}</b><span>{label}</span></div>)}
    </div>
    <h4>현재 접속 중인 회원</h4>
    <p className="stats-explanation">최근 90초 내 활동한 회원 · 비회원의 개인정보는 표시하지 않습니다.</p>
    {!supabase?<p className="empty-small">체험 모드에서는 실제 접속 정보를 조회할 수 없습니다.</p>:error?<p className="media-error">{error}</p>:!data?<p className="empty-small">접속 정보를 불러오는 중입니다…</p>:data.members.length===0?<p className="empty-small">현재 접속 중인 회원이 없습니다.</p>:<div className="online-members">{data.members.map(member=><div key={member.id}><span className="online-avatar"><UserRound size={16}/></span><b>{member.nickname}</b><small>{fmt(member.last_seen)}</small></div>)}</div>}
    {data&&data.online_members>data.members.length&&<p className="stats-explanation">최근 활동한 회원 최대 200명을 표시합니다.</p>}
  </section>;
}
