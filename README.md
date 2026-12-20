<div align="center">

# Archive

좋은 리포와 사이트를 모아 두고, 필요할 때 꺼내 쓰는 자료 보관함

**[카드형 사이트로 보기 →](https://chokyunghwan98.github.io/Archive/)**

</div>

## 이렇게 써요

- **훑어보기:** 사이트에서 분류를 누르면 그 일에 맞는 자료만 보여요. 카드마다 "이걸로 무엇을 할 수 있는지"와 "비슷한 것과 다른 점"이 한 줄씩 있어요.
- **많아져도 찾기:** 검색은 모든 설명을 다 봐요. 거르기에서 종류와 태그를 여러 개 골라 좁히고, 목록 보기로 한 줄씩 훑고, 카드의 + 로 4개까지 담아 표로 나란히 비교할 수 있어요.
- **더하기:** 링크를 [`inbox.md`](inbox.md)에 붙여 두거나 AI에게 바로 주면 돼요. Claude, 코덱스 등 어떤 AI든 [AGENTS.md](AGENTS.md) 규칙대로 같은 모양으로 넣고, 규칙에 안 맞으면 검사가 막아요.
- **지키기:** 매주 월요일 오전 9시에 링크가 열리는지, 별 수와 업데이트를 자동으로 확인해요. GitHub에서 포크해 둔 리포가 있으면 사이트에 "내 복사본"으로 연결해요.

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

자료 46개 · 분류 9개 · 분류마다 최근 10개까지 보여요. 전부 찾아보려면 [사이트](https://chokyunghwan98.github.io/Archive/)에서요.

### 게임 만들기 (3)

- [Claude Code Game Studios](https://github.com/donchitos/claude-code-game-studios) · Claude Code 안에 기획, 개발 같은 역할의 AI 팀원을 차려 주는 틀
- [Godogen](https://github.com/htdt/godogen) · "이런 게임 만들어 줘" 하면 AI가 그림부터 실행까지 알아서 만드는 도구
- [PNGAL](https://github.com/1mm-module/PNGAL) · 일러스트 한 장을 Live2D 비슷하게 살아 움직이는 캐릭터로 만드는 프로그램

### 게임 그림·맵 만들기 (12)

- [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) · 버튼 한 번에 나라·도시·강·길이 그려진 가상 대륙 지도를 만드는 사이트
- [Blender Sprite Render](https://github.com/coreway-labs/blender-sprite-render) · 3D 모델 여러 개를 같은 각도와 크기의 2D 그림으로 한꺼번에 찍어 주는 도구
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI) · 그림 AI를 내 컴퓨터에서 블록처럼 이어 붙여 캐릭터 그림을 대량으로 뽑는 프로그램
- [Godot 4 3D Pixelart Shader Demo](https://github.com/leopeltola/Godot-3d-pixelart-demo) · Godot에서 3D 게임 화면을 실시간으로 도트 그림처럼 보이게 하는 예제
- [Godot Pixel Renderer](https://github.com/bukkbeek/GodotPixelRenderer) · 3D 모델과 동작을 넣으면 도트 그림 움직임 파일로 뽑아 주는 프로그램
- [Kohya's GUI](https://github.com/bmaltais/kohya_ss) · 내 그림체나 캐릭터를 그림 AI에 가르쳐서 같은 느낌으로 뽑게 하는 프로그램
- [Piskel](https://github.com/piskelapp/piskel) · 설치 없이 인터넷 창에서 바로 쓰는 도트 그림 그림판
- [Pixelorama](https://github.com/Orama-Interactive/Pixelorama) · 캐릭터, 타일, 움직이는 그림까지 그리는 무료 도트 그림 프로그램
- [unfake.js](https://github.com/jenissimo/unfake.js) · AI가 만든 흐릿한 가짜 도트 그림을 칸이 딱 맞는 진짜 도트로 고쳐 주는 도구
- [Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator) · 몸·머리·옷·무기를 골라 끼우면 동작 그림까지 있는 도트 캐릭터가 나오는 사이트
- 그리고 2개 더 · [사이트에서 보기](https://chokyunghwan98.github.io/Archive/?cat=game-art)

### 웹 화면 만들기 (7)

- [21st.dev](https://21st.dev/) · 웹사이트 버튼, 카드, 메뉴 디자인을 골라서 가져다 쓰는 곳
- [affectUI](https://github.com/flohoeller/affectui) · 챗봇 대화창 같은 AI 기능 화면을 빨리 만드는 화면 조각 모음
- [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) · AI에게 "이 유명 사이트처럼 만들어 줘"라고 할 때 주는 디자인 메모
- [Emil Kowalski Skills](https://github.com/emilkowalski/skills) · AI가 만든 웹 화면의 버튼과 창 움직임을 고급스럽게 다듬게 하는 설명서
- [M3E Canvas](https://github.com/lnkiai/m3e-canvas) · 앱 화면을 그림처럼 그려서 AI에게 "이대로 만들어 줘"라고 넘기는 도구
- [pdfcn](https://github.com/shadcn-labs/pdfcn) · 내가 만드는 웹 툴에 "PDF로 내려받기" 기능을 넣게 해 주는 코드
- [Univer](https://github.com/dream-num/univer) · 엑셀 같은 표 편집 화면을 내가 만드는 툴에 통째로 넣는 코드

### 웹페이지에 움직임 넣기 (7)

- [Anime.js](https://github.com/juliangarnier/anime) · 웹페이지 글자와 도형이 날아오고 돌고 튀게 만드는 코드
- [gifenc](https://github.com/mattdesl/gifenc) · 내가 만든 웹페이지에 "움짤로 저장" 기능을 넣게 해 주는 코드
- [lottie-web](https://github.com/airbnb/lottie-web) · 애프터 이펙트로 만든 애니메이션을 웹페이지에서 그대로 틀어 주는 코드
- [Motion](https://github.com/motiondivision/motion) · 웹페이지 버튼, 창, 목록이 부드럽게 열리고 움직이게 하는 코드
- [Ola](https://github.com/franciscop/ola) · 게임 점수처럼 숫자가 촤르륵 올라가게 하는 아주 작은 코드
- [Shifty](https://github.com/jeremyckahn/shifty) · 체력 바처럼 숫자나 위치가 스르륵 바뀌게 하는 작은 코드
- [TweenJS](https://github.com/CreateJS/TweenJS) · 숫자나 위치가 시간에 따라 바뀌게 하는 오래된 코드

### 웹에 2D·3D 그림 넣기 (3)

- [Konva](https://github.com/konvajs/konva) · 내가 만드는 웹 툴에 끌어다 놓는 그림판이나 편집 화면을 넣는 코드
- [Lume](https://github.com/lume/lume) · 웹페이지 안에 돌려 볼 수 있는 3D 장면을 넣게 해 주는 코드
- [Two.js](https://github.com/jonobr1/two.js) · 웹페이지에 간단한 2D 도형과 움직임을 그리는 코드

### 영상·이미지·목소리 만들기 (7)

- [Adobe Premiere Pro MCP](https://github.com/hetpatel-11/Adobe_Premiere_Pro_MCP) · 말로 시키면 AI가 프리미어 프로로 영상을 대신 편집하게 하는 연결 도구
- [Manim](https://github.com/ManimCommunity/manim) · 수학 공식과 그래프가 움직이는 설명 영상을 만드는 도구
- [Motion Canvas](https://github.com/motion-canvas/motion-canvas) · 설명 영상을 코드로 만들면서 바로 돌려 보는 도구
- [Remotion Agent Skills](https://github.com/remotion-dev/skills) · AI로 모션 그래픽 영상을 만들게 해 주는 스킬
- [Upscayl](https://github.com/upscayl/upscayl) · 작고 흐린 이미지를 크고 선명하게 바꿔 주는 프로그램
- [video-use](https://github.com/browser-use/video-use) · 찍은 영상을 AI가 알아서 자르고 자막까지 넣어 주는 도구
- [VoiceStudio](https://github.com/debpalash/VoiceStudio) · 목소리 따라 하기, 더빙, 받아쓰기를 내 컴퓨터에서 하는 앱

### 도식·그림 그리기 (2)

- [diagram-design](https://github.com/cathrynlavery/diagram-design) · "구조도 그려 줘" 하면 AI가 깔끔한 도식을 그리게 하는 설명서
- [Excalidraw](https://github.com/excalidraw/excalidraw) · 손그림 느낌으로 도식과 메모를 그리는 온라인 화이트보드

### 내 AI 비서 두기 (3)

- [Hermes Desktop](https://github.com/fathah/hermes-desktop) · Hermes AI 비서를 내 컴퓨터에 프로그램처럼 깔아 쓰게 해 주는 앱
- [Hermes WebUI](https://github.com/nesquena/hermes-webui) · Hermes AI 비서를 인터넷 창에서 채팅하듯 쓰게 해 주는 화면
- [Talorys](https://github.com/rociiu/talorys) · 서버 없이 Cloudflare 무료 계정에 두고 쓰는 내 전용 AI 비서

### 사이트 참고 (2)

- [basement.studio](https://basement.studio/) · 어둡고 세련된 디자인 회사 홈페이지
- [Bruno Simon 포트폴리오](https://bruno-simon.com/) · 자동차를 몰며 구경하는 3D 포트폴리오 사이트

<!-- 자료목록:끝 -->
