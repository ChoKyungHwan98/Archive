<div align="center">

# Archive

좋은 리포와 사이트를 모아 두고, 필요할 때 꺼내 쓰는 자료 보관함

**[카드형 사이트로 보기 →](https://chokyunghwan98.github.io/Archive/)**

</div>

## 이렇게 써요

- **훑어보기:** 사이트 첫 화면에서 "무엇을 하고 싶나요?"를 누르면 그 일에 맞는 자료만 보여요. 카드마다 "이걸로 무엇을 할 수 있는지"와 "비슷한 것과 다른 점"이 한 줄씩 있어요.
- **많아져도 찾기:** 검색은 모든 설명을 다 봐요. 태그를 여러 개 골라 좁히고, 목록 보기로 한 줄씩 훑고, 카드의 + 로 4개까지 담아 표로 나란히 비교할 수 있어요.
- **더하기:** 링크를 [`inbox.md`](inbox.md)에 붙여 두거나 AI에게 바로 주면 돼요. Claude, 코덱스 등 어떤 AI든 [AGENTS.md](AGENTS.md) 규칙대로 같은 모양으로 넣고, 규칙에 안 맞으면 검사가 막아요.
- **지키기:** 매주 월요일 오전 9시에 링크가 열리는지, 별 수와 업데이트, 내 복사본(포크)이 있는지 자동으로 확인해요. 중요한 리포는 `keep: true` 로 표시해 두고 포크해서 남겨요.

## 폴더

| 위치 | 내용 |
|---|---|
| [`inbox.md`](inbox.md) | 나중에 정리할 링크를 붙여 두는 곳 |
| [`entries/`](entries) | 자료 하나당 파일 하나 |
| [`data/schema.json`](data/schema.json) | 자료 칸 규칙의 원본 (검사기와 사이트가 읽어요) |
| [`data/categories.yml`](data/categories.yml) | 분류 목록 (하고 싶은 일 기준) |
| [`data/index.json`](data/index.json) | 모든 자료를 한 파일로 모은 목록 (자동으로 만들어요) |
| [`site/`](site) | 사이트 화면 코드 |
| [`scripts/`](scripts) | 찾기, 검사, 사이트 만들기, 목록 쓰기 |
| [`AGENTS.md`](AGENTS.md) | AI가 자료를 더할 때 따르는 규칙 |

## 자료 목록

<!-- 자료목록:시작 (npm run sync 가 자동으로 쓰는 부분이라 직접 고치지 마세요) -->

자료 35개 · 분류 8개 · 분류마다 최근 10개까지 보여요. 전부 찾아보려면 [사이트](https://chokyunghwan98.github.io/Archive/)에서요.

### 게임 만들기 (4)

- [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios) · Claude Code를 게임 개발팀처럼 쓰게 해 주는 틀
- [Godogen](https://github.com/htdt/godogen) · AI가 게임을 처음부터 직접 만들게 해 주는 도구
- [Piskel](https://github.com/piskelapp/piskel) · 브라우저에서 바로 쓰는 도트 그림 편집기
- [PNGAL](https://github.com/1mm-module/PNGAL) · 그림 한 장을 눈 깜빡이고 말하는 캐릭터로 만드는 도구

### 웹 화면 만들기 (7)

- [21st.dev](https://21st.dev/) · 웹사이트에 바로 쓰는 버튼, 카드 같은 화면 부품 사이트
- [affectUI](https://github.com/flohoeller/affectui) · AI 기능이 들어간 화면을 빨리 만드는 부품
- [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) · 유명 사이트 분위기대로 AI가 화면을 만들게 하는 참고 파일
- [Emil Kowalski Skills](https://github.com/emilkowalski/skills) · AI가 만든 화면의 움직임을 자연스럽게 다듬어 주는 스킬
- [M3E Canvas](https://github.com/lnkiai/m3e-canvas) · 앱 화면을 그려 보고 AI에게 그대로 만들어 달라고 하는 도구
- [pdfcn](https://github.com/shadcn-labs/pdfcn) · 웹에서 PDF 문서를 만들어 내려받게 해 주는 부품
- [Univer](https://github.com/dream-num/univer) · 엑셀 같은 표 편집 기능을 내 사이트에 넣는 도구

### 웹페이지에 움직임 넣기 (7)

- [Anime.js](https://github.com/juliangarnier/anime) · 웹페이지의 글자와 도형을 원하는 대로 움직이는 도구
- [gifenc](https://github.com/mattdesl/gifenc) · 웹에서 만든 움직임을 GIF 파일로 저장해 주는 도구
- [lottie-web](https://github.com/airbnb/lottie-web) · 애프터 이펙트로 만든 애니메이션을 웹에 그대로 넣는 도구
- [Motion](https://github.com/motiondivision/motion) · 웹페이지의 버튼과 화면이 부드럽게 움직이게 해 주는 도구
- [Ola](https://github.com/franciscop/ola) · 점수 같은 숫자가 부드럽게 올라가게 해 주는 작은 도구
- [Shifty](https://github.com/jeremyckahn/shifty) · 숫자나 위치가 부드럽게 바뀌게 해 주는 작은 도구
- [TweenJS](https://github.com/CreateJS/TweenJS) · 값이 시간에 따라 부드럽게 바뀌게 해 주는 도구

### 웹에 2D·3D 그림 넣기 (3)

- [Konva](https://github.com/konvajs/konva) · 웹에서 끌어다 놓는 그림판이나 편집 화면을 만드는 도구
- [Lume](https://github.com/lume/lume) · 웹페이지에 3D 장면을 쉽게 넣는 도구
- [Two.js](https://github.com/jonobr1/two.js) · 웹에서 간단한 2D 그림과 움직임을 그리는 도구

### 영상·이미지·목소리 만들기 (7)

- [Adobe Premiere Pro MCP](https://github.com/hetpatel-11/Adobe_Premiere_Pro_MCP) · AI가 프리미어 프로로 영상을 대신 편집하게 해 주는 연결 도구
- [Manim](https://github.com/ManimCommunity/manim) · 코드로 수학과 그래프 설명 영상을 만드는 도구
- [Motion Canvas](https://github.com/motion-canvas/motion-canvas) · 코드로 설명 영상을 만들고 바로 미리 보는 도구
- [Remotion Agent Skills](https://github.com/remotion-dev/skills) · AI로 모션 그래픽 영상을 만들게 해 주는 스킬
- [Upscayl](https://github.com/upscayl/upscayl) · 작고 흐린 이미지를 크고 선명하게 바꿔 주는 프로그램
- [video-use](https://github.com/browser-use/video-use) · 찍은 영상을 AI가 알아서 자르고 자막까지 넣어 주는 도구
- [VoiceStudio](https://github.com/debpalash/VoiceStudio) · 목소리 복제, 더빙, 받아쓰기를 내 컴퓨터에서 하는 앱

### 도식·그림 그리기 (2)

- [diagram-design](https://github.com/cathrynlavery/diagram-design) · AI가 깔끔한 구조도와 흐름도를 그려 주게 하는 스킬
- [Excalidraw](https://github.com/excalidraw/excalidraw) · 손그림 느낌으로 도식과 메모를 그리는 화이트보드

### 내 AI 비서 두기 (3)

- [Hermes Desktop](https://github.com/fathah/hermes-desktop) · Hermes AI 비서를 컴퓨터 앱으로 쓰게 해 주는 프로그램
- [Hermes WebUI](https://github.com/nesquena/hermes-webui) · Hermes AI 비서를 브라우저에서 쓰게 해 주는 화면
- [Talorys](https://github.com/rociiu/talorys) · 내 Cloudflare 계정에 두고 쓰는 무료 개인 AI 비서

### 사이트 참고 (2)

- [basement.studio](https://basement.studio/) · 어둡고 세련된 디자인 스튜디오 사이트
- [Bruno Simon 포트폴리오](https://bruno-simon.com/) · 자동차를 몰며 구경하는 3D 포트폴리오 사이트

<!-- 자료목록:끝 -->
