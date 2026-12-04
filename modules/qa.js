/* Q&A 정리 — 아메가 정한 보기 순서. 본 영상 체크(watched)는 이 모듈 데이터에만 저장돼요. */
(function () {
  /* 카드 모양은 이 파일에만 두어요. 공용 css 캐시 문자열은 그대로 두고, 새 파일의 ?v= 로 같이 불러와요. */
  if (!document.getElementById('qa-mod-style')) {
    var style = document.createElement('style');
    style.id = 'qa-mod-style';
    style.textContent = [
      '.nav-mod-qa{--neon:#A99BFF;--neon-ink:#4C3CC9;--neon-glow:rgba(169,155,255,.95)}',
      '.qa-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}',
      '.qa-note{margin:0;flex:1;min-width:0;font-size:12px;color:var(--muted);line-height:1.45}',
      '.qa-count{margin:0;font-size:18px;font-weight:800;color:var(--primary);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.qa-group{margin:16px 0 0;font-size:14px;font-weight:800}',
      '.qa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:10px;margin-top:8px;align-items:start}',
      '.qa-card{min-width:0;background:#F7F9FC;border:1px solid var(--line);border-radius:12px;padding:12px}',
      '.qa-card.is-watched{border-color:#b7e4cf;background:#F4FBF7}',
      '.qa-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}',
      '.qa-watch{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;cursor:pointer}',
      '.qa-watch input{width:18px;height:18px;margin:0;accent-color:var(--primary)}',
      '.qa-num{font-weight:800;color:var(--primary);font-variant-numeric:tabular-nums}',
      '.qa-name{font-size:14px;font-weight:800}',
      '.qa-k{margin-right:4px;font-size:11px;font-weight:800;color:var(--muted)}',
      '.qa-title{display:block;margin-top:8px;font-size:15px;font-weight:800;line-height:1.45;color:var(--primary-dark);overflow-wrap:anywhere}',
      '.qa-title:hover{text-decoration:underline}',
      '.qa-meta{margin-top:4px;font-size:12px;color:var(--muted)}',
      '.qa-desc{margin-top:6px;font-size:13px;line-height:1.65;color:var(--ink-2);overflow-wrap:anywhere}',
      '.qa-tl{list-style:none;margin:8px 0 0;padding:0}',
      '.qa-tl li{display:flex;align-items:flex-start;gap:8px;padding:6px 0;border-top:1px solid #EEF1F5;font-size:13px;line-height:1.45}',
      '.qa-time{flex:none;font-weight:800;color:var(--primary);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.qa-time:hover{text-decoration:underline}',
      '.qa-text{flex:1;min-width:0;overflow-wrap:anywhere}',
      '.qa-tl .chip{margin-top:1px}',
      '@media (max-width:520px){.qa-head{flex-direction:column}.qa-count{font-size:16px}}'
    ].join('');
    document.head.appendChild(style);
  }
  var QA_VIDEOS = [
  {
    "n": 1,
    "id": "ZM-y6eKLapE",
    "name": "권지수",
    "title": "4월 DBC 1주차 1교시 Q&A",
    "date": "2026-04-12",
    "dur": "38:32",
    "desc": "은조님이 기준으로 보신 영상. 가장 짧고, 이 영상의 항목으로 노트 목차를 먼저 잡기 좋아요.",
    "tl": [
      {
        "t": "04:29",
        "text": "어떤 마트인가"
      },
      {
        "t": "04:36",
        "text": "식약처"
      },
      {
        "t": "05:41",
        "text": "버터 곰팡이 회수",
        "subj": true
      },
      {
        "t": "10:25",
        "text": "왜 일반 마트에 없나, 다단계"
      },
      {
        "t": "12:13",
        "text": "포인트를 왜 주냐"
      },
      {
        "t": "14:12",
        "text": "소비가 소득"
      },
      {
        "t": "14:38",
        "text": "4인 가정"
      },
      {
        "t": "16:37",
        "text": "꼭 사업해야 하나"
      },
      {
        "t": "17:54",
        "text": "핀, 18:02 80만 원",
        "subj": true
      },
      {
        "t": "18:58",
        "text": "큰 사업 기회인가"
      },
      {
        "t": "21:51",
        "text": "IMF"
      },
      {
        "t": "22:38",
        "text": "2008년 금융위기"
      },
      {
        "t": "24:10",
        "text": "시간의 자유"
      },
      {
        "t": "25:46",
        "text": "마트로 사업이 얼마나 확장될까"
      },
      {
        "t": "26:10",
        "text": "건강·웰니스 산업"
      },
      {
        "t": "27:18",
        "text": "병원",
        "subj": true
      },
      {
        "t": "31:12",
        "text": "100만 원, 31:16 핀, 31:40 사파이어 수입",
        "subj": true
      },
      {
        "t": "32:08",
        "text": "많이 팔아야 하나"
      },
      {
        "t": "33:32",
        "text": "밥 먹는 거 관심"
      },
      {
        "t": "35:24",
        "text": "자본과 경험"
      },
      {
        "t": "35:35",
        "text": "친구 레스토랑"
      },
      {
        "t": "37:04",
        "text": "시스템 이론 아니야"
      }
    ]
  },
  {
    "n": 2,
    "id": "zv3ISLfjF5w",
    "name": "손재모",
    "title": "암웨이 사업의 오해와 진실(2026) / 손재모EDC",
    "date": "2026-07-29",
    "dur": "1:10:35",
    "desc": "오해를 번호로 풀어서, 1번에 없는 항목을 목차에 보태기 좋아요. 채널 JMTV 손재모TV.",
    "tl": [
      {
        "t": "03:51",
        "text": "오해 목록"
      },
      {
        "t": "06:49",
        "text": "1번 다단계"
      },
      {
        "t": "08:41",
        "text": "코인 이자"
      },
      {
        "t": "12:44",
        "text": "인터넷 47만 원",
        "subj": true
      },
      {
        "t": "23:11",
        "text": "2번 비싸다"
      },
      {
        "t": "24:46",
        "text": "세제 800원",
        "subj": true
      },
      {
        "t": "31:38",
        "text": "3번 늦었다"
      },
      {
        "t": "31:40",
        "text": "막차"
      },
      {
        "t": "33:30",
        "text": "가장 나중에 시작한"
      },
      {
        "t": "41:32",
        "text": "4번 돈이 안 된다, 노동소득·자산소득",
        "subj": true
      },
      {
        "t": "48:41",
        "text": "5번 많이 팔아야"
      },
      {
        "t": "48:47",
        "text": "27년 동안 물건 팔아 본 적 없습니다"
      },
      {
        "t": "50:36",
        "text": "쿠팡",
        "subj": true
      },
      {
        "t": "52:04",
        "text": "6번 인터넷 제품"
      },
      {
        "t": "52:52",
        "text": "짝퉁"
      },
      {
        "t": "58:05",
        "text": "7번 아는 사람 없다"
      },
      {
        "t": "1:00:31",
        "text": "8번 말을 못 한다"
      },
      {
        "t": "1:02:54",
        "text": "9번 성공 확률"
      },
      {
        "t": "1:05:38",
        "text": "10번 적성"
      },
      {
        "t": "1:06:46",
        "text": "서울역까지 걸어서"
      },
      {
        "t": "1:08:27",
        "text": "아이, 시간은 생각 바꾸라는 말에 가까움"
      }
    ]
  },
  {
    "n": 3,
    "id": "NMOVnTYbsB0",
    "name": "안영미",
    "title": "3월 DBC 1주차 1교시 Q&A",
    "date": "2025-03-09",
    "dur": "53:36",
    "desc": "질문을 모아 두고 하나씩 풀어서, 항목마다 예시를 적기 좋아요.",
    "tl": [
      {
        "t": "04:56",
        "text": "사업, 제품, 개인으로 나눠 시작"
      },
      {
        "t": "08:01",
        "text": "다단계"
      },
      {
        "t": "14:43",
        "text": "원금 보장 투자"
      },
      {
        "t": "17:55",
        "text": "언니가 권한 세제"
      },
      {
        "t": "18:08",
        "text": "습진",
        "subj": true
      },
      {
        "t": "22:36",
        "text": "쿠팡",
        "subj": true
      },
      {
        "t": "23:03",
        "text": "윗사람"
      },
      {
        "t": "23:45",
        "text": "스폰서 12,000원, 나 24,000원, 친구·언니 6,000원",
        "subj": true
      },
      {
        "t": "24:52",
        "text": "월 200만 원 목표",
        "subj": true
      },
      {
        "t": "31:37",
        "text": "비싸다"
      },
      {
        "t": "35:57",
        "text": "세제 한 통 990원",
        "subj": true
      },
      {
        "t": "43:28",
        "text": "흰 가방"
      },
      {
        "t": "44:04",
        "text": "강아지 밥, 살 게 없다"
      },
      {
        "t": "47:21",
        "text": "미리 사 놓아야 하나 (치약 한 개만)"
      },
      {
        "t": "48:56",
        "text": "가입하면 피해 보나, 성공자가 없나"
      }
    ]
  },
  {
    "n": 4,
    "id": "YnSDDoMLsa0",
    "name": "장선미",
    "title": "11월 DBC 1주차 1교시 Q&A",
    "date": "2026-11-18",
    "dur": "1:02:14",
    "desc": "다단계와 늦었다에 쓸 예시가 있어요.",
    "tl": [
      {
        "t": "09:23",
        "text": "해도 되는 일인가로 나누고, 10:51부터 하나씩"
      },
      {
        "t": "10:53",
        "text": "다단계"
      },
      {
        "t": "13:46",
        "text": "주유소 조합"
      },
      {
        "t": "20:46",
        "text": "언니보다 늦게 시작한 스폰서가 먼저"
      },
      {
        "t": "23:00",
        "text": "중이염",
        "subj": true
      },
      {
        "t": "28:59",
        "text": "비싸다"
      },
      {
        "t": "33:41",
        "text": "장바구니"
      },
      {
        "t": "33:49",
        "text": "매달 10만 원",
        "subj": true
      },
      {
        "t": "38:17",
        "text": "돈이 안 된다"
      },
      {
        "t": "38:37",
        "text": "근로소득·자산소득",
        "subj": true
      },
      {
        "t": "48:32",
        "text": "파는 일"
      },
      {
        "t": "54:38",
        "text": "눈곱",
        "subj": true
      },
      {
        "t": "55:05",
        "text": "아는 사람 없다"
      },
      {
        "t": "57:15",
        "text": "시간 없다"
      },
      {
        "t": "59:11",
        "text": "자신 없다는 약함"
      }
    ]
  },
  {
    "n": 5,
    "id": "4rKiRdgClVw",
    "name": "최현주",
    "title": "8월 DBC 1주차 1교시 Q&A",
    "date": "2026-11-18",
    "dur": "1:03:14",
    "desc": "제목의 달은 8월이에요. 항목은 적지만 항목마다 예시가 분명해요. 앞 6분과 53분 이후는 인생 이야기예요.",
    "tl": [
      {
        "t": "06:10",
        "text": "1번 아직도 하나요"
      },
      {
        "t": "10:07",
        "text": "메리케이 철수"
      },
      {
        "t": "13:38",
        "text": "2번 온라인 시대에 왜 암웨이"
      },
      {
        "t": "15:52",
        "text": "쿠팡",
        "subj": true
      },
      {
        "t": "17:51",
        "text": "아토피",
        "subj": true
      },
      {
        "t": "18:15",
        "text": "아토피가 사라졌다는 말",
        "subj": true
      },
      {
        "t": "19:06",
        "text": "쿠팡 로켓배송",
        "subj": true
      },
      {
        "t": "23:05",
        "text": "3번 사람을 데려와야 하나"
      },
      {
        "t": "31:25",
        "text": "4번 비싸다"
      },
      {
        "t": "31:40",
        "text": "핀별 수입 이야기",
        "subj": true
      },
      {
        "t": "35:59",
        "text": "795원",
        "subj": true
      },
      {
        "t": "40:02",
        "text": "세포 치료 클리닉 비교",
        "subj": true
      },
      {
        "t": "43:55",
        "text": "5번 인맥"
      },
      {
        "t": "48:10",
        "text": "딱 두 명밖에 없어요"
      },
      {
        "t": "52:16",
        "text": "6번 열심히 해도 성공 못 하면"
      }
    ]
  },
  {
    "n": 6,
    "id": "CrsBf2cQK8A",
    "name": "박은경",
    "title": "8월 DBC 1주차 1교시 Q&A",
    "date": "2025-08-10",
    "dur": "1:01:38",
    "desc": "비싸다, 시간, 가족 반대 예시를 보태면 돼요. 다단계와 늦었다는 약해요. 같은 강사의 2월 영상은 보지 않으셔도 돼요.",
    "tl": [
      {
        "t": "09:48",
        "text": "의문 목록 (비싸다, 적성, 돈이 안 된다 등), 10:51부터 하나씩"
      },
      {
        "t": "11:25",
        "text": "비싸다"
      },
      {
        "t": "13:06",
        "text": "세제 가격 비교",
        "subj": true
      },
      {
        "t": "13:28",
        "text": "습진 세제 이야기",
        "subj": true
      },
      {
        "t": "25:58",
        "text": "적성, 팔아야 하나"
      },
      {
        "t": "32:16",
        "text": "부모님",
        "subj": true
      },
      {
        "t": "32:26",
        "text": "머리카락",
        "subj": true
      },
      {
        "t": "32:48",
        "text": "습진",
        "subj": true
      },
      {
        "t": "34:09",
        "text": "리더 핀",
        "subj": true
      },
      {
        "t": "34:21",
        "text": "보너스",
        "subj": true
      },
      {
        "t": "34:34",
        "text": "돈이 안 된다"
      },
      {
        "t": "35:38",
        "text": "3·6·9·12% 단계",
        "subj": true
      },
      {
        "t": "50:15",
        "text": "시간 없다"
      },
      {
        "t": "50:32",
        "text": "밤 9시 반 퇴근"
      },
      {
        "t": "52:32",
        "text": "네가 되면 내 손에서 장을 지진다"
      },
      {
        "t": "53:14",
        "text": "아버지 도끼 들고 왔어요"
      }
    ]
  },
  {
    "n": 7,
    "id": "O13AE9Zrls8",
    "name": "김하늬",
    "title": "12월 DBC 1주차 1교시 Q&A",
    "date": "2025-12-07",
    "dur": "1:00:34",
    "desc": "많이 팔아야 하나, 비싸다 예시를 보태면 돼요. 56:18부터 시간과 자신감은 마음가짐 이야기에 가까워요.",
    "tl": [
      {
        "t": "07:20",
        "text": "설문 목록"
      },
      {
        "t": "08:12",
        "text": "다단계"
      },
      {
        "t": "15:17",
        "text": "비싸다"
      },
      {
        "t": "17:49",
        "text": "한 포 1,500원",
        "subj": true
      },
      {
        "t": "20:42",
        "text": "쿠팡 비교",
        "subj": true
      },
      {
        "t": "23:09",
        "text": "5년 동안 세 명에게만"
      },
      {
        "t": "26:13",
        "text": "사재기"
      },
      {
        "t": "29:21",
        "text": "남을 이용하는 사업이냐"
      },
      {
        "t": "29:34",
        "text": "수익 구조"
      },
      {
        "t": "34:30",
        "text": "구매 금액",
        "subj": true
      },
      {
        "t": "38:32",
        "text": "벌고 싶다는 금액",
        "subj": true
      },
      {
        "t": "38:38",
        "text": "노동소득·자산소득",
        "subj": true
      },
      {
        "t": "52:16",
        "text": "인터넷에서 사면, 짝퉁"
      },
      {
        "t": "56:18",
        "text": "시간과 자신감은 마음가짐"
      }
    ]
  },
  {
    "n": 8,
    "id": "DuycYe73Y3o",
    "name": "김동영",
    "title": "사업 초기에 듣는 헷갈리는 질문들 총정리",
    "date": "2025-02-16",
    "dur": "1:22:51",
    "desc": "채널은 바르고 빠르게 동과제니이고, 자막에 다이아몬드 김동영이라고 나와요. 번호로 질문하고, 아내가 반대해서, 적성, 아이 이야기가 앞 영상에 잘 없던 항목이에요. 1:09:38부터는 꿈의 시련이라 거기까지만 보시면 돼요. 4~11번, 13번, 14번, 16번 번호는 자막에 잘 안 보여요.",
    "tl": [
      {
        "t": "03:12",
        "text": "다단계"
      },
      {
        "t": "13:10",
        "text": "2번 비싸다"
      },
      {
        "t": "13:37",
        "text": "싼 것만"
      },
      {
        "t": "14:49",
        "text": "쿠팡, 네이버 검색",
        "subj": true
      },
      {
        "t": "14:58",
        "text": "쿠팡에서 찾은 치약",
        "subj": true
      },
      {
        "t": "15:49",
        "text": "글리스터"
      },
      {
        "t": "17:59",
        "text": "쿠팡 자체 브랜드",
        "subj": true
      },
      {
        "t": "20:03",
        "text": "세 번째 하는 일 못해"
      },
      {
        "t": "22:06",
        "text": "쿠팡 제품 링크",
        "subj": true
      },
      {
        "t": "23:03",
        "text": "이미 끝났어"
      },
      {
        "t": "25:50",
        "text": "성공 확률"
      },
      {
        "t": "30:21",
        "text": "이미지 안 좋아"
      },
      {
        "t": "39:37",
        "text": "말을 못 해"
      },
      {
        "t": "39:47",
        "text": "아쉬운 소리"
      },
      {
        "t": "45:13",
        "text": "12번째 주변에 성공한 사람이 없다"
      },
      {
        "t": "50:19",
        "text": "아이, 중학생과 고3"
      },
      {
        "t": "52:51",
        "text": "15번 아내가 반대해서"
      },
      {
        "t": "55:52",
        "text": "바빠서"
      },
      {
        "t": "58:54",
        "text": "17번째 적성에 안 맞아"
      },
      {
        "t": "1:03:54",
        "text": "돈이 없어서"
      },
      {
        "t": "1:05:41",
        "text": "돈이 안 돼",
        "subj": true
      },
      {
        "t": "1:09:38",
        "text": "여기부터 꿈의 시련"
      }
    ]
  },
  {
    "n": 9,
    "id": "v8V-p74BX5w",
    "name": "서은혜",
    "title": "위너스라이브, 서은혜 F.EDC 파운더스 수석다이아몬드,두번째 Amway 사업설명, 진심 10000% 담긴 비젼과 가치",
    "date": "2022-01-31",
    "dur": "44:38",
    "optional": true,
    "desc": "사업설명이라 Q&A 형식이 아니에요. 자막에 다단계라는 말은 없어요.",
    "tl": [
      {
        "t": "03:41",
        "text": "아이가 먹으면 입 주변",
        "subj": true
      },
      {
        "t": "03:51",
        "text": "입이 안 빨개",
        "subj": true
      },
      {
        "t": "05:12",
        "text": "7천 원짜리 밥",
        "subj": true
      },
      {
        "t": "16:15",
        "text": "1년에 6,000원씩",
        "subj": true
      },
      {
        "t": "20:29",
        "text": "회원가입은 좀 그래"
      },
      {
        "t": "21:58",
        "text": "5천 원 상품권",
        "subj": true
      },
      {
        "t": "23:03",
        "text": "통장에 12,000원",
        "subj": true
      },
      {
        "t": "27:09",
        "text": "첫해 연봉 등",
        "subj": true
      },
      {
        "t": "31:20",
        "text": "남편이 처음엔 엄청 말려"
      },
      {
        "t": "42:27",
        "text": "2년 8개월 다이아몬드 등 기간",
        "subj": true
      }
    ]
  },
  {
    "n": 10,
    "id": "8Sp3RX3aHi0",
    "name": "맨디",
    "title": "Amway가 자산이 되는 이유_ MZ를 위한 초간단 암웨이 사업설명",
    "date": "2024-07-30",
    "dur": "23:58",
    "optional": true,
    "desc": "채널은 맨디의 키노트이고, 자막에는 강사 이름이 따로 안 보여요. 세 개 중 가장 짧아요. 이미 시작한 사람에게 하는 말도 섞여 있어요.",
    "tl": [
      {
        "t": "05:35",
        "text": "평생 오해했을 거예요"
      },
      {
        "t": "06:11",
        "text": "IMF"
      },
      {
        "t": "07:02",
        "text": "다단계 법"
      },
      {
        "t": "11:27",
        "text": "200원에 생산해서",
        "subj": true
      },
      {
        "t": "12:18",
        "text": "글리스터"
      },
      {
        "t": "15:40",
        "text": "12,000원이 할당",
        "subj": true
      },
      {
        "t": "17:13",
        "text": "2021년 소득 이야기",
        "subj": true
      }
    ]
  },
  {
    "n": 11,
    "id": "5ZwrYbeAOTE",
    "name": "장준기",
    "title": "다 아는 Amway 다 모르는 Amway",
    "date": "2021-07-15",
    "dur": "49:36",
    "optional": true,
    "desc": "채널은 건강하는장준기이고, 자막에는 강사 이름이 따로 안 보여요. 예시가 마케팅 플랜 설명 사이에 흩어져 있어요.",
    "tl": [
      {
        "t": "02:27",
        "text": "다단계는 예전에 부르던 이름"
      },
      {
        "t": "13:10",
        "text": "청첩장"
      },
      {
        "t": "18:14",
        "text": "한 달 쓰는 금액",
        "subj": true
      },
      {
        "t": "18:35",
        "text": "생활비 150만 원, 18:39 170만 원 쓰는 겁니까",
        "subj": true
      },
      {
        "t": "24:43",
        "text": "첫달 번 금액",
        "subj": true
      },
      {
        "t": "28:56",
        "text": "홈플러스에서 10만 원 쓰면",
        "subj": true
      }
    ]
  }
];

  function qaSec(t) {
    var p = String(t).split(':').map(function (x) { return Number(x); });
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    return p[0] * 60 + p[1];
  }
  function qaUrl(id, t) {
    return t ? 'https://www.youtube.com/watch?v=' + id + '&t=' + qaSec(t) + 's' : 'https://www.youtube.com/watch?v=' + id;
  }
  function watchedMap(d) {
    if (!d.watched || typeof d.watched !== 'object' || Array.isArray(d.watched)) d.watched = {};
    return d.watched;
  }
  function watchedCount(d) {
    var map = d.watched || {};
    var n = 0;
    QA_VIDEOS.forEach(function (v) { if (map[v.id]) n += 1; });
    return n;
  }

  Dashboard.registerModule({
    id: 'qa',
    title: 'Q&A 정리',
    icon: 'quote',
    size: 'full',
    description: '아메가 정한 순서로 Q&A와 사업설명 영상을 카드로 정리해요. 본 영상 체크는 이 브라우저에만 저장돼요.',
    defaults: function () { return { watched: {} }; },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data;
      var map = watchedMap(d);
      var note = '아메가 정한 보기 순서예요. 자동 자막이라 시각이 몇 초 다를 수 있어요. 가격·소득·쿠팡·효능은 (주관적해석)으로 표시했어요. 강사 말이고, 확인된 사실이 아니에요.';
      function card(v) {
        var on = !!map[v.id];
        var page = ctx.safeUrl(qaUrl(v.id));
        var kind = v.optional ? '사업설명' : 'Q&A';
        var rows = v.tl.map(function (row) {
          var href = ctx.safeUrl(qaUrl(v.id, row.t));
          var sub = row.subj ? '<span class="chip amber">(주관적해석)</span>' : '';
          return '<li><a class="qa-time" href="' + h(href) + '" target="_blank" rel="noopener noreferrer" aria-label="' + h(row.t + ' ' + row.text) + '">' + h(row.t) + '</a><span class="qa-text">' + h(row.text) + '</span>' + sub + '</li>';
        }).join('');
        return '<article class="qa-card' + (on ? ' is-watched' : '') + '" data-vid="' + h(v.id) + '">' +
          '<div class="qa-top"><label class="qa-watch"><input type="checkbox" data-watch="' + h(v.id) + '"' + (on ? ' checked' : '') + ' aria-label="' + h('본 영상: ' + v.title) + '"><span>본 영상</span></label>' +
          '<span class="qa-num">' + h(v.n) + '</span>' +
          '<span class="qa-name"><span class="qa-k">강사</span> ' + h(v.name) + '</span>' +
          '<span class="chip' + (v.optional ? ' gray' : '') + '">' + kind + '</span></div>' +
          '<a class="qa-title" href="' + h(page) + '" target="_blank" rel="noopener noreferrer">' + h(v.title) + '</a>' +
          '<p class="qa-meta">' + h(v.date) + ' · ' + h(v.dur) + '</p>' +
          '<p class="qa-desc">' + h(v.desc) + '</p>' +
          '<ol class="qa-tl">' + rows + '</ol></article>';
      }
      function group(title, list) {
        return '<section class="qa-sec"><h3 class="qa-group">' + h(title) + '</h3><div class="qa-grid">' + list.map(card).join('') + '</div></section>';
      }
      el.innerHTML = '<div class="qa-head"><p class="qa-note">' + h(note) + '</p><p class="qa-count" data-qa-count aria-live="polite">본 영상 ' + watchedCount(d) + '/' + QA_VIDEOS.length + '</p></div>' +
        group('「1–8 노트용 Q&A」', QA_VIDEOS.filter(function (v) { return !v.optional; })) +
        group('「9–11 사업설명, 예시가 더 필요할 때만」', QA_VIDEOS.filter(function (v) { return v.optional; }));
      el.addEventListener('change', function (e) {
        var input = e.target.closest('input[data-watch]');
        if (!input) return;
        var id = input.getAttribute('data-watch');
        map[id] = !!input.checked;
        var cardEl = input.closest('.qa-card');
        if (cardEl) cardEl.classList.toggle('is-watched', !!input.checked);
        var count = el.querySelector('[data-qa-count]');
        if (count) count.textContent = '본 영상 ' + watchedCount(d) + '/' + QA_VIDEOS.length;
        ctx.saveQuiet(d);
      });
    }
  });
})();
