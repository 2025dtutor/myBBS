# 자유 게시판 — Vercel 배포 가이드

Next.js + Vercel KV(Redis)로 만든 게시판입니다.
**완전 무료**로 운영 가능합니다.

---

## 배포 순서

### 1. GitHub에 올리기

1. [github.com](https://github.com) 로그인 → **New repository** 클릭
2. 이름 입력 (예: `my-board`) → **Create repository**
3. 로컬에서 아래 명령어 실행:

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/my-board.git
git push -u origin main
```

---

### 2. Vercel에 배포하기

1. [vercel.com](https://vercel.com) → GitHub 계정으로 로그인
2. **Add New Project** → GitHub repo 선택 → **Deploy** 클릭
3. 잠시 기다리면 배포 완료! (`https://my-board.vercel.app` 같은 URL 생성)

---

### 3. Vercel KV (데이터베이스) 연결

배포 후 데이터를 저장하려면 KV 스토리지를 연결해야 합니다.

1. Vercel 대시보드 → 내 프로젝트 클릭
2. **Storage** 탭 → **Create Database** → **KV** 선택
3. 이름 입력 (예: `board-kv`) → **Create**
4. **Connect to Project** → 내 프로젝트 선택 → **Connect**
5. **Redeploy** 버튼 클릭 (환경변수 적용을 위해)

끝! 이제 어느 기기에서든 접속 가능합니다.

---

## 로컬에서 테스트하는 법

```bash
npm install
npx vercel dev   # Vercel KV 환경변수 자동 연결
```

또는 순수 로컬만 (KV 없이 메모리):
```bash
npm run dev
```
→ http://localhost:3000

---

## 구조

```
app/
  page.js              # 게시판 UI (React)
  layout.js            # HTML 레이아웃
  api/
    posts/
      route.js         # GET(목록) / POST(글쓰기)
      [id]/route.js    # GET(조회수) / PATCH(수정) / DELETE(삭제)
```

## 비용

- Vercel 무료 플랜: 월 100GB 대역폭
- Vercel KV 무료 플랜: 256MB 저장, 월 30만 요청
- 개인 용도로는 충분히 무료입니다.
