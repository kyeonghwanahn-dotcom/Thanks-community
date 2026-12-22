# 은혜마당 · Grace Community

한국어 기독교 게시판 커뮤니티 MVP. Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth/Postgres.
사이트 이름과 레벨 정책은 변경할 수 있습니다.

## 1. 로컬 미리보기

Node.js 22 이상, npm 필요.
```bash
npm ci
npm run dev
```
브라우저에서 http://localhost:3000 접속.
환경변수 없이 실행하면 별도의 체험 모드입니다. 샘플 게시글, 체험 회원/관리자, 게시글 작성 및 삭제, 댓글/답글, 추천, 배너 활성화가 브라우저 localStorage에 저장됩니다. 이메일/비밀번호는 실제 인증에 사용되지 않으며 비밀번호는 저장하지 않습니다. 체험 데이터는 다른 기기와 공유되지 않습니다.

## 2. Supabase 실제 연동

1. https://supabase.com/dashboard 에서 신규 프로젝트 생성.
2. SQL Editor → New query → `supabase/schema.sql` 전체 붙여넣기 → Run. 새 프로젝트에서 한 번만 실행.
3. Project Settings / API에서 프로젝트 URL과 public anon (또는 publishable) key를 확인.
4. `.env.example` 파일을 복사하여 `.env.local`을 작성.
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-PUBLIC-KEY
```
service_role 키, DB 비밀번호, 비밀 키는 절대 브라우저나 GitHub에 업로드하지 마세요.
5. Authentication → URL Configuration에서 Site URL과 허용 Redirect URL을 로컬/배포 주소로 지정. 이메일 인증을 켜 둡니다.
6. 개발 서버를 재시작하고 회원가입/이메일 확인 후 로그인합니다. 실제 DB는 샘플 데이터가 없는 상태로 시작합니다.
7. 첫 관리자는 Supabase SQL Editor에서 본인 UUID를 확인한 다음 지정합니다.
```sql
select id,nickname from public.profiles;
update public.profiles set role='admin' where id='본인-회원-UUID';
```
로그아웃 후 다시 로그인하면 관리자 메뉴를 사용할 수 있습니다. 일반 회원은 브라우저에서 관리자 역할 또는 XP를 변경할 수 없습니다.

## 3. GitHub 업로드

1. https://github.com/new 에서 새 Private Repository 생성. README 자동 생성은 선택하지 않습니다.
2. ZIP 압축 해제 후 package.json이 있는 폴더에서:
```bash
git init
git add .
git commit -m "Initial Grace Community"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/grace-community.git
git push -u origin main
```
GitHub 로그인 또는 GitHub Desktop 사용. `.env.local`, node_modules, out, .next 는 제외됩니다. 소스는 사용자 GitHub에 자동 업로드된 상태가 아닙니다.

## 4. Vercel 배포

1. https://vercel.com/new 에서 GitHub 로그인 → 해당 저장소 Import.
2. Framework Preset: Next.js, root: package.json 위치, Build command: npm run build, Output Directory: 기본값(Next.js static export 설정에 따름).
3. Environment Variables에 아래 두 값을 추가하고 Deploy.
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
4. Vercel이 부여한 URL을 Supabase Authentication Site URL 및 Redirect URLs에 추가.
5. Vercel 프로젝트 Settings → Domains에서 구매한 도메인을 연결하고 DNS 안내에 따릅니다.
6. GitHub main에 push 하면 재배포됩니다. 환경변수 수정 후 재배포 필요.

## 5. 기능과 정책

- 회원가입/로그인/로그아웃, 7개 게시판, 검색/최신·인기 정렬
- 게시글 작성 및 본인/관리자 삭제
- 댓글과 1단계 답글, 추천/추천 취소 (회원당 게시글 1회)
- XP: 게시글 +20, 댓글 +5. 레벨 = floor(sqrt(XP/50))+1. 서버 트리거로 지급. 삭제 시 XP를 회수하지 않습니다.
- 관리자: 게시글 삭제, 광고 배너 추가/활성·비활성. 공지사항은 관리자만 작성.
- 광고는 텍스트/링크 배너이며 광고 네트워크 결제나 수익 정산은 포함하지 않음.
- 모바일 반응형, 이메일 주소는 공개 프로필 DB에 저장하지 않음.
- 공개 게시판이므로 민감한 기도 제목·상담 내용은 공개된다는 안내와 운영자 검토가 필요합니다.

## 6. 배포 전 점검

```bash
npm run check
npm run build
```
실제 Supabase 프로젝트에서 회원 A/B, 관리자 계정을 만들어 RLS 정책, 타인 글 삭제 거부, 중복 추천 거부, XP 변조 거부, 이메일 확인 및 비로그인 조회를 검증하세요. 현재 소스의 미리보기에는 실제 Supabase 연결 정보가 없습니다. 본격 운영 전 스팸 방지(인증/CAPTCHA/호출 제한), 신고/차단, 계정 삭제, 개인정보 처리방침과 이용약관, 백업, 보안 점검을 추가해야 합니다. 결제, 사진 첨부, 쪽지, 앱은 이 MVP에 포함되지 않습니다. 공개 서비스를 운영할 경우 Vercel 및 Supabase의 최신 요금제와 상업적 사용 조건을 확인하세요.
