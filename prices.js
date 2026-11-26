// ============================================================
// 물건·가격 목록 (직접 채우는 파일)
// ============================================================
// 한 줄(중괄호 { } 하나)이 물건 하나입니다. 칸 설명:
//   category : 카테고리 (예: "자동차", "부동산")
//   name     : 이름 — 브랜드·실존 인물 대신 일반 명칭 (예: "대형 SUV (국내차)")
//   price    : 가격 (원, 숫자만, 쉼표·따옴표 없이)  예: 80000000
//
// - 가격은 모두 재미를 위한 대략적인 값이라, 화면 하단에
//   "일부 가격은 재미를 위한 임의 값이며 실제 시세와 다를 수 있습니다"가 항상 나옵니다.
// - price: null 인 물건은 "가격 미입력"이라 화면에 나오지 않습니다. 숫자를 넣으면 바로 나옵니다.
//   (한 카테고리의 물건이 모두 null이면 그 카테고리 탭도 나오지 않습니다)
// - 줄을 추가할 때는 { ... } 뒤에 쉼표(,)를 꼭 붙이세요. (마지막 줄은 없어도 됨)
// - 화면에는 이 파일에 적은 순서대로, 카테고리별로 묶여서 나옵니다.
// - 이 파일은 더블클릭하지 말고, 우클릭 → 연결 프로그램 → 메모장으로 여세요.
// ============================================================
var PRICE_ITEMS = [
  // 탈것: 비슷한 급 차량들의 기본 트림 가격 평균, 100만 원 아래 버림 (2026-11 조사, 일부 추정)
  { category: "탈것", name: "경차", price: 13000000 },
  { category: "탈것", name: "소형 세단 (국내차)", price: 23000000 },
  { category: "탈것", name: "중형 세단 (국내차)", price: 27000000 },
  { category: "탈것", name: "대형 세단 (국내차)", price: 38000000 },
  { category: "탈것", name: "고급 대형 세단 (국내차)", price: 79000000 },
  { category: "탈것", name: "소형 SUV (국내차)", price: 23000000 },
  { category: "탈것", name: "준중형 SUV (국내차)", price: 28000000 },
  { category: "탈것", name: "중형 SUV (국내차)", price: 35000000 },
  { category: "탈것", name: "대형 SUV (국내차)", price: 56000000 },
  { category: "탈것", name: "소형 세단 (수입차)", price: 61000000 },
  { category: "탈것", name: "중형 세단 (수입차)", price: 72000000 },
  { category: "탈것", name: "대형 세단 (수입차)", price: 147000000 },
  { category: "탈것", name: "의전용 최고급 세단", price: 317000000 },
  { category: "탈것", name: "중형 SUV (수입차)", price: 67000000 },
  { category: "탈것", name: "대형 SUV (수입차)", price: 104000000 },
  { category: "탈것", name: "초대형 SUV (수입차)", price: 146000000 },
  { category: "탈것", name: "스포츠카", price: 285000000 },
  { category: "탈것", name: "슈퍼카", price: 450000000 },
  { category: "탈것", name: "한정판 하이퍼카", price: 3000000000 },
  { category: "탈것", name: "대형 오토바이", price: 30000000 },
  { category: "탈것", name: "캠핑카", price: 80000000 },
  { category: "탈것", name: "요트 (중형 크루저)", price: 1000000000 },
  { category: "탈것", name: "개인 헬리콥터", price: 1000000000 },
  { category: "탈것", name: "비즈니스 제트기", price: 150000000000 },

  // 부동산: 지역별로 묶고, 각 지역 안에서는 싼 것 → 비싼 것 순서 (2026-11 조사, 일부 추정)
  // 서울
  { category: "부동산", name: "원룸 월세 1년치 (서울)", price: 8500000 },
  { category: "부동산", name: "원룸 오피스텔 (서울)", price: 281000000 },
  { category: "부동산", name: "아파트 23평형 (서울)", price: 1132000000 },
  { category: "부동산", name: "아파트 33평형 (서울)", price: 1301000000 },
  { category: "부동산", name: "아파트 42평형 (서울)", price: 1900000000 },
  { category: "부동산", name: "꼬마빌딩 (5층, 서울)", price: 4400000000 },
  { category: "부동산", name: "최고급 아파트 (펜트하우스급, 서울)", price: 6500000000 },
  { category: "부동산", name: "중소형 빌딩 (서울 도심)", price: 20000000000 },
  // 경기
  { category: "부동산", name: "아파트 23평형 (경기)", price: 450000000 },
  { category: "부동산", name: "아파트 33평형 (경기)", price: 600000000 },
  { category: "부동산", name: "아파트 42평형 (경기)", price: 800000000 },
  // 광역시
  { category: "부동산", name: "아파트 23평형 (광역시)", price: 360000000 },
  { category: "부동산", name: "아파트 33평형 (광역시)", price: 500000000 },
  { category: "부동산", name: "아파트 42평형 (광역시)", price: 720000000 },
  { category: "부동산", name: "아파트 54평형 (광역시)", price: 1100000000 },
  { category: "부동산", name: "꼬마빌딩 (5층, 광역시)", price: 1500000000 },
  { category: "부동산", name: "최고급 아파트 (펜트하우스급, 광역시)", price: 2500000000 },
  // 지방
  { category: "부동산", name: "땅 100평 (지방)", price: 50000000 },
  { category: "부동산", name: "시골 단독주택 (지방)", price: 150000000 },
  { category: "부동산", name: "아파트 23평형 (지방)", price: 150000000 },
  { category: "부동산", name: "아파트 33평형 (지방)", price: 230000000 },
  { category: "부동산", name: "아파트 42평형 (지방)", price: 400000000 },
  { category: "부동산", name: "꼬마빌딩 (5층, 지방)", price: 700000000 },
  { category: "부동산", name: "전원주택 (제주)", price: 800000000 },

  // 음식: 싼 것 → 비싼 것 순서 (2026-11 조사, 일부 추정)
  { category: "음식", name: "김밥 한 줄 (서울)", price: 3900 },
  { category: "음식", name: "칼국수 한 그릇 (서울)", price: 10000 },
  { category: "음식", name: "냉면 한 그릇 (서울)", price: 12600 },
  { category: "음식", name: "치킨 한 마리", price: 17500 },
  { category: "음식", name: "삼겹살 1인분 (200g, 식당)", price: 21300 },
  { category: "음식", name: "프리미엄 피자 라지 (배달)", price: 38000 },
  { category: "음식", name: "특급호텔 뷔페 (1인, 주말)", price: 180000 },
  { category: "음식", name: "한우 오마카세 (1인)", price: 200000 },
  { category: "음식", name: "고급 코스 요리 (1인)", price: 400000 },
  { category: "음식", name: "캐비어 1kg", price: 3000000 },
  { category: "음식", name: "1년 내내 매일 치킨 (365마리)", price: 6380000 },
  { category: "음식", name: "결혼식 하객 300명 식사", price: 22500000 },
  { category: "음식", name: "경매 최고가급 빈티지 와인 한 병", price: 1200000000 },
  { category: "음식", name: "새해 첫 경매 최고가 참다랑어 한 마리", price: 4700000000 },

  // 생활: 싼 것 → 비싼 것 순서 (2026-11 조사, 일부 추정)
  { category: "생활", name: "고급 무선 이어폰", price: 350000 },
  { category: "생활", name: "최신 플래그십 스마트폰", price: 1890000 },
  { category: "생활", name: "고성능 노트북", price: 3000000 },
  { category: "생활", name: "77인치 OLED TV (고급형)", price: 6000000 },
  { category: "생활", name: "고급 안마의자", price: 10000000 },
  { category: "생활", name: "다이아몬드 반지 (1캐럿)", price: 15000000 },
  { category: "생활", name: "명품 다이버 시계", price: 15540000 },
  { category: "생활", name: "명품 가방 (클래식 라인)", price: 19110000 },
  { category: "생활", name: "신혼 가전 풀세트", price: 20000000 },
  { category: "생활", name: "골프장 회원권", price: 290820000 },
  { category: "생활", name: "명문 골프장 회원권 (수도권)", price: 2500000000 },

  // 경험: 싼 것 → 비싼 것 순서 (2026-11 조사, 일부 추정, 달러는 1,400원으로 환산)
  { category: "경험", name: "놀이공원 자유이용권 (1인)", price: 68500 },
  { category: "경험", name: "인기 가수 콘서트 VIP석", price: 150000 },
  { category: "경험", name: "제주도 한 달 살기", price: 10000000 },
  { category: "경험", name: "유럽 여행 (비즈니스석, 1인)", price: 12000000 },
  { category: "경험", name: "세계일주 크루즈 (1인, 115일)", price: 22000000 },
  { category: "경험", name: "남극 크루즈 여행 (1인)", price: 25000000 },
  { category: "경험", name: "에베레스트 등반 (가이드 동행)", price: 100000000 },
  { category: "경험", name: "최고급 세계일주 크루즈 (1인)", price: 164720000 },
  { category: "경험", name: "우주 경계 비행 (1인)", price: 1050000000 },
  { category: "경험", name: "국제우주정거장 여행 (1인)", price: 87500000000 },

  // 투자: 싼 것 → 비싼 것 순서 (2026년 7~11월 시세 기준, 시세는 매일 바뀜)
  // 주식·코인 종목은 실제 이름이 아닌 가상 이름 + 재미용 임의 값 (2026-11-27 사용자 결정)
  { category: "투자", name: "밈코인A 1개", price: 300 },
  { category: "투자", name: "코인A 1개", price: 3000 },
  { category: "투자", name: "코스피200 지수 ETF 1주", price: 109000 },
  { category: "투자", name: "반도체회사A 주식 1주", price: 130000 },
  { category: "투자", name: "가전회사B 주식 1주", price: 170000 },
  { category: "투자", name: "가전회사A 주식 1주", price: 200000 },
  { category: "투자", name: "인터넷회사A 주식 1주", price: 220000 },
  { category: "투자", name: "자동차회사A 주식 1주", price: 250000 },
  { category: "투자", name: "코인B 1개", price: 250000 },
  { category: "투자", name: "배터리회사A 주식 1주", price: 350000 },
  { category: "투자", name: "반도체회사B 주식 1주", price: 450000 },
  { category: "투자", name: "해외 빅테크회사A 주식 1주", price: 600000 },
  { category: "투자", name: "금 한 돈 (3.75g, 실물)", price: 750000 },
  { category: "투자", name: "바이오회사A 주식 1주", price: 900000 },
  { category: "투자", name: "2등 코인 1개", price: 4500000 },
  { category: "투자", name: "정기예금 1억 원 가입", price: 100000000 },
  { category: "투자", name: "대장 코인 1개", price: 112510000 },
  { category: "투자", name: "골드바 1kg (부가세 포함)", price: 187680000 }

];
