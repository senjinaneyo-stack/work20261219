/**
 * =====================================================================
 *  정덕초 AI·에듀테크 활용 약속 — 내용 수정 파일 (content.js)
 * ---------------------------------------------------------------------
 *  학교명, 제목, 설명, 약속, 배지, 교표, 만화, 미션 내용은 모두
 *  이 파일 한곳에서만 고치면 앱 전체에 자동으로 반영됩니다.
 *
 *  [중요 안내]
 *  1) 그림·음성 파일 경로는 맨 앞에 "/" 없이 상대 경로로 적어 주세요.
 *     예: "assets/badge_1.png", "assets/comic_1_1.jpg"
 *  2) 생성형 AI로 만든 그림·목소리를 넣을 때는 aiGenerated 값을 true로
 *     바꿔 주세요. 그림·만화 바로 아래에 작은 회색 글씨로
 *     '생성형 AI로 제작' 표시가 자동으로 나타납니다.
 *  3) comic(만화)가 비어 있거나([]) mission(미션)이 비어 있으면(null)
 *     그 단계는 자동으로 건너뛰고 설명부터 시작합니다.
 * =====================================================================
 */

window.APP_CONTENT = {
  // 학교 및 기본 정보
  schoolName: "정덕초",
  appTitle: "AI·에듀테크 활용 약속",
  appSubtitle: "말랑 점토 공방 · 5가지 약속 배지 모으기",
  guidelineNotice:
    "서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었습니다.",

  // 배경 그림 (시작 화면·가치 선택 화면에 선명하게, 나머지 화면에 연하게 표시)
  background: {
    image: "assets/clay_studio_bg.jpg",
    aiGenerated: true,
    creditText: "배경 그림: 생성형 AI로 제작"
  },

  // 생성형 AI 제작 문구 (모든 AI 그림·목소리 아래 공통 표시)
  aiLabelText: "생성형 AI로 제작",
  badgeCreditText: "배지 그림: 생성형 AI로 제작",
  comicCreditText: "그림: 생성형 AI로 제작",
  comicWithVoiceCreditText: "그림·목소리: 생성형 AI로 제작",

  // 학교 교표 자리 (image에 파일 경로를 넣으면 회색 자리 대신 그림이 보입니다)
  emblem: {
    image: "assets/school_emblem.png",
    label: "교표",
    aiGenerated: false
  },

  // 다짐서 문구 및 파일 이름
  certificate: {
    title: "AI·에듀테크 활용 약속 다짐서",
    pledgeSentence:
      "나는 정덕초 학생으로서 위의 약속 15가지를 소중히 지키며, AI·에듀테크를 바르고 안전하게 활용하겠습니다.",
    downloadFileName: "정덕초_AI에듀테크_활용약속_다짐서.png",
    namePlaceholder: "예) 3학년 1반 홍길동",
    privacyNote: "이름·서명·진행 상황은 어디에도 저장하거나 보내지 않아요."
  },

  // 화면 문구
  labels: {
    startButton: "약속 시작하기",
    comicArchiveOpenButton: "만화 모아보기",
    comicArchiveTitle: "만화 모아보기",
    comicArchiveHint: "보고 싶은 약속 만화를 골라 바로 감상해요.",
    comicArchiveBackButton: "모아보기로",
    comicArchiveWatchButton: "바로 보기",
    missionArchiveOpenButton: "미션 모아보기",
    missionArchiveTitle: "미션 모아보기",
    missionArchiveHint: "해보고 싶은 상황 미션을 골라 바로 도전해요.",
    missionArchiveBackButton: "모아보기로",
    missionArchivePlayButton: "해 보기",
    stickerOpenButton: "스티커 인쇄",
    hubTitle: "5가지 약속 배지를 모아 보세요!",
    hubHint: "알록달록 점토 받침대를 하나씩 눌러 약속을 체크해요.",
    goCertificateButton: "다짐서 만들러 가기",
    certificateLockedText: "배지 5개를 모두 모으면 열려요",
    homeButton: "처음으로",
    hubButton: "가치 보기",
    nextToExplain: "설명 보러 가기",
    nextToMission: "상황 미션 하기",
    nextToPromise: "약속 체크하기",
    earnBadgeButton: "배지 받기",
    nextValueButton: "다음 가치로 가기",
    promiseGuide: "아래 약속 3가지를 읽고 모두 체크해 주세요.",
    badgeEarnedSuffix: "배지를 얻었어요!",
    clearSignature: "다시 쓰기",
    downloadPng: "PNG로 내려받기",
    downloadSuccess: "다짐서 PNG 파일을 내려받았어요!",
    signatureGuide: "손가락이나 마우스로 서명해 주세요"
  },

  // 인쇄용 스티커 2종 설정
  stickers: {
    screenTitle: "인쇄용 스티커",
    nameplateTitle: "1. 디벗 부착용 이름표",
    sheetTitle: "2. 실천 점검용 스티커 (A4)",
    sheetHeaderText: "실천 점검용 스티커",
    printButton: "인쇄",
    downloadButton: "PNG로 저장",
    downloadSuccess: "스티커 2종 PNG 파일을 내려받았어요!",
    nameplateFileName: "정덕초_디벗_이름표_스티커.png",
    sheetFileName: "정덕초_실천점검_스티커_A4.png",
    sheetRows: 6
  },

  // 5대 핵심 가치 (순서: 주도성 → 합목적성 → 포용성 → 안전성 → 투명성)
  // pad: 16:9 배경 그림 위 5개 점토 받침대의 중심 위치(%)입니다.
  values: [
    {
      id: "agency",
      order: 1,
      name: "주도성",
      color: "#FFCE3D",
      softBg: "#FFF8DB",
      accent: "#A87000",
      pillColor: "#FFCE3D",
      pad: { x: 13.7, y: 69.5 },

      // 배지 자리 (image가 비어 있으면 회색/파스텔 자리에 이름만 표시됩니다)
      badge: {
        image: "assets/badge_agency.png",
        label: "주도성",
        aiGenerated: true
      },

      // 4컷 만화 (한 번에 1컷씩 6초 자동 진행, 비어 있으면 건너뜁니다)
      comic: [
        {
          image: "assets/comic_agency_1.jpg",
          audio: "assets/voice_agency_1.mp3",
          speaker: "민지",
          line: "우와, 디벗에서 답을 금방 찾았어!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_agency_2.jpg",
          audio: "assets/voice_agency_2.mp3",
          speaker: "민지",
          line: "잠깐, 이 정보가 진짜 맞을까?",
          bubbleSide: "right",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_agency_3.jpg",
          audio: "assets/voice_agency_3.mp3",
          speaker: "선생님",
          line: "책이랑 같이 다시 확인해 볼까?",
          bubbleSide: "right",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_agency_4.jpg",
          audio: "assets/voice_agency_4.mp3",
          speaker: "민지",
          line: "직접 확인하니까 훨씬 확실해!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        }
      ],

      // 핵심 가치 설명
      explanation: "AI·에듀테크는 돕는 도구이고, 생각과 결정은 내가 해요.",
      explanationImage: "",
      explanationAiGenerated: false,

      // 상황 미션 (설명 다음, 완료해야 약속으로 이동)
      mission: {
        type: "select-cards",
        tag: "미션",
        title: "내가 스스로 성장한 기록 고르기",
        situation: "한 주 동안 디벗으로 공부한 배움 기록 카드 5장이 모였어요.",
        instruction: "내가 스스로 생각하고 성장한 기록 카드 3장을 모두 골라 눌러요.",
        deviceTitle: "나의 배움 기록장",
        requiredCount: 3,
        hint: "빨리 끝낸 것보다, 내가 먼저 생각하고 직접 확인한 기록을 찾아보세요.",
        completeTitle: "미션 완료!",
        learned: "먼저 생각하고 다시 확인하며 배움 기록을 살필 때, 나는 더 크게 성장할 수 있어요.",
        nextButtonLabel: "약속 보러 가기",
        items: [
          {
            emoji: "🔍",
            text: "먼저 내 생각을 공책에 적은 뒤 디벗으로 찾아보았어요.",
            isCorrect: true
          },
          {
            emoji: "⏱️",
            text: "궁금한 게 생기자마자 생각할 틈 없이 바로 검색했어요.",
            isCorrect: false
          },
          {
            emoji: "📚",
            text: "찾은 정보가 맞는지 교과서와 비교해 확인했어요.",
            isCorrect: true
          },
          {
            emoji: "✨",
            text: "검색 맨 위에 뜬 그럴듯한 문장을 그대로 옮겨 적었어요.",
            isCorrect: false
          },
          {
            emoji: "🌱",
            text: "지난주보다 헷갈리던 문제가 줄어든 이유를 기록했어요.",
            isCorrect: true
          }
        ]
      },

      // 약속 3개 (출처는 다짐서에 표시되지 않고 약속 체크 화면 아래에 작은 회색 글씨로 표시됩니다)
      promises: [
        { text: "AI·에듀테크를 쓰기 전에 스스로 먼저 생각하는 시간을 갖겠습니다.", source: "활용 전·40쪽" },
        { text: "찾은 정보가 맞는지 책이나 선생님께 다시 확인하겠습니다.", source: "활용 중·40쪽" },
        { text: "학습 기록을 보며 내가 얼마나 성장했는지 확인하겠습니다.", source: "활용 후·41쪽" }
      ]
    },
    {
      id: "purpose",
      order: 2,
      name: "합목적성",
      color: "#42B4F5",
      softBg: "#E8F6FF",
      accent: "#166BA8",
      pillColor: "#42B4F5",
      pad: { x: 32.3, y: 56.5 },
      badge: {
        image: "assets/badge_purpose.png",
        label: "합목적성",
        aiGenerated: true
      },
      comic: [
        {
          image: "assets/comic_purpose_1.jpg",
          audio: "assets/voice_purpose_1.mp3",
          speaker: "민지",
          line: "오늘 공부할 내용을 디벗으로 찾아볼까?",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_purpose_2.jpg",
          audio: "assets/voice_purpose_2.mp3",
          speaker: "민지",
          line: "어, 재밌는 영상도 잠깐 볼까?",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_purpose_3.jpg",
          audio: "assets/voice_purpose_3.mp3",
          speaker: "민지",
          line: "아냐! 지금은 공부할 시간이야.",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_purpose_4.jpg",
          audio: "assets/voice_purpose_4.mp3",
          speaker: "민지",
          line: "목표에 맞게 쓰니 공부가 잘돼!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        }
      ],
      explanation: "기술을 쓰는 것이 아니라 내 배움과 성장을 돕게 써요.",
      explanationImage: "",
      explanationAiGenerated: false,
      mission: {
        type: "dismiss-notifications",
        tag: "미션",
        cardEmoji: "🔔",
        title: "공부와 상관없는 알림 닫기",
        situation: "수학 시간, 디벗 화면에 여러 가지 알림이 한꺼번에 떴어요.",
        instruction: "공부와 상관없는 알림만 오른쪽 ✕ 버튼을 눌러 닫아요.",
        deviceTitle: "디벗 알림 창",
        requiredCount: 3,
        hint: "재미있고 궁금해 보여도 지금 수학 시간의 학습 목표와 관련이 있는지 따져 보세요.",
        completeTitle: "미션 완료!",
        learned: "단순한 재미나 호기심이 아니라 학습 목표에 맞게 쓸 때, 디벗이 진짜 배움 도구가 돼요.",
        nextButtonLabel: "약속 보러 가기",
        items: [
          {
            emoji: "📐",
            text: "수학 익힘 앱: 오늘 풀 분수 문제가 도착했어요.",
            shouldClose: false
          },
          {
            emoji: "🎮",
            text: "새로 나온 미니 게임이 열렸어요! 지금 해 볼까요?",
            shouldClose: true
          },
          {
            emoji: "🧑‍🏫",
            text: "선생님 안내: 모둠 활동 사진 1장을 올려 주세요.",
            shouldClose: false
          },
          {
            emoji: "🎬",
            text: "인기 공룡 만화 예고편이 새로 올라왔어요.",
            shouldClose: true
          },
          {
            emoji: "🧠",
            text: "오늘의 인기 넌센스 퀴즈 10개가 도착했어요.",
            shouldClose: true
          }
        ]
      },
      promises: [
        { text: "디벗과 AI·에듀테크는 수업을 위한 학습 도구로만 쓰겠습니다.", source: "활용 전·40쪽" },
        { text: "단순한 호기심이나 재미가 아니라 학습 목표에 맞게 활용하겠습니다.", source: "활용 중·40쪽" },
        { text: "학습 목적 없이 마구 쓰지 않았는지 스스로 점검하겠습니다.", source: "활용 후·41쪽" }
      ]
    },
    {
      id: "inclusion",
      order: 3,
      name: "포용성",
      color: "#FF729C",
      softBg: "#FFEDF3",
      accent: "#B8345D",
      pillColor: "#FF729C",
      pad: { x: 50.0, y: 69.5 },
      badge: {
        image: "assets/badge_inclusion.png",
        label: "포용성",
        aiGenerated: true
      },
      comic: [
        {
          image: "assets/comic_inclusion_1.jpg",
          audio: "assets/voice_inclusion_1.mp3",
          speaker: "민지",
          line: "지호야, 같이 디벗으로 찾아보자!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_inclusion_2.jpg",
          audio: "assets/voice_inclusion_2.mp3",
          speaker: "민지",
          line: "에이, 왜 이렇게 느린 거야...",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_inclusion_3.jpg",
          audio: "assets/voice_inclusion_3.mp3",
          speaker: "민지",
          line: "미안해! 친절하게 같이 해 보자.",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_inclusion_4.jpg",
          audio: "assets/voice_inclusion_4.mp3",
          speaker: "지호",
          line: "고마워! 함께 하니까 훨씬 좋아!",
          bubbleSide: "right",
          aiGenerated: true,
          audioAiGenerated: true
        }
      ],
      explanation: "누구도 빠지지 않고 모든 친구가 함께 참여하고 배워요.",
      explanationImage: "",
      explanationAiGenerated: false,
      mission: {
        type: "rewrite-chat",
        tag: "미션",
        cardEmoji: "💬",
        title: "속상한 말을 친절한 말로 바꾸기",
        situation: "모둠 발표 준비 중, 아직 자료를 못 올린 친구에게 “왜 이렇게 느려? 너 때문에 늦잖아.”라고 보내려 해요.",
        instruction: "입력 창 속 속상한 말을, 친구를 존중하며 함께하는 말풍선으로 골라 고쳐 보내요.",
        deviceTitle: "모둠 채팅방",
        originalDraft: "왜 이렇게 느려? 너 때문에 늦잖아.",
        friendNotice: "모둠 친구: 아직 자료를 찾고 있어요...",
        hint: "친구를 재촉하거나 빼놓고 혼자 해 버리면 함께 배우기 어려워요.",
        completeTitle: "미션 완료!",
        learned: "친구를 존중하는 말과 행동으로 도우며 함께할 때, 모두가 빠짐없이 성장할 수 있어요.",
        nextButtonLabel: "약속 보러 가기",
        items: [
          {
            emoji: "⏰",
            text: "빨리 올려 줘, 우리 조만 제일 늦었어.",
            isCorrect: false
          },
          {
            emoji: "🙋",
            text: "기다리기 답답하니까 남은 건 내가 다 할게.",
            isCorrect: false
          },
          {
            emoji: "🤝",
            text: "천천히 해도 괜찮아! 어려운 부분 있으면 같이 하자.",
            isCorrect: true
          },
          {
            emoji: "🔎",
            text: "모르겠으면 아무거나 하나 빨리 찾아 넣어.",
            isCorrect: false
          },
          {
            emoji: "📣",
            text: "언제쯤 다 돼? 일단 우리끼리 먼저 발표 준비할게.",
            isCorrect: false
          }
        ]
      },
      promises: [
        { text: "선생님이나 친구와 함께 협력하는 자세로 쓰기를 준비하겠습니다.", source: "활용 전·40쪽" },
        { text: "디벗을 사용할 때 온오프라인에서 친구를 존중하는 말과 행동을 하겠습니다.", source: "활용 중·40쪽" },
        { text: "혼자만의 성취가 아니라 친구들과 함께 성장하도록 노력하겠습니다.", source: "활용 후·41쪽" }
      ]
    },
    {
      id: "safety",
      order: 4,
      name: "안전성",
      color: "#2ED493",
      softBg: "#E6FAF1",
      accent: "#147A52",
      pillColor: "#2ED493",
      pad: { x: 67.7, y: 56.5 },
      badge: {
        image: "assets/badge_safety.png",
        label: "안전성",
        aiGenerated: true
      },
      comic: [
        {
          image: "assets/comic_safety_1.jpg",
          audio: "assets/voice_safety_1.mp3",
          speaker: "민지",
          line: "자, 오늘도 안전하게 써 볼까?",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_safety_2.jpg",
          audio: "assets/voice_safety_2.mp3",
          speaker: "민지",
          line: "이름이랑 번호를 여기에 칠까?",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_safety_3.jpg",
          audio: "assets/voice_safety_3.mp3",
          speaker: "선생님",
          line: "개인정보는 절대 입력하면 안 돼!",
          bubbleSide: "right",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_safety_4.jpg",
          audio: "assets/voice_safety_4.mp3",
          speaker: "민지",
          line: "소중한 내 정보, 꼭 지킬게요!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        }
      ],
      explanation: "몸과 마음, 나의 소중한 정보를 위험에서 안전하게 지켜요.",
      explanationImage: "",
      explanationAiGenerated: false,
      mission: {
        type: "mask-privacy",
        tag: "미션",
        cardEmoji: "🙈",
        title: "사진 속 개인정보 찾아 가리기",
        situation: "학교 행사 사진을 학급 게시판에 올리기 전에 확인하고 있어요.",
        instruction: "사진 속 숨은 개인정보 3곳을 직접 찾아 눌러 가림 스티커를 붙여요.",
        deviceTitle: "학급 게시판 · 사진 올리기",
        requiredCount: 3,
        hint: "다른 사람이 사진을 보고 누구인지, 어디에 사는지 알 수 있는 정보를 찾아 눌러 보세요.",
        completeTitle: "미션 완료!",
        learned: "올리기 전에 나의 개인정보와 소중한 정보를 꼼꼼히 가리면 안전하게 디벗을 쓸 수 있어요.",
        nextButtonLabel: "약속 보러 가기",
        items: [
          {
            emoji: "🏷️",
            text: "친구 가슴에 달린 이름표 (이름·반·번호)",
            shouldMask: true
          },
          {
            emoji: "📅",
            text: "교실 벽에 걸린 오늘 날짜가 보이는 큰 달력",
            shouldMask: false
          },
          {
            emoji: "📱",
            text: "책상 위 쪽지에 적힌 집 전화번호",
            shouldMask: true
          },
          {
            emoji: "🎒",
            text: "이름표가 안 보이는 흔한 파란색 실내화 주머니",
            shouldMask: false
          },
          {
            emoji: "📬",
            text: "가방에 걸린 우리 집 주소 네임택",
            shouldMask: true
          }
        ]
      },
      promises: [
        { text: "나의 개인정보(이름, 주소, 전화번호 등)와 디벗 계정 정보를 남에게 알리거나 입력하지 않겠습니다.", source: "활용 전·40쪽" },
        { text: "수업 중 디벗으로 수업과 관계없는 게임, 유튜브, SNS를 보지 않겠습니다.", source: "활용 중·40쪽" },
        { text: "불편하거나 이상한 화면을 보면 선생님이나 부모님께 바로 말씀드리겠습니다.", source: "활용 후·41쪽" }
      ]
    },
    {
      id: "transparency",
      order: 5,
      name: "투명성",
      color: "#9B78FF",
      softBg: "#F2EDFF",
      accent: "#5A36B5",
      pillColor: "#9B78FF",
      pad: { x: 86.2, y: 69.5 },
      badge: {
        image: "assets/badge_transparency.png",
        label: "투명성",
        aiGenerated: true
      },
      comic: [
        {
          image: "assets/comic_transparency_1.jpg",
          audio: "assets/voice_transparency_1.mp3",
          speaker: "민지",
          line: "우와, 멋진 발표 자료가 완성됐어!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_transparency_2.jpg",
          audio: "assets/voice_transparency_2.mp3",
          speaker: "민지",
          line: "어디서 찾았는지는 빼고 낼까?",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_transparency_3.jpg",
          audio: "assets/voice_transparency_3.mp3",
          speaker: "선생님",
          line: "어디서 찾았는지 꼭 표시해야지!",
          bubbleSide: "right",
          aiGenerated: true,
          audioAiGenerated: true
        },
        {
          image: "assets/comic_transparency_4.jpg",
          audio: "assets/voice_transparency_4.mp3",
          speaker: "민지",
          line: "출처를 밝히니까 당당하고 좋아!",
          bubbleSide: "left",
          aiGenerated: true,
          audioAiGenerated: true
        }
      ],
      explanation: "사용한 방법과 자료의 출처를 누구나 알 수 있게 밝혀요.",
      explanationImage: "",
      explanationAiGenerated: false,
      mission: {
        type: "drag-sources",
        tag: "미션",
        cardEmoji: "📌",
        title: "가져온 자료에 출처 붙이기",
        situation: "지구와 달 발표 자료를 완성한 뒤, 자료를 가져온 곳과 직접 만든 부분을 표시하려 해요.",
        instruction: "아래 출처 딱지를 알맞은 자료 칸으로 끌어다 놓아요. (딱지 1개는 쓰지 않고 남겨 둬요.)",
        deviceTitle: "발표 자료 · 지구와 달",
        requiredCount: 4,
        hint: "어디서 가져온 자료인지 누구나 바로 찾아볼 수 있는 정확한 이름과, 내가 직접 만든 표시를 붙여 보세요.",
        completeTitle: "미션 완료!",
        learned: "가져온 자료의 출처를 정확히 밝히고 내가 직접 생각한 부분을 구분하면 정직한 결과물이 돼요.",
        nextButtonLabel: "약속 보러 가기",
        slots: [
          {
            id: "moon_photo",
            emoji: "🌕",
            label: "달의 모양 변화 사진"
          },
          {
            id: "distance_text",
            emoji: "📖",
            label: "지구에서 달까지 거리 설명"
          },
          {
            id: "my_drawing",
            emoji: "🌍",
            label: "달이 움직이는 모습 그림"
          },
          {
            id: "moon_video",
            emoji: "🎬",
            label: "달 표면 탐사 짧은 영상"
          }
        ],
        items: [
          {
            id: "src_book",
            emoji: "📚",
            text: "출처: 과학 교과서 42쪽",
            targetSlot: "distance_text"
          },
          {
            id: "src_vague",
            emoji: "🌐",
            text: "출처: 인터넷에서 찾음",
            targetSlot: null
          },
          {
            id: "src_video",
            emoji: "🎥",
            text: "출처: EBS 초등 배움터 영상",
            targetSlot: "moon_video"
          },
          {
            id: "src_photo",
            emoji: "📷",
            text: "출처: 한국천문연구원 누리집",
            targetSlot: "moon_photo"
          },
          {
            id: "src_self",
            emoji: "✏️",
            text: "내가 직접 그린 그림",
            targetSlot: "my_drawing"
          }
        ]
      },
      promises: [
        { text: "디벗과 AI·에듀테크를 어디까지 써도 되는지 선생님께 미리 안내받겠습니다.", source: "활용 전·40쪽" },
        { text: "결과물을 만들 때 가져온 자료의 출처를 정직하게 밝히고 표시하겠습니다.", source: "활용 중·40쪽" },
        { text: "가져온 자료를 쓴 부분과 내가 스스로 생각한 부분을 구분해서 밝히겠습니다.", source: "활용 후·41쪽" }
      ]
    }
  ]
};
