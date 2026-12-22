'use client';
import {useEffect,useState,useRef} from 'react';
import {ImagePlus,Video,Link2,X,Image as ImageIcon,Play,ExternalLink} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {IMAGE_BUCKET,VIDEO_BUCKET,MAX_IMAGES,VIDEO_LIMIT,youtubeId} from '../lib/media';
import type {Post} from '../lib/data';

function FilePreview({file}:{file:File}) {
  const [url,setUrl]=useState('');
  useEffect(()=>{const value=URL.createObjectURL(file);setUrl(value);return()=>URL.revokeObjectURL(value)},[file]);
  return url?<img src={url} alt={file.name} onError={e=>{e.currentTarget.style.visibility='hidden'}}/>:<ImageIcon size={24}/>;
}

function StoredPhotoPreview({path}:{path:string}){
  const [url,setUrl]=useState('');
  useEffect(()=>{
    let active=true;
    if(supabase)void supabase.storage.from(IMAGE_BUCKET).createSignedUrl(path,300).then(({data})=>{if(active&&data?.signedUrl)setUrl(data.signedUrl)}).catch(()=>{});
    return()=>{active=false};
  },[path]);
  return url?<img src={url} alt="기존 첨부 사진" onError={e=>{e.currentTarget.style.visibility='hidden'}}/>:<ImageIcon size={24}/>;
}
type ComposerProps={images:File[];setImages:(files:File[])=>void;video:File|null;setVideo:(file:File|null)=>void;youtube:string;setYoutube:(link:string)=>void;disabled:boolean;notify:(message:string)=>void;existingImages?:string[];setExistingImages?:(paths:string[])=>void;existingVideo?:string|null;setExistingVideo?:(path:string|null)=>void};
export function MediaComposer({images,setImages,video,setVideo,youtube,setYoutube,disabled,notify,existingImages=[],setExistingImages,existingVideo=null,setExistingVideo}:ComposerProps){
  const imageInput=useRef<HTMLInputElement>(null),videoInput=useRef<HTMLInputElement>(null);
  const hasLiveStorage=!!supabase;
  return <fieldset className="media-composer" disabled={disabled}>
    <legend>사진 및 영상 첨부</legend>
    <div className="media-pickers">
      <button type="button" className="outline" disabled={!hasLiveStorage||images.length+existingImages.length>=MAX_IMAGES} onClick={()=>imageInput.current?.click()}><ImagePlus size={19}/> 사진 {images.length+existingImages.length}/{MAX_IMAGES}</button>
      <button type="button" className="outline" disabled={!hasLiveStorage} onClick={()=>videoInput.current?.click()}><Video size={19}/> {video||existingVideo?'영상 변경':'영상 첨부'}</button>
    </div>
    <input ref={imageInput} hidden type="file" accept="image/*" multiple onChange={e=>{
      const files=Array.from(e.target.files||[]); e.target.value='';
      if(files.some(f=>!f.type.startsWith('image/')||f.size>25*1024*1024)){notify('사진 파일은 한 장당 25MB 이하로 선택하세요.');return;}
      if(files.length+images.length+existingImages.length>MAX_IMAGES){notify('사진은 최대 5장까지 첨부할 수 있어요.');return;}
      setImages([...images,...files]);
    }}/>
    <input ref={videoInput} hidden type="file" accept="video/mp4,.mp4" onChange={e=>{
      const file=e.target.files?.[0];e.target.value='';
      if(!file)return;
      if(file.type!=='video/mp4'||file.size>VIDEO_LIMIT){notify('30MB 이하 MP4 영상만 첨부할 수 있습니다.');return;}
      setVideo(file);
    }}/>
    {(images.length>0||existingImages.length>0)&&<div className="media-thumbs">{existingImages.map((path,i)=><div className="media-thumb" key={path}><StoredPhotoPreview path={path}/><button type="button" aria-label={`기존 사진 ${i+1} 제거`} onClick={()=>setExistingImages?.(existingImages.filter(p=>p!==path))}><X size={16}/></button></div>)}{images.map((f,i)=><div className="media-thumb" key={i+'-'+f.name}><FilePreview file={f}/><button type="button" aria-label={`사진 ${i+1} 제거`} onClick={()=>setImages(images.filter((_,n)=>n!==i))}><X size={16}/></button></div>)}</div>}
    {existingVideo&&!video&&<div className="video-selected"><Video size={19}/><span>기존 첨부 영상<small>변경하지 않으면 그대로 유지됩니다.</small></span><button type="button" aria-label="기존 영상 제거" onClick={()=>setExistingVideo?.(null)}><X size={18}/></button></div>}
    {video&&<div className="video-selected"><Video size={19}/><span>{video.name}<small>{(video.size/(1024*1024)).toFixed(1)}MB{existingVideo?' · 기존 영상 교체 예정':''}</small></span><button type="button" aria-label="영상 제거" onClick={()=>setVideo(null)}><X size={18}/></button></div>}
    <label className="youtube-label"><span><Link2 size={17}/> 유튜브 링크 (선택)</span><input type="url" value={youtube} onChange={e=>setYoutube(e.target.value)} placeholder="https://youtu.be/…" /></label>
    {youtube.trim()&&!youtubeId(youtube)&&<small className="media-error">올바른 유튜브 영상 주소를 입력해 주세요.</small>}
    <p className="media-hint">{hasLiveStorage?'사진은 자동 압축됩니다. 영상은 MP4 30MB 이하입니다. 공개 게시글에 올릴 수 있는 자료만 첨부해 주세요.':'체험 모드에서는 유튜브 링크만 첨부할 수 있습니다.'}</p>
  </fieldset>;
}

export function PostMedia({post}:{post:Post}){
  const [photos,setPhotos]=useState<string[]>([]),[video,setVideo]=useState(''),[loading,setLoading]=useState(false),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0),[zoom,setZoom]=useState<number|null>(null),[playYoutube,setPlayYoutube]=useState(false);
  const pathKey=JSON.stringify(post.image_paths||[]);
  const videoPath=post.video_path||'';
  const hasFiles=!!(post.image_paths?.length||videoPath);
  const yt=post.youtube_id&&/^[A-Za-z0-9_-]{11}$/.test(post.youtube_id)?post.youtube_id:null;
  useEffect(()=>{
    let active=true;
    setPhotos([]);setVideo('');setZoom(null);setFailed(false);setPlayYoutube(false);
    if(!supabase||!hasFiles){setLoading(false);return;}
    setLoading(true);
    const client=supabase;
    const get=async()=>{
      try {
        const paths=JSON.parse(pathKey) as string[];
        const [i,v]=await Promise.all([paths.length?client.storage.from(IMAGE_BUCKET).createSignedUrls(paths,3600):null,videoPath?client.storage.from(VIDEO_BUCKET).createSignedUrl(videoPath,3600):null]);
        if(!active)return;
        const urls=(i?.data||[]).flatMap(x=>x.signedUrl?[x.signedUrl]:[]);
        setPhotos(urls);setVideo(v?.data?.signedUrl||'');
        setFailed(urls.length!==paths.length||!!(videoPath&&!v?.data?.signedUrl));
      }catch{if(active)setFailed(true);}
      finally{if(active)setLoading(false);}
    };
    void get();
    return()=>{active=false};
  },[post.id,pathKey,videoPath,hasFiles,attempt]);
  useEffect(()=>{if(zoom===null)return;function key(e:KeyboardEvent){if(e.key==='Escape')setZoom(null);if(e.key==='ArrowRight')setZoom(i=>i===null?null:Math.min(i+1,photos.length-1));if(e.key==='ArrowLeft')setZoom(i=>i===null?null:Math.max(i-1,0));}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[zoom,photos.length]);
  if(!hasFiles&&!yt)return null;
  return <div className="post-media">
    {loading&&<p className="media-hint" role="status">첨부파일을 불러오는 중입니다…</p>}
    {failed&&<p className="media-error">일부 첨부파일을 불러오지 못했습니다. <button className="text-button" onClick={()=>setAttempt(a=>a+1)}>다시 시도</button></p>}
    {photos.length>0&&<div className={'post-photos '+(photos.length===1?'single':'')}>{photos.map((url,i)=><button type="button" key={url} onClick={()=>setZoom(i)} aria-label={`사진 ${i+1} 확대`}><img src={url} alt={`첨부 사진 ${i+1}`} loading="lazy" onError={()=>setFailed(true)}/></button>)}</div>}
    {video&&<video className="post-video" controls playsInline preload="metadata" src={video} onError={()=>setFailed(true)}/>}
    {yt&&<div className="youtube-player">{playYoutube?<iframe src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1`} title="유튜브 영상" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>:<button type="button" className="youtube-placeholder" onClick={()=>setPlayYoutube(true)}><Play size={36}/><span>유튜브 영상 재생</span></button>}<a href={`https://www.youtube.com/watch?v=${yt}`} target="_blank" rel="noopener noreferrer">유튜브에서 보기 <ExternalLink size={13}/></a></div>}
    {zoom!==null&&photos[zoom]&&<div className="photo-lightbox" role="dialog" aria-modal="true" aria-label="첨부 사진 확대" onClick={()=>setZoom(null)}><button className="lightbox-close" autoFocus aria-label="사진 닫기" onClick={()=>setZoom(null)}><X size={28}/></button><img src={photos[zoom]} alt={`첨부 사진 ${zoom+1}`} onClick={e=>e.stopPropagation()}/><div className="lightbox-controls" onClick={e=>e.stopPropagation()}><button type="button" disabled={zoom===0} onClick={()=>setZoom(zoom-1)}>이전</button><span>{zoom+1} / {photos.length}</span><button type="button" disabled={zoom===photos.length-1} onClick={()=>setZoom(zoom+1)}>다음</button></div></div>}
  </div>;
}

export function MediaIndicator({post}:{post:Post}){
  return <>{!!post.image_paths?.length&&<span className="media-indicator" title="사진 첨부"><ImageIcon size={15}/><span className="sr-only">사진 첨부</span></span>}{(post.video_path||post.youtube_id)&&<span className="media-indicator" title="영상 첨부"><Video size={15}/><span className="sr-only">영상 첨부</span></span>}</>;
}
