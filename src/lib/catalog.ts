export type ContentType = 'movie' | 'drama' | 'anime' | 'variety' | 'etc';

export type Region = {
  id: string;
  country: string;
  name: string;
  label: string;
};

export type Content = {
  id: string;
  title: string;
  year: number | null;
  aliases: string[];
  type: ContentType;
};

export type PlacePhoto = { url: string };
export type PlaceTransit = { kind: 'airport' | 'subway' | 'station' | 'other'; name: string; distanceM: number | null };
export type PlaceVideo = { label: string; url: string; thumbnail: string };

export type Place = {
  id: string;
  name: string;
  nameLocal: string;
  regionId: string;
  address: string;
  lat: number | null;
  lng: number | null;
  googlePlaceId: string;
  contentIds: string[];
  featuredContentId: string | null;
  hashtags: string[];
  nearbyName: string;
  nearbyDistanceM: number | null;
  status: 'active' | 'closed';
  photos: PlacePhoto[];
  transit: PlaceTransit[];
  videos: PlaceVideo[];
};

export type OperatorCourseStop = { placeId: string; day: number; order: number };

export type OperatorStopNote = {
  rating: number;
  description: string;
  tips: string[];
  photos: string[];
};

export type OperatorCourse = {
  id: string;
  title: string;
  subtitle: string;
  intro: string;
  author: string;
  contentId: string | null;
  published: boolean;
  featured: boolean;
  dayCount: number;
  cover: string;
  links: string[];
  stops: OperatorCourseStop[];
  places: Place[];
  entries: Record<string, OperatorStopNote>;
  updatedAt: string;
};

export type HomeMagazineCard = {
  image: string;
  url: string;
};

export type HomeContent = {
  heroPhotos: string[];
  magazineProfileUrl: string;
  magazineCards: HomeMagazineCard[];
};

export type OperatorProfile = {
  nickname: string;
  photo: string;
};

export type Catalog = {
  regions: Region[];
  contents: Content[];
  places: Place[];
  courses: OperatorCourse[];
  home: HomeContent;
  profile?: OperatorProfile;
};

export const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: 'drama', label: '드라마' },
  { value: 'movie', label: '영화' },
  { value: 'anime', label: '애니메이션' },
  { value: 'variety', label: '예능' },
  { value: 'etc', label: '기타' },
];

export const TRANSIT_KINDS: { value: PlaceTransit['kind']; label: string }[] = [
  { value: 'airport', label: '공항' },
  { value: 'subway', label: '지하철역' },
  { value: 'station', label: '기차역' },
  { value: 'other', label: '기타' },
];

function photo(seed: string): PlacePhoto {
  return { url: `https://picsum.photos/seed/${seed}/800/600` };
}

export const defaultCatalog: Catalog = {
  regions: [
    { id: 'gangneung', country: '한국', name: '강릉', label: '강원 강릉' },
    { id: 'jongno', country: '한국', name: '종로', label: '서울 종로' },
    { id: 'yongsan', country: '한국', name: '용산', label: '서울 용산' },
    { id: 'suwon', country: '한국', name: '수원', label: '경기 수원' },
    { id: 'jeonju', country: '한국', name: '전주', label: '전북 전주' },
    { id: 'quebec', country: '캐나다', name: '퀘벡', label: '캐나다 퀘벡' },
  ],
  contents: [
    { id: 'goblin', title: '도깨비', year: 2016, aliases: ['쓸쓸하고 찬란하神-도깨비', 'Guardian'], type: 'drama' },
    { id: 'coffee-prince', title: '커피프린스 1호점', year: 2007, aliases: ['Coffee Prince'], type: 'drama' },
    { id: 'our-beloved-summer', title: '그해 우리는', year: 2021, aliases: ['Our Beloved Summer'], type: 'drama' },
    { id: 'twenty-five-twenty-one', title: '스물다섯 스물하나', year: 2022, aliases: ['Twenty-Five Twenty-One'], type: 'drama' },
    { id: 'my-love-from-the-star', title: '별에서 온 그대', year: 2013, aliases: ['My Love from the Star'], type: 'drama' },
    { id: 'itaewon-class', title: '이태원 클라쓰', year: 2020, aliases: ['Itaewon Class'], type: 'drama' },
  ],
  places: [
    {
      id: 'dokkaebi',
      name: '도깨비 방파제',
      nameLocal: '',
      regionId: 'gangneung',
      address: '강원 강릉시 주문진읍 교항리 81-151',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['goblin'],
      featuredContentId: 'goblin',
      hashtags: ['강릉여행', '도깨비', '성지순례'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('dokkaebi-breakwater'), photo('dokkaebi-breakwater-2')],
      transit: [],
      videos: [],
    },
    {
      id: 'youngpoong',
      name: '영풍문고 종각종로본점',
      nameLocal: '',
      regionId: 'jongno',
      address: '서울 종로',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['coffee-prince'],
      featuredContentId: 'coffee-prince',
      hashtags: ['종로', '커피프린스1호점'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('youngpoong'), photo('youngpoong-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'frontenac',
      name: '샤또 프롱트낙 호텔',
      nameLocal: 'Fairmont Le Château Frontenac',
      regionId: 'quebec',
      address: '캐나다 퀘벡',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['goblin'],
      featuredContentId: 'goblin',
      hashtags: ['퀘벡', '도깨비'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('frontenac'), photo('frontenac-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'petit-champlain',
      name: '쁘띠 셩쁠랑 거리',
      nameLocal: 'Rue du Petit-Champlain',
      regionId: 'quebec',
      address: '캐나다 퀘벡',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['goblin'],
      featuredContentId: 'goblin',
      hashtags: ['퀘벡', '도깨비'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('petit-champlain'), photo('petit-champlain-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'dokkaebi-stairs',
      name: '도깨비 계단',
      nameLocal: '',
      regionId: 'quebec',
      address: '캐나다 퀘벡',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['goblin'],
      featuredContentId: 'goblin',
      hashtags: ['퀘벡', '도깨비'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('dokkaebi-stairs'), photo('dokkaebi-stairs-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'dokkaebi-fountain',
      name: '도깨비 분수',
      nameLocal: '',
      regionId: 'quebec',
      address: '캐나다 퀘벡',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['goblin'],
      featuredContentId: 'goblin',
      hashtags: ['퀘벡', '도깨비'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('dokkaebi-fountain'), photo('dokkaebi-fountain-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'yeonsu',
      name: '국연수의 집',
      nameLocal: '',
      regionId: 'suwon',
      address: '경기 수원시 영통구 57로 67',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['our-beloved-summer'],
      featuredContentId: 'our-beloved-summer',
      hashtags: ['수원', '그해우리는'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('yeonsu-house'), photo('yeonsu-house-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'suwon-palace',
      name: '수원 화성행궁',
      nameLocal: '',
      regionId: 'suwon',
      address: '경기 수원시 팔달구 정조로 825',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['our-beloved-summer'],
      featuredContentId: 'our-beloved-summer',
      hashtags: ['수원', '그해우리는'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('suwon-palace'), photo('suwon-palace-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'jeonju-hanok',
      name: '전주 한옥마을',
      nameLocal: '',
      regionId: 'jeonju',
      address: '전북 전주시',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['twenty-five-twenty-one'],
      featuredContentId: 'twenty-five-twenty-one',
      hashtags: ['전주', '스물다섯스물하나'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('jeonju-hanok'), photo('jeonju-hanok-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'namsan-tower',
      name: '남산서울타워',
      nameLocal: 'N Seoul Tower',
      regionId: 'yongsan',
      address: '서울 용산구 남산공원길 105',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['my-love-from-the-star'],
      featuredContentId: 'my-love-from-the-star',
      hashtags: ['남산', '별에서온그대'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('namsan-tower'), photo('namsan-tower-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'ikseon-alley',
      name: '익선동 골목',
      nameLocal: '',
      regionId: 'jongno',
      address: '서울 종로구 익선동',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: ['itaewon-class'],
      featuredContentId: 'itaewon-class',
      hashtags: ['익선동', '이태원클라쓰'],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('ikseon-alley'), photo('ikseon-alley-place')],
      transit: [],
      videos: [],
    },
    {
      id: 'flash',
      name: '플래시',
      nameLocal: '',
      regionId: 'yongsan',
      address: '서울 용산',
      lat: null,
      lng: null,
      googlePlaceId: '',
      contentIds: [],
      featuredContentId: null,
      hashtags: [],
      nearbyName: '',
      nearbyDistanceM: null,
      status: 'active',
      photos: [photo('flash-place'), photo('flash-place-2')],
      transit: [],
      videos: [],
    },
  ],
  courses: [],
  home: { heroPhotos: [], magazineProfileUrl: '', magazineCards: [] },
  profile: { nickname: '', photo: '' },
};

export function emptyOperatorCourse(): OperatorCourse {
  return {
    id: '',
    title: '',
    subtitle: '',
    intro: '',
    author: '콘팟',
    contentId: null,
    published: false,
    featured: false,
    dayCount: 1,
    cover: '',
    links: [],
    stops: [],
    places: [],
    entries: {},
    updatedAt: '',
  };
}

export function emptyStopNote(): OperatorStopNote {
  return { rating: 0, description: '', tips: [], photos: [] };
}

export function emptyPlace(): Place {
  return {
    id: '',
    name: '',
    nameLocal: '',
    regionId: '',
    address: '',
    lat: null,
    lng: null,
    googlePlaceId: '',
    contentIds: [],
    featuredContentId: null,
    hashtags: [],
    nearbyName: '',
    nearbyDistanceM: null,
    status: 'active',
    photos: [],
    transit: [],
    videos: [],
  };
}
