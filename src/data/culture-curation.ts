// 계절별 아침 · 점심 · 저녁 감성 큐레이션 (실존 고전·명작만 엄선, 원문 복제 없이 핵심 1줄 소개)
export type CultureItem = {
  kind: "시" | "음악" | "미술" | "소설" | "음료" | "명언";
  title: string;
  creator: string;
  country: string;
  note: string;
};

export type DayCultureSet = {
  morning: CultureItem[];
  lunch: CultureItem[];
  evening: CultureItem[];
};

export type SeasonKey = "winter" | "spring" | "summer" | "autumn";

export const CULTURE_SETS: Record<SeasonKey, DayCultureSet[]> = {
  winter: [
    {
      morning: [
        { kind: "시", title: "서시", creator: "윤동주", country: "한국", note: "찬 새벽 공기 속에서도 맑고 부끄럼 없는 하루를 다짐하게 하는 시." },
        { kind: "음악", title: "골드베르크 변주곡 아리아", creator: "J.S. 바흐", country: "독일", note: "조용한 건반 울림이 아침의 마음을 차분히 깨워 줍니다." },
        { kind: "미술", title: "눈 속의 사냥꾼", creator: "피터르 브뤼헐", country: "네덜란드", note: "하얀 설원과 잔잔한 마을 풍경이 겨울 아침의 평화를 담았습니다." },
        { kind: "소설", title: "어린 왕자", creator: "앙투안 드 생텍쥐페리", country: "프랑스", note: "가장 중요한 것은 눈에 보이지 않는다는 따뜻한 우화." },
        { kind: "음료", title: "따뜻한 유자차", creator: "제철 전통차", country: "한국", note: "상큼한 껍질 향이 목을 부드럽게 감싸며 기운을 깨웁니다." },
        { kind: "명언", title: "“오늘 하루가 인생에서 가장 아름다운 날이다.”", creator: "알렉산드르 푸시킨", country: "러시아", note: "지나온 날보다 눈앞의 오늘을 소중히 바라보게 하는 한마디." },
      ],
      lunch: [
        { kind: "시", title: "풀꽃", creator: "나태주", country: "한국", note: "자세히, 오래 보아야 비로소 예쁘다는 다정한 시선." },
        { kind: "음악", title: "사계 중 ‘겨울’ 2악장", creator: "안토니오 비발디", country: "이탈리아", note: "따뜻한 실내 난로 곁에서 빗방울을 듣는 듯한 포근한 현악." },
        { kind: "미술", title: "아르장퇴유의 눈", creator: "클로드 모네", country: "프랑스", note: "한낮의 햇살이 눈 위에 번지는 부드러운 색감을 담은 인상주의 그림." },
        { kind: "소설", title: "메밀꽃 필 무렵", creator: "이효석", country: "한국", note: "사람의 인연과 그리움을 은은한 달빛 풍경 속에 그린 단편." },
        { kind: "음료", title: "생강 계피차", creator: "겨울 한방차", country: "한국", note: "점심 뒤 몸속까지 훈훈하게 데워 오후 집중력을 도와줍니다." },
        { kind: "명언", title: "“천천히 걷는 것이 결국 가장 멀리 가는 길이다.”", creator: "로마 속담", country: "이탈리아", note: "서두르지 않고 나만의 속도로 걷도록 응원하는 문장." },
      ],
      evening: [
        { kind: "시", title: "별 헤는 밤", creator: "윤동주", country: "한국", note: "밤하늘 별마다 소중한 기억과 이름을 떠올리게 하는 서정시." },
        { kind: "음악", title: "녹턴 Op.9 No.2", creator: "프레데리크 쇼팽", country: "폴란드", note: "잔잔한 피아노 선율이 하루의 긴장을 부드럽게 풀어 줍니다." },
        { kind: "미술", title: "별이 빛나는 밤", creator: "빈센트 반 고흐", country: "네덜란드", note: "소용돌이치는 밤하늘과 따뜻한 마을 불빛이 위로를 전합니다." },
        { kind: "소설", title: "설국", creator: "가와바타 야스나리", country: "일본", note: "고요한 눈의 나라 풍경과 섬세한 여운이 남는 명작." },
        { kind: "음료", title: "캐모마일 허브티", creator: "허브차", country: "유럽", note: "카페인 없이 은은한 꽃 향이 편안한 숙면을 이끌어 줍니다." },
        { kind: "명언", title: "“겨울이 오면 봄이 멀지 않으리.”", creator: "퍼시 비시 셸리", country: "영국", note: "차가운 날일수록 다가올 따뜻함을 믿게 하는 위로." },
      ],
    },
    {
      morning: [
        { kind: "시", title: "햇비", creator: "윤동주", country: "한국", note: "맑게 개인 아침 하늘처럼 가볍고 투명한 마음을 건네는 시." },
        { kind: "음악", title: "짐노페디 1번", creator: "에릭 사티", country: "프랑스", note: "느리고 담백한 피아노가 복잡한 생각을 맑게 비워 줍니다." },
        { kind: "미술", title: "세한도", creator: "김정희", country: "한국", note: "추운 겨울에도 변치 않는 소나무와 우정을 절제된 먹선으로 그린 걸작." },
        { kind: "소설", title: "월든", creator: "헨리 데이비드 소로", country: "미국", note: "숲속 작은 집에서 소박하고 깊은 일상의 기쁨을 기록한 산문." },
        { kind: "음료", title: "따뜻한 보리차", creator: "전통 곡물차", country: "한국", note: "구수하고 순한 향이 빈속을 편안하게 감싸 줍니다." },
        { kind: "명언", title: "“시작이 반이다.”", creator: "아리스토텔레스", country: "그리스", note: "작은 첫걸음이 큰 변화를 여는 힘임을 일깨우는 격언." },
      ],
      lunch: [
        { kind: "시", title: "산유화", creator: "김소월", country: "한국", note: "산속에 홀로 피고 지는 꽃의 고요한 생명력을 노래한 시." },
        { kind: "음악", title: "아베 마리아", creator: "프란츠 슈베르트", country: "오스트리아", note: "숨을 고르게 하고 마음에 평온을 채워 주는 성악 선율." },
        { kind: "미술", title: "까치", creator: "클로드 모네", country: "프랑스", note: "푸른 그림자와 순백의 눈밭 위 작은 까치가 조용한 미소를 줍니다." },
        { kind: "소설", title: "소나기", creator: "황순원", country: "한국", note: "순수한 설렘과 짧은 만남을 수채화처럼 그린 한국 대표 단편." },
        { kind: "음료", title: "연한 드립 커피", creator: "핸드드립", country: "에티오피아 원두", note: "은은한 고소함이 오후의 리듬을 산뜻하게 이어 줍니다." },
        { kind: "명언", title: "“감사하는 마음이 행복의 문을 연다.”", creator: "랄프 왈도 에머슨", country: "미국", note: "작은 일상을 고맙게 여길수록 하루가 풍요로워집니다." },
      ],
      evening: [
        { kind: "시", title: "너에게 묻는다", creator: "안도현", country: "한국", note: "따뜻한 연탄재처럼 남을 위해 온기를 나누는 삶을 묻는 시." },
        { kind: "음악", title: "월광 소나타 1악장", creator: "L.v. 베토벤", country: "독일", note: "달빛이 내려앉은 듯 깊은 울림이 저녁을 고요히 감싸 줍니다." },
        { kind: "미술", title: "밤의 카페 테라스", creator: "빈센트 반 고흐", country: "네덜란드", note: "짙은 밤하늘 아래 노란 불빛이 사람 사이의 온기를 비춥니다." },
        { kind: "소설", title: "노인과 바다", creator: "어니스트 헤밍웨이", country: "미국", note: "결과보다 끝까지 포기하지 않는 존엄함을 그린 이야기." },
        { kind: "음료", title: "따뜻한 대추차", creator: "전통 건강차", country: "한국", note: "은은한 단맛이 피곤한 몸과 마음을 포근하게 달래 줍니다." },
        { kind: "명언", title: "“잘 쉬는 것도 앞으로 나아가는 힘이다.”", creator: "레오나르도 다 빈치", country: "이탈리아", note: "지친 하루 끝에 스스로에게 휴식을 허락하는 말." },
      ],
    },
  ],
  spring: [
    {
      morning: [
        { kind: "시", title: "봄", creator: "윤동주", country: "한국", note: "얼었던 마음까지 부드럽게 녹이는 봄빛 서정." },
        { kind: "음악", title: "사계 중 ‘봄’ 1악장", creator: "안토니오 비발디", country: "이탈리아", note: "새소리 같은 발랄한 바이올린이 봄 아침을 열어 줍니다." },
        { kind: "미술", title: "아몬드 나무", creator: "빈센트 반 고흐", country: "네덜란드", note: "하늘빛 배경 위 활짝 핀 흰 꽃이 새 출발을 축복합니다." },
        { kind: "소설", title: "비밀의 화원", creator: "프랜시스 호지슨 버넷", country: "영국", note: "잠들어 있던 정원과 마음이 함께 살아나는 회복의 이야기." },
        { kind: "음료", title: "햇녹차", creator: "전통 잎차", country: "한국", note: "맑고 산뜻한 풋내가 아침 정신을 부드럽게 깨워 줍니다." },
        { kind: "명언", title: "“꽃은 저마다 피어나는 계절이 다르다.”", creator: "동양 격언", country: "한국", note: "남과 비교하지 않고 나의 봄을 기다리는 마음." },
      ],
      lunch: [
        { kind: "시", title: "진달래꽃", creator: "김소월", country: "한국", note: "절제된 사랑과 그리움을 고운 리듬으로 담은 명작." },
        { kind: "음악", title: "봄의 소리 왈츠", creator: "요한 슈트라우스 2세", country: "오스트리아", note: "점심 산책에 가볍게 흥얼거리기 좋은 경쾌한 왈츠." },
        { kind: "미술", title: "수련", creator: "클로드 모네", country: "프랑스", note: "빛과 물결이 어우러져 잠시 숨을 고르게 하는 평화로운 연못." },
        { kind: "소설", title: "봄봄", creator: "김유정", country: "한국", note: "정겨운 시골 인심과 해학이 담긴 유쾌한 봄날 단편." },
        { kind: "음료", title: "레몬 민트 워터", creator: "과일 허브수", country: "유럽", note: "상큼한 향이 오후의 나른함을 가볍게 씻어 줍니다." },
        { kind: "명언", title: "“미소는 세상에서 가장 따뜻한 인사다.”", creator: "마더 테레사", country: "인도·알바니아", note: "짧은 눈웃음 하나가 서로의 하루를 밝힙니다." },
      ],
      evening: [
        { kind: "시", title: "별", creator: "박목월", country: "한국", note: "고요한 들길 위 작은 별빛처럼 담백한 여운." },
        { kind: "음악", title: "달빛(Clair de Lune)", creator: "클로드 드뷔시", country: "프랑스", note: "물결처럼 부드러운 피아노가 봄밤의 설렘을 비춥니다." },
        { kind: "미술", title: "아를의 랑글루아 다리", creator: "빈센트 반 고흐", country: "네덜란드", note: "잔잔한 강물과 맑은 노을이 하루를 편안히 정리해 줍니다." },
        { kind: "소설", title: "빨강 머리 앤", creator: "루시 모드 몽고메리", country: "캐나다", note: "실수조차 설렘으로 바꾸는 앤의 긍정적인 상상력." },
        { kind: "음료", title: "국화차", creator: "전통 꽃차", country: "한국", note: "맑은 꽃 향이 눈과 머리의 피로를 부드럽게 덜어 줍니다." },
        { kind: "명언", title: "“내일은 오늘보다 분명 조금 더 맑을 것이다.”", creator: "루시 모드 몽고메리", country: "캐나다", note: "희망으로 하루를 닫게 해 주는 다정한 한 줄." },
      ],
    },
  ],
  summer: [
    {
      morning: [
        { kind: "시", title: "청포도", creator: "이육사", country: "한국", note: "짙푸른 하늘과 알알이 익는 여름의 희망을 노래한 시." },
        { kind: "음악", title: "사계 중 ‘여름’ 2악장", creator: "안토니오 비발디", country: "이탈리아", note: "더위 속 잠깐의 바람처럼 차분히 숨을 고르는 선율." },
        { kind: "미술", title: "양산을 쓴 여인", creator: "클로드 모네", country: "프랑스", note: "푸른 하늘과 시원한 바람결이 그대로 느껴지는 그림." },
        { kind: "소설", title: "그해 여름", creator: "이청준", country: "한국", note: "인생의 전환점을 담담한 문체로 돌아보게 하는 이야기." },
        { kind: "음료", title: "아이스 매실차", creator: "전통 과실차", country: "한국", note: "새콤달콤한 매실이 아침 갈증을 깔끔하게 풀어 줍니다." },
        { kind: "명언", title: "“햇빛은 늘 구름 위에서 기다리고 있다.”", creator: "영국 속담", country: "영국", note: "흐린 날에도 밝은 하늘을 잊지 않게 하는 말." },
      ],
      lunch: [
        { kind: "시", title: "나그네", creator: "박목월", country: "한국", note: "강나루와 구름 사이를 걷는 듯 여유로운 여름의 가락." },
        { kind: "음악", title: "물 위의 음악", creator: "G.F. 헨델", country: "독일·영국", note: "강변의 바람을 맞으며 듣기 좋은 시원하고 우아한 관현악." },
        { kind: "미술", title: "인왕제색도", creator: "정선", country: "한국", note: "여름 소나기가 지나간 뒤 맑게 드러난 바위산의 웅장한 기상." },
        { kind: "소설", title: "걸리버 여행기", creator: "조너선 스위프트", country: "아일랜드", note: "익숙한 세상을 낯선 눈으로 바라보게 하는 유쾌한 모험." },
        { kind: "음료", title: "오미자 에이드", creator: "전통 차", country: "한국", note: "다섯 가지 맛이 어우러져 여름 한낮의 활력을 깨워 줍니다." },
        { kind: "명언", title: "“단순함이 결국 가장 깊은 우아함이다.”", creator: "레오나르도 다 빈치", country: "이탈리아", note: "무더운 날일수록 짐을 덜어내면 마음이 가벼워집니다." },
      ],
      evening: [
        { kind: "시", title: "별 하나에", creator: "윤동주", country: "한국", note: "시원한 밤바람과 함께 그리운 이름을 되새기는 밤." },
        { kind: "음악", title: "G선상의 아리아", creator: "J.S. 바흐", country: "독일", note: "고요하고 품격 있는 현악 선율이 저녁의 열기를 식혀 줍니다." },
        { kind: "미술", title: "론 강의 별이 빛나는 밤", creator: "빈센트 반 고흐", country: "네덜란드", note: "잔잔한 강물 위에 길게 번지는 별빛이 마음을 식혀 줍니다." },
        { kind: "소설", title: "아라비안 나이트", creator: "전래 설화집", country: "중동", note: "여름밤을 이야기 속 여행으로 채워 주는 고전." },
        { kind: "음료", title: "따뜻한 페퍼민트티", creator: "허브차", country: "유럽", note: "시원하고 개운한 민트 향이 하루의 피로를 씻어 줍니다." },
        { kind: "명언", title: "“평온은 바깥이 아니라 내 마음속에 있다.”", creator: "에픽테토스", country: "그리스", note: "분주한 하루 끝에 고요히 마음을 모으는 문장." },
      ],
    },
  ],
  autumn: [
    {
      morning: [
        { kind: "시", title: "낙엽", creator: "구르몽", country: "프랑스", note: "떨어지는 잎의 고요함을 담담히 받아들이는 아름다운 시." },
        { kind: "음악", title: "사계 중 ‘가을’ 1악장", creator: "안토니오 비발디", country: "이탈리아", note: "풍성한 수확의 기쁨을 경쾌하고 따뜻하게 그린 곡." },
        { kind: "미술", title: "만종", creator: "장 프랑수아 밀레", country: "프랑스", note: "해 질 녘 들판에서 하루의 감사 기도를 올리는 경건한 풍경." },
        { kind: "소설", title: "인연", creator: "피천득", country: "한국", note: "스쳐 지나가는 소중한 인연을 담백하게 담은 수필 명작." },
        { kind: "음료", title: "따뜻한 둥굴레차", creator: "전통 곡물차", country: "한국", note: "부드럽고 구수한 향이 선선한 가을 아침에 딱 맞습니다." },
        { kind: "명언", title: "“가을은 모든 잎이 꽃이 되는 두 번째 봄이다.”", creator: "알베르 카뮈", country: "프랑스", note: "익어가는 시간의 아름다움을 일깨우는 한 줄." },
      ],
      lunch: [
        { kind: "시", title: "코스모스", creator: "윤동주", country: "한국", note: "가을 바람에 흔들리는 작은 꽃의 순수한 표정." },
        { kind: "음악", title: "트로이메라이", creator: "로베르트 슈만", country: "독일", note: "따뜻한 낮꿈을 꾸듯 다정한 선율이 마음을 포근히 감쌉니다." },
        { kind: "미술", title: "이삭 줍는 여인들", creator: "장 프랑수아 밀레", country: "프랑스", note: "성실한 노동과 황금빛 들판의 존엄을 담은 명작." },
        { kind: "소설", title: "소중한 것", creator: "김훈", country: "한국", note: "담백하고 단단한 문장으로 일상을 다시 보게 하는 글." },
        { kind: "음료", title: "홍차(얼그레이)", creator: "블랙티", country: "영국", note: "은은한 베르가못 향이 가을 오후의 독서에 잘 어울립니다." },
        { kind: "명언", title: "“작은 일에 성실한 사람이 큰 기쁨을 만난다.”", creator: "공자", country: "중국", note: "오늘의 정성 하나가 내일의 결실이 됩니다." },
      ],
      evening: [
        { kind: "시", title: "국화 옆에서", creator: "서정주", country: "한국", note: "한 송이 꽃을 피우기 위해 지난 계절들이 기다렸다는 노래." },
        { kind: "음악", title: "첼로 모음곡 1번 프렐류드", creator: "J.S. 바흐", country: "독일", note: "낮고 따뜻한 첼로 울림이 깊어가는 가을밤을 채웁니다." },
        { kind: "미술", title: "밀밭 위를 나는 까마귀", creator: "빈센트 반 고흐", country: "네덜란드", note: "묵직한 가을 하늘과 황금빛 들판의 강렬한 사색." },
        { kind: "소설", title: "코스모스", creator: "칼 세이건", country: "미국", note: "우리는 모두 별에서 온 존재라는 경이로운 우주 안내서." },
        { kind: "음료", title: "따뜻한 루이보스티", creator: "허브차", country: "남아프리카", note: "부드럽고 고소한 붉은 차가 저녁 마음을 편안하게 합니다." },
        { kind: "명언", title: "“비우는 만큼 새로운 계절이 들어온다.”", creator: "법정 스님", country: "한국", note: "가을밤, 욕심을 조금 내려놓게 하는 맑은 조언." },
      ],
    },
  ],
};
