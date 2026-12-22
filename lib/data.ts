export type Board = {id:string;name:string;description:string};
export type Profile={id:string;nickname:string;xp:number;role:'member'|'admin'};
export type Post={view_count?:number;edited_at?:string|null;edit_version?:number;image_paths?:string[];video_path?:string|null;youtube_id?:string|null;id:string;board_id:string;title:string;body:string;author_id:string;created_at:string;profiles?:Profile;hidden?:boolean;comments?:{count:number}[];votes?:{count:number}[]};
export type Comment={id:string;post_id:string;author_id:string;body:string;created_at:string;parent_id:string|null;profiles?:Profile};
export type Banner={id:string;title:string;description:string;link:string;active:boolean};
export const boards:Board[]=[
{id:'thanks',name:'오늘의 감사',description:'오늘 하루, 하나님께 감사한 한 가지를 나눠요.'},
{id:'journal',name:'감사일기',description:'일상의 작은 감사를 기록하고 돌아보는 공개 감사일기입니다.'},
{id:'counsel',name:'위로와 소망',description:'지친 마음을 말씀과 따뜻한 위로로 함께 돌봐요.'},
{id:'prayer',name:'기도 요청',description:'서로의 기도 제목을 나누고 함께 기도해요.'},
{id:'word',name:'말씀 묵상',description:'하나님의 말씀과 묵상을 함께 나눠요.'},
{id:'testimony',name:'은혜와 간증',description:'우리 삶에 임하신 하나님의 은혜를 기록해요.'},
{id:'free',name:'자유게시판',description:'일상과 신앙의 이야기를 자유롭게 나눠요.'},
{id:'giving',name:'연보·구제 정보',description:'연보와 구제 관련 소식과 정보를 나눠요.'},
{id:'praise',name:'찬양 추천·정보 나눔',description:'은혜로운 찬양과 찬양 정보를 함께 나눠요.'},
{id:'sermon',name:'설교 추천·정보 나눔',description:'은혜로운 설교와 말씀 관련 정보를 함께 나눠요.'},
{id:'notice',name:'공지사항',description:'감사마당의 새 소식을 확인하세요.'}];
const authors:Profile[]=[{id:'s1',nickname:'감사농부',xp:280,role:'member'},{id:'s2',nickname:'빛과소금',xp:640,role:'member'},{id:'s3',nickname:'소망의길',xp:180,role:'member'},{id:'s4',nickname:'하늘바라기',xp:420,role:'member'},{id:'s5',nickname:'평안한오늘',xp:90,role:'member'},{id:'s6',nickname:'감사마당 운영팀',xp:0,role:'admin'}];
const items=[['thanks','오늘도 감사할 수 있는 세 가지','눈을 뜨고 하루를 시작할 수 있음, 가족의 안부를 들을 수 있음, 함께 기도할 사람이 있음에 감사합니다. 여러분의 감사 제목은 무엇인가요?',0,28,5],['prayer','마음이 지친 분들을 위해 함께 기도해요','지친 하루를 보내고 있는 모든 분들이 쉼과 평안을 얻도록 함께 기도하고 싶습니다.',2,24,3],['word','시편 23편을 묵상하며 느낀 것','여호와는 나의 목자시니 내게 부족함이 없으리로다. 모든 상황에서 주님을 의지하는 법을 다시 생각하게 됩니다.',1,19,4],['free','신앙생활 중 가장 힘이 되었던 말씀은?','여러분에게 힘을 준 말씀과 이야기를 듣고 싶어요.',3,16,2],['testimony','막막했던 순간에 만난 작은 은혜','계획대로 되지 않는 날에도 하나님이 함께하신다는 것을 경험했습니다.',4,15,1],['counsel','기도가 잘 되지 않는 날에는 어떻게 하시나요?','마음이 복잡해서 기도가 어려운 요즘입니다. 조언을 부탁드려요.',2,12,2],['thanks','오늘의 평범한 하루가 선물이라는 생각','평범하게 보낸 하루가 얼마나 귀한지 새삼 느꼈습니다.',0,10,1],['free','처음 방문했습니다. 반갑습니다!','함께 좋은 이야기를 나눌 수 있기를 바랍니다.',4,7,0],['notice','감사마당 커뮤니티 이용 안내','서로 존중하며 개인정보와 민감한 사연의 공개에 주의해 주세요. 상대방을 비난하거나 광고를 도배하지 말아 주세요.',5,8,0]] as const;
export const demoPosts:Post[]=items.map((a,i)=>({id:'p'+i,board_id:a[0],title:a[1],body:a[2],author_id:authors[a[3]].id,profiles:authors[a[3]],created_at:new Date(Date.parse("2026-12-22T06:00:00Z")-i*38*60000).toISOString(),votes:[{count:a[4]}],comments:[{count:i===0?2:0}]}));
export const demoComments:Comment[]=[{id:'c1',post_id:'p0',author_id:'s2',profiles:authors[1],body:'작은 감사가 하루를 바꾸는 것 같아요. 함께 나눠 주셔서 감사합니다!',created_at:"2026-12-22T06:00:00Z",parent_id:null},{id:'c2',post_id:'p0',author_id:'s3',profiles:authors[2],body:'저도 오늘 가족을 위해 기도할 수 있음에 감사해요.',created_at:"2026-12-22T06:00:00Z",parent_id:null}];
export const demoBanners:Banner[]=[{id:'b1',title:'함께 만드는 감사마당',description:'배너 광고 및 제휴 문의',link:'',active:true}];
export const level=(xp:number)=>Math.floor(Math.sqrt(Math.max(0,xp)/50))+1;
export const gratitudeRank=(xp:number)=>['감사씨앗','감사새싹','감사나무','감사열매','감사농부'][Math.min(4,level(xp)-1)];
export const fmt=(t:string)=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
