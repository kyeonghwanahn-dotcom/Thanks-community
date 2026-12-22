'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {MessageCircle,Send,Trash2,LockKeyhole,RefreshCw,ArrowDown,Users} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {readableError} from '../lib/media';
import {type Profile,fmt} from '../lib/data';
import {numberText} from '../lib/community';

type Message={id:string;author_id:string;body:string;created_at:string;profiles?:{nickname:string}|null};
type Props={me:Profile|null;online?:number;onLogin:()=>void;onNotify:(message:string)=>void};
export function ChatRoom({me,online,onLogin,onNotify}:Props){
  const [messages,setMessages]=useState<Message[]>([]),[value,setValue]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[connected,setConnected]=useState(false),[sending,setSending]=useState(false),[removing,setRemoving]=useState<string|null>(null);
  const scroller=useRef<HTMLDivElement>(null),stick=useRef(true),mounted=useRef(false),request=useRef(0),identity=useRef<string|undefined>(me?.id);
  const formRef=useRef<HTMLFormElement>(null);
  identity.current=me?.id;
  const load=useCallback(async()=>{
    if(!supabase||!me?.id)return;
    const id=++request.current;
    const uid=me.id;
    try{
      const {data,error:err}=await supabase.from('thanks_chat_messages').select('id,author_id,body,created_at,profiles(nickname)').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(100);
      if(err)throw err;
      if(mounted.current&&id===request.current&&identity.current===uid){
        const incoming=(data||[]).slice().reverse() as unknown as Message[];
        setMessages(previous=>JSON.stringify(previous)===JSON.stringify(incoming)?previous:incoming);setError('');
      }
    }catch(error){if(mounted.current&&id===request.current&&identity.current===uid)setError(readableError(error,'채팅 내용을 불러오지 못했습니다.'));}
    finally{if(mounted.current&&id===request.current&&identity.current===uid)setLoading(false);}
  },[me?.id]);
  useEffect(()=>{
    if(!supabase||!me?.id){setMessages([]);setConnected(false);setValue('');return;}
    mounted.current=true;stick.current=true;setLoading(true);setMessages([]);setError('');
    const client=supabase;
    void load();
    const channel=client.channel('thanks-chat-'+crypto.randomUUID())
      .on('postgres_changes',{event:'*',schema:'public',table:'thanks_chat_messages'},()=>void load())
      .subscribe(status=>{if(mounted.current)setConnected(status==='SUBSCRIBED');});
    // Automatic polling remains available if the realtime socket is unavailable.
    const timer=setInterval(()=>{if(document.visibilityState==='visible')void load();},10000);
    return()=>{mounted.current=false;request.current++;clearInterval(timer);void client.removeChannel(channel);};
  },[me?.id,load]);
  useEffect(()=>{if(stick.current&&scroller.current)scroller.current.scrollTop=scroller.current.scrollHeight;},[messages,loading]);
  async function send(e:FormEvent){
    e.preventDefault();
    if(!supabase||!me||sending||!value.trim())return;
    const text=value.trim();const uid=me.id;
    setSending(true);
    try{
      const {error}=await supabase.rpc('thanks_chat_send',{p_body:text});
      if(error)throw error;
      if(identity.current!==uid)return;
      setValue('');stick.current=true;await load();
    }catch(error){onNotify(readableError(error,'메시지를 전송하지 못했습니다.'));}
    finally{setSending(false);}
  }
  async function remove(message:Message){
    if(!supabase||!me||removing||!(me.role==='admin'||message.author_id===me.id)||!confirm('이 채팅 메시지를 삭제할까요?'))return;
    setRemoving(message.id);
    try{
      const {data,error}=await supabase.from('thanks_chat_messages').delete().eq('id',message.id).select('id').maybeSingle();
      if(error)throw error;if(!data)throw new Error('메시지 삭제 권한이 없거나 이미 삭제되었습니다.');await load();
    }catch(error){onNotify(readableError(error,'삭제에 실패했습니다.'));}finally{setRemoving(null);}
  }
  if(!me||!supabase)return <section className="panel chat-locked"><div className="chat-lock-icon"><LockKeyhole size={30}/></div><h2>감사마당 실시간 채팅방</h2><p>{supabase?'로그인 후 함께 감사와 기도를 나누세요.':'체험 모드에서는 실제 채팅을 이용할 수 없습니다.'}</p>{supabase&&<button className="primary" onClick={onLogin}>로그인하고 참여하기</button>}</section>;
  return <section className="panel chat-room">
    <header className="chat-heading"><div className="chat-heading-main"><span className="chat-heading-icon"><MessageCircle size={23}/></span><div><h2>실시간 채팅방</h2><p>감사와 기도, 따뜻한 일상을 함께 나눠요.</p></div></div><div className="chat-online"><Users size={15}/> 사이트 접속 {numberText(online)}명</div></header>
    <div className="chat-status"><span className={'live-marker '+(connected?'':'delayed')}><i/>{connected?'실시간 연결':'자동 갱신 모드'}</span><span>최근 100개 메시지 · 서로 존중해 주세요</span><button className="text-button" type="button" onClick={()=>void load()} aria-label="채팅 새로고침"><RefreshCw size={15}/></button></div>
    <div className="chat-messages" ref={scroller} role="log" aria-live="polite" onScroll={()=>{const el=scroller.current;if(el)stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<80;}}>
      {error&&<div className="chat-error">{error}<button className="text-button" type="button" onClick={()=>void load()}>다시 시도</button></div>}
      {loading?<p className="chat-empty">채팅을 불러오는 중입니다…</p>:messages.length===0&&!error?<p className="chat-empty">첫 인사를 남겨 보세요.</p>:messages.map(message=>{
        const mine=message.author_id===me.id;
        return <article key={message.id} className={'chat-message '+(mine?'mine':'')}>
          {!mine&&<span className="chat-avatar">{(message.profiles?.nickname||'회원').slice(0,1)}</span>}
          <div className="chat-message-main"><div className="chat-message-meta"><b>{mine?'나':message.profiles?.nickname||'회원'}</b><time>{fmt(message.created_at)}</time>{(mine||me.role==='admin')&&<button type="button" aria-label="채팅 메시지 삭제" disabled={removing===message.id} onClick={()=>void remove(message)}><Trash2 size={13}/></button>}</div><p>{message.body}</p></div>
        </article>;
      })}
    </div>
    <div className="chat-bottom"><button type="button" className="text-button chat-latest" onClick={()=>{stick.current=true;if(scroller.current)scroller.current.scrollTop=scroller.current.scrollHeight}}><ArrowDown size={13}/> 최신 메시지</button>
      <form className="chat-compose" ref={formRef} onSubmit={send}><textarea value={value} onChange={e=>setValue(e.target.value)} maxLength={500} rows={2} aria-label="채팅 메시지 입력" placeholder="따뜻한 이야기를 나누어 주세요." onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();formRef.current?.requestSubmit();}}}/><button className="primary" type="submit" disabled={!value.trim()||sending}><Send size={17}/> {sending?'전송 중':'전송'}</button></form>
      <div className="chat-compose-note"><span>Enter 전송 · Shift+Enter 줄바꿈</span><span>{value.length}/500</span></div>
    </div>
  </section>;
}
