# Discord 로그인 서버

## 준비
1. Discord Developer Portal → OAuth2 → 리디렉션에 추가
   `http://localhost:3000/api/auth/discord/callback`
2. 프로젝트 루트 `.env`
   ```
   DISCORD_CLIENT_ID=...
   DISCORD_CLIENT_SECRET=...
   DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/discord/callback
   ```
3. Firebase 콘솔 → 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성
   → 받은 파일을 `server/serviceAccountKey.json` 으로 저장 (깃허브 업로드 금지)

## 실행
```
cd server
npm install
npm run dev
```
사이트(`npm run dev`, 5173)와 이 서버(3000)를 같이 켜둔 상태에서 디스코드 버튼을 누르면 돼요.

## 채팅 기타 문의

채팅의 기타 문의는 사이트와 같은 주소의 `POST /api/support/inquiries`로 접수합니다. 로컬에서는 Vite 프록시가 포트 3000의 서버로 요청을 전달합니다. 별도의 문의 서버를 사용하는 경우에만 프런트의 `VITE_SUPPORT_SERVER_URL`과 서버의 `CLIENT_URL`을 지정하세요.

접수 내용은 Firestore의 `supportInquiries`에 `pending` 상태로 기록됩니다. 공개 배포 전 Firestore 클라이언트 규칙에서 이 컬렉션에 대한 읽기·쓰기를 차단하고, 운영 담당자에게만 접근 권한을 부여하세요. 담당자는 대기 문의를 확인하고 상담이 배정되면 접수 번호로 문자를 안내합니다. 자동 문자 발송은 별도의 문자 서비스 연결이 필요합니다.

Vercel 배포는 같은 주소의 `api/support/inquiries.js`를 사용합니다. Vercel 프로젝트에 Firebase 서비스 계정 JSON 전체를 서버 전용 `FIREBASE_SERVICE_ACCOUNT_JSON` 환경 변수로 등록한 후 배포하세요. 이 값을 `VITE_` 변수나 저장소에 넣지 마세요.
