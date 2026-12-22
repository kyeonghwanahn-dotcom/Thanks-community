'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {BookOpen,Heart,HandHeart,MessageCircle,MessagesSquare,Leaf,Sprout,NotebookPen,Menu,Search,PenLine,LogIn,UserRound,ChevronRight,Flame,ThumbsUp,Clock,ShieldCheck,Megaphone,X,LogOut,House,Plus,CornerDownRight,ArrowLeft,Trash2,Eye,HandCoins,Music,Church,Radio,Users} from 'lucide-react';
import {boards,demoPosts,demoComments,demoBanners,level,gratitudeRank,fmt,type Post,type Comment,type Profile,type Banner} from '../lib/data';
import {supabase} from '../lib/supabase';
import {MediaComposer,PostMedia,MediaIndicator} from './post-media';
import {emptyMedia,uploadMedia,removeMedia,youtubeId,readableError} from '../lib/media';
import {useCommunityStats,AdminPresence} from './community-stats';
import {ChatRoom} from './chat-room';
import {recordView,numberText} from '../lib/community';
const icons=[Heart,NotebookPen,MessageCircle,HandHeart,BookOpen,Leaf,MessagesSquare,HandCoins,Music,Church,Megaphone];
const read=<T,>(key:string,fallback:T):T=>{try{return JSON.parse(localStorage.getItem('grace-'+key)||'null')??fallback}catch{return fallback}};
const safeLink=(s:string)=>/^https?:\/\//i.test(s)?s:undefined;
type Modal='login'|'signup'|'write'|'edit'|'admin'|null;
function Lv({p}:{p?:Profile}){return <span className="level">Lv.{level(p?.xp||0)}</span>}
export default function Home(){
 const [posts,setPosts]=useState<Post[]>(supabase?[]:demoPosts),[comments,setComments]=useState<Comment[]>(supabase?[]:demoComments),[banners,setBanners]=useState<Banner[]>(supabase?[]:demoBanners),[me,setMe]=useState<Profile|null>(null),[liked,setLiked]=useState<string[]>([]),[board,setBoard]=useState('all'),[sort,setSort]=useState('recent'),[query,setQuery]=useState(''),[detail,setDetail]=useState<string|null>(null),[modal,setModal]=useState<Modal>(null),[menu,setMenu]=useState(false),[toast,setToast]=useState(''),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[reply,setReply]=useState<string|null>(null),[comment,setComment]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[nickname,setNickname]=useState(''),[title,setTitle]=useState(''),[body,setBody]=useState(''),[writeBoard,setWriteBoard]=useState('free');
 const [bannerTitle,setBannerTitle]=useState(''),[bannerDesc,setBannerDesc]=useState(''),[bannerLink,setBannerLink]=useState('');
 const [images,setImages]=useState<File[]>([]),[video,setVideo]=useState<File|null>(null),[youtube,setYoutube]=useState(''),[mediaStatus,setMediaStatus]=useState('');
 const [editing,setEditing]=useState<Post|null>(null),[keptImages,setKeptImages]=useState<string[]>([]),[keptVideo,setKeptVideo]=useState<string|null>(null);
 const notify=(s:string)=>setToast(s);
 const {stats:communityStats}=useCommunityStats(ready,me?.id);
 const load=async(uid?:string)=>{if(!supabase)return; const [p,c,b,v,u]=await Promise.all([supabase.from('posts').select('*,profiles!posts_author_id_fkey(*),comments(count),votes(count)').order('created_at',{ascending:false}),supabase.from('comments').select('*,profiles(*)').order('created_at'),supabase.from('banners').select('*'),uid?supabase.from('votes').select('post_id').eq('user_id',uid):Promise.resolve({data:[]}),uid?supabase.from('profiles').select('*').eq('id',uid).maybeSingle():Promise.resolve({data:null})]); if(p.error||c.error||b.error){notify('데이터를 불러오지 못했습니다. Supabase 설정을 확인해 주세요.');return}setPosts((p.data as Post[]).map(post=>post.board_id==='relay'?{...post,board_id:'journal'}:post));setComments(c.data as Comment[]);setBanners(b.data as Banner[]);setLiked((v.data||[]).map((x:{post_id:string})=>x.post_id));setMe(u.data as Profile|null)};
 useEffect(()=>{if(!supabase){setPosts(read('posts',demoPosts).map(post=>post.board_id==='relay'?{...post,board_id:'journal'}:post));setComments(read('comments',demoComments));setBanners(read('banners',demoBanners));setMe(read('me',null));setLiked(read('liked-'+(read<Profile|null>('me',null)?.id||'guest'),[]));setReady(true);return}setPosts([]);setComments([]);setBanners([]);supabase.auth.getSession().then(({data})=>{load(data.session?.user.id).finally(()=>setReady(true))});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{setTimeout(()=>void load(s?.user.id),0)});return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(ready&&!supabase){const values={posts,comments,banners,me,['liked-'+(me?.id||'guest')]:liked};Object.entries(values).forEach(([k,v])=>localStorage.setItem('grace-'+k,JSON.stringify(v)));if(me)localStorage.setItem('grace-profile-'+me.id,JSON.stringify(me)) }},[ready,posts,comments,banners,me,liked]);
 useEffect(()=>{if(toast){const id=setTimeout(()=>setToast(''),4200);return()=>clearTimeout(id)}},[toast]);
 const count=(p:Post,key:'comments'|'votes')=>p[key]?.[0]?.count||0;
 const visible=posts.filter(p=>!p.hidden);
 const popular=[...visible].sort((a,b)=>count(b,'votes')-count(a,'votes')||Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,5);
 const filtered=visible.filter(p=>(board==='all'||p.board_id===board)&&(!query||[p.title,p.body,p.profiles?.nickname||''].join(' ').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>sort==='popular'?(count(b,'votes')-count(a,'votes')||Date.parse(b.created_at)-Date.parse(a.created_at)):Date.parse(b.created_at)-Date.parse(a.created_at));
 const selected=visible.find(p=>p.id===detail);
 function navigate(id:string,nextSort:'recent'|'popular'='recent'){setBoard(id);setSort(nextSort);setDetail(null);setQuery('');setMenu(false)}
 function openPopular(){navigate('all','popular');window.scrollTo({top:0,behavior:'smooth'})}
 function requireUser(action:()=>void){if(!me){setModal('login');notify('로그인 후 이용해 주세요.')}else action()}
 function write(target?:string){requireUser(()=>{setEditing(null);setKeptImages([]);setKeptVideo(null);setWriteBoard(target|| (board==='all'?'thanks':board==='notice'&&me?.role!=='admin'?'thanks':board));setTitle('');setBody('');setImages([]);setVideo(null);setYoutube('');setMediaStatus('');setModal('write')})}
 function editPost(post:Post){
  if(!me||me.id!==post.author_id||post.hidden||busy)return;
  setEditing(post);setTitle(post.title);setBody(post.body);setWriteBoard(post.board_id);
  setImages([]);setVideo(null);setYoutube(post.youtube_id?`https://youtu.be/${post.youtube_id}`:'');
  setKeptImages(post.image_paths||[]);setKeptVideo(post.video_path||null);setMediaStatus('');setModal('edit');
 }
 async function saveEdit(e:FormEvent){
  e.preventDefault();
  if(!me||!editing||editing.author_id!==me.id||busy||!title.trim()||!body.trim())return;
  const yt=youtubeId(youtube);
  if(youtube.trim()&&!yt){notify('올바른 유튜브 영상 주소를 입력하세요.');return;}
  if(keptImages.length+images.length>5){notify('사진은 최대 5장입니다.');return;}
  if(writeBoard==='notice'&&me.role!=='admin'){notify('공지사항은 관리자만 작성할 수 있습니다.');return;}
  const current=editing;
  const newMedia=emptyMedia();
  setBusy(true);
  let started=false,rejected=false,saved=false;
  try{
   if((images.length||video)&&!supabase)throw new Error('체험 모드에서는 파일을 업로드할 수 없습니다.');
   if(supabase&&(images.length||video))await uploadMedia(me.id,images,video,yt,setMediaStatus,newMedia);
   const payload={title:title.trim(),body:body.trim(),board_id:writeBoard,image_paths:[...keptImages,...newMedia.image_paths],video_path:newMedia.video_path||keptVideo,youtube_id:yt};
   let revision=(current.edit_version||0)+1;
   if(supabase){
    setMediaStatus('수정 내용을 저장하는 중입니다…');
    started=true;
    const {data,error}=await supabase.rpc('thanks_edit_post',{
     p_post_id:current.id,p_expected_version:current.edit_version||0,p_board_id:payload.board_id,p_title:payload.title,p_body:payload.body,p_images:payload.image_paths,p_video:payload.video_path,p_youtube:payload.youtube_id
    });
    if(error){rejected=!!error.code&&/^(22|23|42|P0001|PGRST202)/.test(error.code);throw error;}
    revision=typeof data==='number'?data:revision;
   }
   saved=true;
   setPosts(list=>list.map(post=>post.id===current.id?{...post,...payload,edit_version:revision,edited_at:new Date().toISOString()}:post));
   const removed={image_paths:(current.image_paths||[]).filter(path=>!payload.image_paths.includes(path)),video_path:current.video_path&&current.video_path!==payload.video_path?current.video_path:null};
   const cleaned=await removeMedia(removed);
   setBoard(writeBoard);setDetail(current.id);setModal(null);setEditing(null);setImages([]);setVideo(null);setKeptImages([]);setKeptVideo(null);setYoutube('');
   if(supabase)await load(me.id);
   notify(cleaned?'게시글을 수정했습니다.':'글을 수정했지만 일부 이전 파일 정리가 필요합니다.');
  }catch(error){
   const message=readableError(error,'수정에 실패했습니다.');
   if(!started||rejected){
    const cleaned=await removeMedia(newMedia);
    notify(cleaned?message:message+' 일부 파일은 관리자 확인이 필요합니다.');
   }else if(saved){setModal(null);notify('수정은 저장되었습니다. 새로고침해 주세요.');}
   else notify('수정 결과를 확인할 수 없습니다. 새로고침해 확인해 주세요. '+message);
  }finally{setBusy(false);setMediaStatus('');}
 }
 function addXP(x:number){setMe(p=>p?{...p,xp:p.xp+x}:p)}
 async function authenticate(e:FormEvent){e.preventDefault();setBusy(true);try{if(supabase){const result=modal==='signup'?await supabase.auth.signUp({email,password,options:{data:{nickname},emailRedirectTo:window.location.origin}}):await supabase.auth.signInWithPassword({email,password});if(result.error)throw result.error;await load(result.data.user?.id&&result.data.session?result.data.user.id:undefined);notify(result.data.session?'환영합니다!':'이메일 인증 링크를 확인해 주세요.')}else{const id='demo-'+email.toLowerCase();setMe(read('profile-'+id,{id,nickname:nickname.trim()||email.split('@')[0],xp:0,role:'member'}));setLiked(read('liked-'+id,[]));notify('체험 계정으로 로그인했습니다.')}setModal(null);setPassword('')}catch(e){notify(e instanceof Error?e.message:'로그인 처리에 실패했습니다.')}finally{setBusy(false)}}
 async function logout(){if(supabase){const {error}=await supabase.auth.signOut();if(error){notify(error.message);return}}setMe(null);setLiked([]);notify('로그아웃했습니다.')}
 async function submitPost(e:FormEvent){
  e.preventDefault();
  if(!me||!title.trim()||!body.trim()||busy)return;
  const yt=youtubeId(youtube);
  if(youtube.trim()&&!yt){notify('올바른 유튜브 영상 주소를 입력하세요.');return;}
  if((images.length||video)&&!supabase){notify('체험 모드에서는 파일을 업로드할 수 없습니다.');return;}
  setBusy(true);
  const media=emptyMedia();
  media.youtube_id=yt;
  let insertStarted=false, insertRejected=false, inserted=false;
  try{
   const input={board_id:writeBoard,title:title.trim(),body:body.trim(),author_id:me.id};
   if(supabase){
    if(images.length||video)await uploadMedia(me.id,images,video,yt,setMediaStatus,media);
    setMediaStatus('게시글을 등록하는 중입니다…');
    // Text-only posts remain compatible even before the media migration.
    const payload=(media.image_paths.length||media.video_path||media.youtube_id)?{...input,...media}:input;
    insertStarted=true;
    const {data,error}=await supabase.from('posts').insert(payload).select('id').single();
    if(error){insertRejected=!!error.code&&/^(22|23|42|PGRST204)/.test(error.code);throw error;}
    inserted=true;
    await load(me.id);setDetail(data.id);
   }else{
    const p={...input,...media,id:crypto.randomUUID(),created_at:new Date().toISOString(),profiles:{...me,xp:me.xp+20},votes:[{count:0}],comments:[{count:0}]};
    setPosts(a=>[p,...a]);addXP(20);setDetail(p.id);
   }
   setBoard(writeBoard);setImages([]);setVideo(null);setYoutube('');setModal(null);notify('게시글을 등록했습니다.');
  }catch(error){
   const message=readableError(error,'등록에 실패했습니다.');
   if(!insertStarted||insertRejected){
    const cleaned=await removeMedia(media);
    notify(cleaned?message:message+' 일부 파일은 관리자 확인이 필요합니다.');
   }else if(inserted){setModal(null);notify('게시글은 등록되었지만 목록 갱신에 실패했습니다. 새로고침해 주세요.');}
   else notify('등록 결과를 확인할 수 없습니다. 새로고침하여 게시글이 등록됐는지 먼저 확인해 주세요. '+message);
  }finally{setBusy(false);setMediaStatus('');}
 }
 async function vote(p:Post){requireUser(async()=>{if(!me)return;const exists=liked.includes(p.id);if(supabase){const r=exists?await supabase.from('votes').delete().eq('post_id',p.id).eq('user_id',me.id):await supabase.from('votes').insert({post_id:p.id,user_id:me.id});if(r.error){notify(r.error.message);return}await load(me.id)}else{setLiked(a=>exists?a.filter(x=>x!==p.id):[...a,p.id]);setPosts(a=>a.map(x=>x.id===p.id?{...x,votes:[{count:Math.max(0,count(x,'votes')+(exists?-1:1))}]}:x))}notify(exists?'추천을 취소했습니다.':'추천했습니다.')})}
 async function sendComment(e:FormEvent){e.preventDefault();if(!me){setModal('login');return}if(!selected||!comment.trim())return;setBusy(true);try{const input={post_id:selected.id,author_id:me.id,body:comment.trim(),parent_id:reply};if(supabase){const {error}=await supabase.from('comments').insert(input);if(error)throw error;await load(me.id)}else{setComments(a=>[...a,{...input,id:crypto.randomUUID(),created_at:new Date().toISOString(),profiles:{...me,xp:me.xp+5}}]);setPosts(a=>a.map(p=>p.id===selected.id?{...p,comments:[{count:count(p,'comments')+1}]}:p));addXP(5)}setComment('');setReply(null);notify('댓글을 등록했습니다.')}catch(e){notify(e instanceof Error?e.message:'댓글 등록에 실패했습니다.')}finally{setBusy(false)}}
 async function removePost(p:Post){
  if(!me||!(me.role==='admin'||p.author_id===me.id)||busy||!confirm('게시글과 첨부파일을 삭제할까요?'))return;
  setBusy(true);
  try{
   if(supabase){
    const {data,error}=await supabase.from('posts').delete().eq('id',p.id).select('id').maybeSingle();
    if(error)throw error;
    if(!data)throw new Error('삭제할 권한이 없거나 이미 삭제된 글입니다.');
    const cleaned=await removeMedia(p);
    await load(me.id);setDetail(null);
    notify(cleaned?'게시글을 삭제했습니다.':'게시글은 삭제했지만 일부 첨부파일 정리는 관리자 확인이 필요합니다.');
   }else{setPosts(a=>a.filter(x=>x.id!==p.id));setComments(a=>a.filter(x=>x.post_id!==p.id));setDetail(null);notify('게시글을 삭제했습니다.');}
  }catch(error){notify(readableError(error,'삭제에 실패했습니다.'));}finally{setBusy(false);}
 }
 async function bannerSave(e:FormEvent){e.preventDefault();if(me?.role!=='admin')return;if(bannerLink&&!safeLink(bannerLink)){notify('https:// 또는 http:// 주소를 입력하세요.');return}const input={title:bannerTitle.trim(),description:bannerDesc.trim(),link:bannerLink.trim(),active:true};if(supabase){const {error}=await supabase.from('banners').insert(input);if(error){notify(error.message);return}await load(me.id)}else setBanners(a=>[...a,{...input,id:crypto.randomUUID()}]);setBannerTitle('');setBannerDesc('');setBannerLink('');notify('배너를 추가했습니다.')}
 async function bannerToggle(b:Banner){if(me?.role!=='admin')return;if(supabase){const {error}=await supabase.from('banners').update({active:!b.active}).eq('id',b.id);if(error){notify(error.message);return}await load(me.id)}else setBanners(a=>a.map(x=>x.id===b.id?{...x,active:!x.active}:x))}
 function openPost(p:Post){if(board==='chat')setBoard(p.board_id);setDetail(p.id);setReply(null);setComment('');window.scrollTo({top:0,behavior:'smooth'});if(supabase)void recordView(p.id).then(value=>{if(typeof value==='number')setPosts(items=>items.map(x=>x.id===p.id?{...x,view_count:Math.max(x.view_count||0,value)}:x))});else setPosts(items=>items.map(x=>x.id===p.id?{...x,view_count:(x.view_count||0)+1}:x))}

 const name=board==='all'?(sort==='popular'?'인기 게시글':'전체 게시글'):boards.find(b=>b.id===board)?.name;
 return <div className="site"><header className="top"><div className="top-inner"><button className="hamburger" aria-label="메뉴" onClick={()=>setMenu(!menu)}><Menu/></button><button className="brand" onClick={()=>navigate('all')}><span className="brand-icon"><Sprout size={29} strokeWidth={2.25}/></span><span><b>감사마당</b><small>THANKS COMMUNITY</small></span></button><nav className="top-nav"><button onClick={()=>navigate('all')}>커뮤니티</button><button onClick={()=>navigate('word')}>말씀 묵상</button><button onClick={()=>navigate('prayer')}>기도 나눔</button><button onClick={()=>navigate('chat')}>실시간 채팅</button><button className={board==='all'&&sort==='popular'&&!detail?'active':''} aria-pressed={board==='all'&&sort==='popular'&&!detail} onClick={openPopular}>인기글</button></nav><div className="header-actions"><button className="mobile-chat" aria-label="실시간 채팅방" onClick={()=>navigate('chat')}><MessageCircle size={20}/></button>{me?<><span className="user-chip"><UserRound size={17}/>{me.nickname}</span><button aria-label="로그아웃" onClick={logout}><LogOut size={19}/></button></>:<><button onClick={()=>setModal('login')}><LogIn size={17}/> 로그인</button><button className="join" onClick={()=>setModal('signup')}>회원가입</button></>}</div></div></header>
 <div className="subbar"><div><span><span className="status-dot"/> 감사를 심고, 사랑을 거두다</span><span className="subbar-stats"><span><Users size={13}/> 가입자 <b>{numberText(communityStats?.total_members)}</b>명</span><span><Radio size={13}/> 접속 <b>{numberText(communityStats?.online_total)}</b>명</span><span>오늘 방문 <b>{numberText(communityStats?.today_visitors)}</b></span><span>누적 방문 <b>{numberText(communityStats?.total_visitors)}</b></span></span></div></div>
 <div className="layout">
 <aside className={'left '+(menu?'mobile-open':'')}><div className="side-title">커뮤니티</div><button className={'side-link '+(board==='all'&&sort!=='popular'?'active':'')} onClick={()=>navigate('all')}><House size={18}/> 전체 게시글</button>{boards.map((b,i)=>{const Icon=icons[i];return <button key={b.id} className={'side-link side-category-'+b.id+' '+(board===b.id?'active':'')} onClick={()=>navigate(b.id)}><Icon size={18}/>{b.name}</button>})}<div className="side-line"/><button className={'side-link chat-side-link '+(board==='chat'?'active':'')} onClick={()=>navigate('chat')}><MessageCircle size={18}/> 실시간 채팅방</button><button className={'side-link '+(board==='all'&&sort==='popular'&&!detail?'active':'')} onClick={openPopular}><Flame size={18}/> 인기 게시글</button>{(me?.role==='admin'||!supabase)&&<button className="side-link" onClick={()=>{if(!supabase&&me?.role!=='admin'){setMe(read('profile-demo-admin',{id:'demo-admin',nickname:'체험 관리자',xp:0,role:'admin'}));setLiked(read('liked-demo-admin',[]));notify('체험 관리자 모드입니다.')}setModal('admin')}}><ShieldCheck size={18}/> {supabase?'관리자 페이지':'관리자 체험'}</button>}<div className="side-note"><BookOpen size={21}/><b>감사를 함께 심어요</b><p>작은 감사가 누군가의 삶에 큰 위로가 됩니다. 서로의 이야기를 존중해 주세요.</p></div></aside>
 <main className="main">{!detail&&board==='all'&&sort!=='popular'&&<><section className="hero gratitude-hero"><div className="hero-content"><h1>감사를 심고, 사랑을 거두다.</h1><p>하나님께 감사를, 이웃에게 사랑을.</p><button onClick={()=>write('thanks')}>오늘의 감사 남기기 <PenLine size={16}/></button></div></section><section className="main-verse"><div><BookOpen size={19}/><strong>오늘의 감사 말씀</strong></div><blockquote>범사에 감사하라. 이것이 그리스도 예수 안에서 너희를 향하신 하나님의 뜻이니라.</blockquote><span>데살로니가전서 5:18</span></section><div className="gratitude-quick"><button className="quick-journal" onClick={()=>navigate('journal')}><span className="quick-icon"><NotebookPen size={23}/></span><span><b>감사일기</b><small>오늘의 감사를 기록해요</small></span></button><button className="quick-prayer" onClick={()=>navigate('prayer')}><span className="quick-icon"><HandHeart size={23}/></span><span><b>기도 요청</b><small>함께 기도해요</small></span></button><button className="quick-free" onClick={()=>navigate('free')}><span className="quick-icon"><MessagesSquare size={23}/></span><span><b>자유게시판</b><small>일상과 믿음을 나눠요</small></span></button></div></>}
 {board==='chat'?<ChatRoom me={me} online={communityStats?.online_total} onLogin={()=>setModal('login')} onNotify={notify}/>:selected?<section className="panel detail"><button className="back" onClick={()=>setDetail(null)}><ArrowLeft size={16}/> 게시글 목록</button><span className={'category cat-'+selected.board_id}>{boards.find(b=>b.id===selected.board_id)?.name}</span><h1>{selected.title}</h1><div className="post-meta"><Lv p={selected.profiles}/>{selected.profiles?.nickname||'회원'}<span>· {fmt(selected.created_at)}</span><span className="detail-view-count"><Eye size={14}/> 조회 {numberText(selected.view_count||0)}</span><span className="detail-view-count"><ThumbsUp size={14}/> 추천 {numberText(count(selected,'votes'))}</span>{selected.edited_at&&<span className="edited-note">· 수정 {fmt(selected.edited_at)}</span>}</div><div className="post-body">{selected.body}</div><PostMedia key={selected.id} post={selected}/><div className="detail-actions"><button className={liked.includes(selected.id)?'pressed':''} onClick={()=>vote(selected)}><ThumbsUp size={18}/> 추천 {count(selected,'votes')}</button>{me?.id===selected.author_id&&<button className="edit-action" onClick={()=>editPost(selected)} disabled={busy}><PenLine size={16}/> 수정</button>}{(me?.role==='admin'||me?.id===selected.author_id)&&<button className="delete-action" onClick={()=>removePost(selected)}><Trash2 size={16}/> 삭제</button>}</div><h3 className="comment-title">댓글 {comments.filter(c=>c.post_id===selected.id).length}</h3>{comments.filter(c=>c.post_id===selected.id&&!c.parent_id).map(c=><div className="comment-group" key={c.id}><div className="comment-row"><span className="avatar"><UserRound size={17}/></span><div><div className="post-meta"><Lv p={c.profiles}/>{c.profiles?.nickname||'회원'}<span>{fmt(c.created_at)}</span></div><p>{c.body}</p><button className="text-button" onClick={()=>requireUser(()=>setReply(c.id))}>답글</button></div></div>{comments.filter(x=>x.parent_id===c.id).map(x=><div key={x.id} className="comment-row nested"><CornerDownRight size={16}/><div><div className="post-meta"><Lv p={x.profiles}/>{x.profiles?.nickname||'회원'}</div><p>{x.body}</p></div></div>)}</div>)}<form className="comment-form" onSubmit={sendComment}>{reply&&<div className="reply-label">답글 작성 중 <button type="button" onClick={()=>setReply(null)}>취소</button></div>}<textarea value={comment} onChange={e=>setComment(e.target.value)} placeholder={me?'따뜻한 마음으로 댓글을 남겨주세요.':'로그인 후 댓글을 남겨주세요.'} maxLength={2000} required/><button className="primary" disabled={busy}>댓글 등록</button></form></section>:<section className="panel board-panel"><div className="board-heading"><div><h2>{query?'검색 결과':name}</h2><p>{board==='all'?(sort==='popular'?'가장 많은 추천을 받은 게시글부터 확인해요.':'오늘의 감사와 믿음의 이야기를 함께 나눠요.'):boards.find(b=>b.id===board)?.description}</p></div><button className="primary" onClick={()=>write()}><PenLine size={16}/> 글쓰기</button></div><div className="filter-row"><div className="tabs"><button className={sort==='recent'?'selected':''} onClick={()=>setSort('recent')}><Clock size={15}/> 최신글</button><button className={sort==='popular'?'selected':''} onClick={()=>setSort('popular')}><Flame size={15}/> 인기글</button></div><label className="search"><Search size={17}/><input aria-label="게시글 검색" placeholder="게시글 검색" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button onClick={()=>setQuery('')} aria-label="검색 초기화"><X size={14}/></button>}</label></div><div className="table-head"><span>제목</span><span>작성자</span><span>조회</span><span>추천</span><span>날짜·시간</span></div>{!ready&&supabase?<div className="empty">게시글을 불러오는 중입니다.</div>:filtered.length===0?<div className="empty">게시글이 없습니다. 첫 이야기를 나눠 보세요.</div>:filtered.map(p=><button className="post-row" key={p.id} onClick={()=>openPost(p)}><div className="post-title"><span className={'category cat-'+p.board_id}>{boards.find(b=>b.id===p.board_id)?.name}</span><b>{p.title}</b><MediaIndicator post={p}/>{count(p,'comments')>0&&<span className="comment-count">[{count(p,'comments')}]</span>}</div><span className="author"><Lv p={p.profiles}/>{p.profiles?.nickname||'회원'}</span><span className="view-count" title="조회수"><Eye size={13}/>{numberText(p.view_count||0)}</span><span className="vote-count" title="추천수"><ThumbsUp size={13}/>{numberText(count(p,'votes'))}</span><time>{fmt(p.created_at)}</time></button>)}<div className="board-footer">게시글 {filtered.length}개</div></section>}
 </main><aside className="right"><section className="panel login-card">{me?<><div className="profile-top"><span className="avatar large"><UserRound size={24}/></span><div><b>{me.nickname}</b><p><Lv p={me}/> <span className="gratitude-rank">{gratitudeRank(me.xp)}</span> · {me.xp} XP</p></div></div><div className="xp-track"><span style={{width:Math.min(100,((me.xp-50*(level(me.xp)-1)**2)/(50*level(me.xp)**2-50*(level(me.xp)-1)**2))*100)+'%'}}/></div><div className="xp-note">다음 레벨까지 {Math.max(0,50*level(me.xp)**2-me.xp)} XP</div><button className="outline w-full" onClick={logout}>로그아웃</button></>:<><h3>감사마당에 오신 것을 환영합니다</h3><p>감사를 나누고 사랑을 거두는 믿음의 공동체</p><button className="primary w-full" onClick={()=>setModal('login')}>로그인</button><button className="outline w-full" onClick={()=>setModal('signup')}>회원가입</button>{!supabase&&<button className="text-button demo" onClick={()=>{setMe(read('profile-demo-guest',{id:'demo-guest',nickname:'감사의순간',xp:120,role:'member'}));setLiked(read('liked-demo-guest',[]));notify('체험 계정으로 로그인했습니다.')}}>로그인 없이 회원 기능 체험</button>}</>}</section>
 
 <section className="verse"><div className="verse-title"><BookOpen size={17}/> 오늘의 말씀</div><blockquote>여호와는 나의 목자시니<br/>내게 부족함이 없으리로다.</blockquote><span>시편 23:1</span></section>
 <section className="panel ranking"><div className="ranking-title"><h3><Flame size={19}/> 인기 게시글</h3><button aria-label="인기글 전체" onClick={openPopular}><ChevronRight size={18}/></button></div>{popular.map((p,i)=><button className="rank-item" key={p.id} onClick={()=>openPost(p)}><b>{i+1}</b><span>{p.title}</span><small>{count(p,'votes')}</small></button>)}{popular.length===0&&<p className="empty">아직 인기글이 없습니다.</p>}</section>
 {banners.filter(b=>b.active).map(b=><section className="ad" key={b.id}><small>광고 · 제휴</small><b>{b.title}</b><span>{b.description}</span>{safeLink(b.link)&&<a href={safeLink(b.link)} target="_blank" rel="noopener noreferrer">자세히 보기</a>}</section>)}</aside></div>
 <footer><b>감사마당</b><span>서로 사랑하며 함께 성장하는 기독교 커뮤니티</span><span>© 2026 Thanks Community</span></footer>
 {toast&&<div role="status" className="toast">{toast}<button aria-label="닫기" onClick={()=>setToast('')}><X size={16}/></button></div>}
 {modal&&<div className="overlay" onClick={()=>{if(!busy)setModal(null)}}><section role="dialog" aria-modal="true" aria-label={modal} className={'modal '+(modal==='admin'?'admin-modal':'')} onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>{modal==='login'?'로그인':modal==='signup'?'회원가입':modal==='write'?'게시글 작성':modal==='edit'?'게시글 수정':'관리자 페이지'}</h2><button aria-label="닫기" disabled={busy} onClick={()=>setModal(null)}><X/></button></div>
 {(modal==='login'||modal==='signup')&&<form onSubmit={authenticate} className="form">{!supabase&&<p className="demo-info">체험 모드에서는 실제 이메일 인증이나 비밀번호 저장이 이루어지지 않습니다.</p>}{modal==='signup'&&<label>닉네임<input value={nickname} onChange={e=>setNickname(e.target.value)} required maxLength={30}/></label>}<label>이메일<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><label>비밀번호<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={6} required autoComplete={modal==='login'?'current-password':'new-password'}/></label><button className="primary" disabled={busy}>{modal==='login'?'로그인':'가입하기'}</button><button className="text-button" type="button" onClick={()=>setModal(modal==='login'?'signup':'login')}>{modal==='login'?'회원이 아니신가요? 회원가입':'이미 회원이신가요? 로그인'}</button></form>}
 {(modal==='write'||modal==='edit')&&<form className="form" onSubmit={modal==='edit'?saveEdit:submitPost}><fieldset className="post-fields" disabled={busy}><label>게시판<select value={writeBoard} onChange={e=>setWriteBoard(e.target.value)}>{boards.filter(b=>b.id!=='notice'||me?.role==='admin').map(b=><option value={b.id} key={b.id}>{b.name}</option>)}</select></label><label>제목<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} required/></label><label>내용<textarea value={body} onChange={e=>setBody(e.target.value)} rows={8} maxLength={10000} required/></label></fieldset><MediaComposer images={images} setImages={setImages} video={video} setVideo={setVideo} youtube={youtube} setYoutube={setYoutube} disabled={busy} notify={notify} existingImages={modal==='edit'?keptImages:[]} setExistingImages={setKeptImages} existingVideo={modal==='edit'?keptVideo:null} setExistingVideo={setKeptVideo}/>{mediaStatus&&<p className="upload-status" role="status">{mediaStatus}</p>}<button className="primary" disabled={busy}>{busy?(modal==='edit'?'수정 중…':'등록 중…'):(modal==='edit'?'수정 저장':'게시글 등록')}</button></form>}
 {modal==='admin'&&me?.role==='admin'&&<div className="admin"><AdminPresence/><div className="stats"><div><b>{posts.length}</b>게시글</div><div><b>{comments.length}</b>댓글</div><div><b>{banners.filter(b=>b.active).length}</b>활성 배너</div></div><h3>게시글 관리</h3><div className="admin-list">{posts.map(p=><div key={p.id}><span>{p.title}</span><button onClick={()=>removePost(p)} aria-label={p.title+' 삭제'}><Trash2 size={16}/></button></div>)}</div><h3>광고 배너 관리</h3>{banners.map(b=><div className="admin-banner" key={b.id}><span>{b.title}</span><button className="outline" onClick={()=>bannerToggle(b)}>{b.active?'비활성화':'활성화'}</button></div>)}<form className="form" onSubmit={bannerSave}><label>배너 제목<input value={bannerTitle} onChange={e=>setBannerTitle(e.target.value)} required maxLength={80}/></label><label>설명<input value={bannerDesc} onChange={e=>setBannerDesc(e.target.value)} maxLength={180}/></label><label>연결 주소<input value={bannerLink} onChange={e=>setBannerLink(e.target.value)} placeholder="https://..." type="url"/></label><button className="primary"><Plus size={16}/> 배너 추가</button></form></div>}
 </section></div>}
 </div>
}
