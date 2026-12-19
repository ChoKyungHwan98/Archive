<div align="center">

# Archive

좋은 리포와 사이트를 모아 두고, 필요할 때 꺼내 쓰는 자료 보관함

**[카드형 사이트로 보기 →](https://chokyunghwan98.github.io/Archive/)**

</div>

## 이렇게 써요

- **훑어보기:** 위 사이트에서 분류, 종류, 태그, 검색으로 거르고, 카드를 누르면 자세히 볼 수 있어요.
- **더하기:** 자료 하나를 `entries/` 폴더에 파일 하나로 더해요. Claude, 코덱스 등 어떤 AI에게든 "이 링크 보관함에 넣어 줘"라고 하면 [AGENTS.md](AGENTS.md) 규칙대로 넣어요.
- **지키기:** 매주 월요일 오전 9시에 모든 링크가 열리는지 자동으로 확인하고, 끊긴 링크는 사이트에 표시해요. 보관본이 있으면 같이 보여 줘요.

## 폴더

| 위치 | 내용 |
|---|---|
| [`entries/`](entries) | 자료 하나당 파일 하나 |
| [`data/categories.yml`](data/categories.yml) | 분류 목록 |
| [`site/`](site) | 사이트 화면 코드 |
| [`scripts/`](scripts) | 검사, 사이트 만들기, 목록 쓰기 |
| [`AGENTS.md`](AGENTS.md) | AI가 자료를 더할 때 따르는 규칙 |

## 자료 목록

<!-- 자료목록:시작 (npm run sync 가 자동으로 쓰는 부분이라 직접 고치지 마세요) -->

자료 36개 · 분류 7개

### 게임 개발 (4)

- [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios) · Claude Code를 게임 개발 스튜디오처럼 쓰게 해 주는 템플릿. 역할별 에이전트 49개와 작업 스킬 75개가 들어 있다.
- [Godogen](https://github.com/htdt/godogen) · Claude Code나 코덱스가 게임을 직접 만들게 하는 도구. 에이전트가 에셋을 만들고 엔진을 돌려 결과까지 확인한다.
- [Piskel](https://github.com/piskelapp/piskel) · 브라우저에서 쓰는 도트(픽셀 아트)와 스프라이트 편집기. 프레임 애니메이션도 만들 수 있다.
- [PNGAL](https://github.com/1mm-module/PNGAL) · 투명 PNG나 PSD 그림에 눈 깜빡임, 입 움직임, 흔들림을 넣어 움직이는 캐릭터로 만드는 윈도우용 도구.

### AI 에이전트 스킬 (4)

- [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) · 여러 브랜드 사이트의 디자인 규칙(색, 글꼴, 간격)을 DESIGN.md 파일로 정리해 모은 목록.
- [diagram-design](https://github.com/cathrynlavery/diagram-design) · 에이전트가 깔끔한 다이어그램을 HTML과 SVG 파일 하나로 그려 주게 하는 스킬. 다이어그램 종류가 45가지다.
- [Emil Kowalski Skills](https://github.com/emilkowalski/skills) · UI 애니메이션과 디자인 판단에 맞춘 에이전트 스킬 모음. 움직임 만들기와 검토, 성능, 제스처, 모바일 다듬기를 다룬다.
- [Remotion Agent Skills](https://github.com/remotion-dev/skills) · 코드로 영상을 만드는 Remotion 프로젝트에서 에이전트가 따를 작업 가이드 모음. 자막, 렌더링, 미리보기를 다룬다.

### AI 비서 (3)

- [Hermes Desktop](https://github.com/fathah/hermes-desktop) · Nous Research의 Hermes Agent를 설치, 설정하고 대화할 수 있게 해 주는 데스크톱 앱. 공식이 아닌 커뮤니티 프로젝트다.
- [Hermes WebUI](https://github.com/nesquena/hermes-webui) · 내 서버에서 돌리는 에이전트인 Hermes Agent를 브라우저에서 쓰게 해 주는 화면.
- [Talorys](https://github.com/rociiu/talorys) · 내 Cloudflare 계정에서 돌리는 무료 개인 AI 비서. 채팅, 기억, 할 일, 메모, 예약 알림이 있다.

### 이미지·영상·음성 (4)

- [Adobe Premiere Pro MCP](https://github.com/hetpatel-11/Adobe_Premiere_Pro_MCP) · Claude Code나 코덱스가 내 컴퓨터의 프리미어 프로 프로젝트를 편집하게 이어 주는 MCP. 도구가 283개다.
- [Upscayl](https://github.com/upscayl/upscayl) · 저해상도 이미지를 AI로 키우고 선명하게 만드는 무료 프로그램. Vulkan을 지원하는 그래픽카드가 필요하다.
- [video-use](https://github.com/browser-use/video-use) · 코딩 에이전트가 찍은 영상을 편집하게 해 주는 도구. 클립을 넣고 대화하면 군더더기를 자르고 자막을 넣은 영상이 나온다.
- [VoiceStudio](https://github.com/debpalash/VoiceStudio) · 내 컴퓨터에서 돌리는 음성 앱. 목소리 복제, 글로 목소리 만들기, 영상 더빙, 받아쓰기를 한다.

### 웹 UI·문서 도구 (6)

- [21st.dev](https://21st.dev/) · React와 Tailwind CSS 화면 부품, 템플릿, 테마를 1만 개 넘게 모은 사이트. AI 에이전트용 프롬프트로 바로 가져올 수 있다.
- [affectUI](https://github.com/flohoeller/affectui) · AI 에이전트 화면용 React 부품 모음. 에이전트 트리, 도구 호출, 실행 기록, 승인 화면 같은 것이 들어 있다.
- [Excalidraw](https://github.com/excalidraw/excalidraw) · 손그림 느낌으로 다이어그램과 스케치를 그리는 오픈소스 화이트보드. 실시간 협업도 된다.
- [M3E Canvas](https://github.com/lnkiai/m3e-canvas) · 브라우저에서 머티리얼 3 부품으로 앱 화면을 스케치하고, 화면 흐름을 AI 코딩 도구용 프롬프트로 내보내는 도구.
- [pdfcn](https://github.com/shadcn-labs/pdfcn) · 프로젝트에 복사해서 고쳐 쓰는 React PDF 부품 모음. shadcn/ui와 같은 방식으로 쓴다.
- [Univer](https://github.com/dream-num/univer) · 스프레드시트, 문서, 프레젠테이션 편집 기능을 내 앱에 넣을 수 있는 오픈소스 도구 모음.

### 애니메이션·그래픽 (13)

- [에이전트에게 줄 애니메이션 리포 14개](https://x.com/nikosolenne/status/2132251194533822661) · 웹 애니메이션과 그래픽 리포 14개를 에이전트에게 넘기라고 소개한 X 글. 이 보관함의 애니메이션 자료 대부분이 여기서 왔다.
- [Anime.js](https://github.com/juliangarnier/anime) · CSS 속성, SVG, 일반 값을 움직이는 작은 JavaScript 애니메이션 라이브러리.
- [gifenc](https://github.com/mattdesl/gifenc) · 빠르고 가벼운 JavaScript GIF 인코더. 브라우저와 Node.js에서 돈다.
- [Konva](https://github.com/konvajs/konva) · HTML5 캔버스에 그리는 JavaScript 도구. 끌어 놓는 그래픽, 디자인 편집기, 화이트보드에 쓰인다.
- [lottie-web](https://github.com/airbnb/lottie-web) · 애프터 이펙트 애니메이션을 JSON으로 내보내 브라우저에서 그대로 재생하는 라이브러리.
- [Lume](https://github.com/lume/lume) · HTML 요소로 2D와 3D 인터랙티브 화면을 만드는 도구. CSS3D와 WebGL을 쓴다.
- [Manim](https://github.com/ManimCommunity/manim) · 코드로 수학 설명 애니메이션을 만드는 Python 도구. 3Blue1Brown 영상 같은 스타일이다.
- [Motion](https://github.com/motiondivision/motion) · React, JavaScript, Vue에서 쓰는 애니메이션 도구. Framer Motion을 잇는 프로젝트다.
- [Motion Canvas](https://github.com/motion-canvas/motion-canvas) · TypeScript로 애니메이션을 짜고 편집기에서 바로 미리 보는 도구. 내레이션에 맞춘 설명용 영상에 맞다.
- [Ola](https://github.com/franciscop/ola) · 숫자를 실시간으로 부드럽게 바꿔 주는 작은 라이브러리. 값 하나, 객체, 배열을 다룬다.
- [Shifty](https://github.com/jeremyckahn/shifty) · 가벼운 TypeScript 트윈 엔진. 값을 시작에서 끝까지 부드럽게 바꿔 주고 재생 제어와 Promise를 지원한다.
- [TweenJS](https://github.com/CreateJS/TweenJS) · 객체 값이나 CSS 스타일을 시간에 따라 바꾸는 트윈 라이브러리. CreateJS 묶음 중 하나다.
- [Two.js](https://github.com/jonobr1/two.js) · 브라우저용 2D 그래픽 라이브러리. 같은 장면을 WebGL, Canvas, SVG 중 골라서 그릴 수 있다.

### 사이트 참고 (2)

- [basement.studio](https://basement.studio/) · 브랜드, 웹사이트, 3D 경험을 만드는 디지털 스튜디오의 사이트. 어두운 색과 작업 사례 위주로 짜여 있다.
- [Bruno Simon 포트폴리오](https://bruno-simon.com/) · 3D 세계를 자동차로 돌아다니며 보는 개인 포트폴리오. Three.js로 그리고 Rapier로 물리를 처리한다고 사이트에 적혀 있다.

<!-- 자료목록:끝 -->
