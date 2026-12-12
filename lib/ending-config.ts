export type EndingPost = {
  id: string
  author: string
  accountType: '공식 계정' | '개인 계정'
  text: string
  image: string | null
  alt: string
  avatar?: string
  comments: { author: string; text: string }[]
  revealAt: number
  deleteAt: number
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
const root = `${basePath}/ending`
const junVerseAt = 84.4

export const endingConfig = {
  bandReference: `${root}/band-reference.png`,
  introPoster: `${root}/intro-poster.jpg`,
  playbackVideo: `${root}/ending-playback.mp4`,
  pixelBand: `${root}/dot-band.gif`,
  pixelBandStill: `${root}/dot-band-still.png`,
  pixelJunVocal: `${root}/kwonjun_vocal_84_103.gif`,
  pixelSolo: `${root}/dot-guitar-solo.gif`,
  pixelSoloStill: `${root}/dot-guitar-solo-still.png`,
  endingCuts: [
    { at: 178.3, src: `${basePath}/images/ending-sns/08_ending_solar.webp`, alt: 'SOLAR 네 멤버의 흑백 엔딩 이미지' },
    { at: 179.7, src: `${basePath}/images/ending-sns/09_ending_lumen.webp`, alt: 'LUMEN 세 멤버의 흑백 엔딩 이미지' },
    { at: 181.1, src: `${basePath}/images/ending-sns/10_ending_sejun_liv.webp`, alt: '한세준과 리브의 마지막 엔딩 이미지' },
  ],
  accountColors: {
    lumen: '#A99BCB',
    solar: '#D6BD92',
    member: '#B9A5AE',
    focus: '#d8b6c8',
  },
  timing: {
    // The soundtrack begins after the opening frames in ending-playback.mp4.
    introDuration: 3.133,
    introTransitionDuration: 0.7,
    soloStartAt: 164,
    junVocalStartAt: 84,
    junVocalEndAt: 103,
    bandCutDuration: 1.6,
    junVerseAt,
    solarMemberDelay: 4.96,
    deletionNotice: 1.8,
    collapseDuration: 1,
    finalPhotoAt: 180.5,
    finalMessageDelay: 0.4,
    finalHoldAfterSong: 2,
    fadeDuration: 1.5,
    titleDuration: 3,
  },
  credits: [
    { at: 0, role: 'CREATIVE DIRECTION', name: '총괄 기획 · 디렉팅', author: '어른 상어' },
    { at: 12, role: 'STORY & CHARACTERS', name: '세계관 · 캐릭터 설정', author: '어른 상어' },
    { at: 36, role: 'VISUAL DIRECTION', name: '일러스트 · 비주얼 연출', author: '어른 상어' },
    { at: 63, role: 'WEB DEVELOPMENT', name: '웹 연출 · 구현', author: '어른 상어' },
    { at: 92, role: 'MUSIC PRODUCTION', name: '작사 · 음악 제작', author: '어른 상어' },
    { at: 127, role: 'SPECIAL THANKS', name: '함께해 주신 모든 분께' },
    { at: 164, role: 'CREATED & DIRECTED BY', name: '어른 상어' },
  ],
  posts: [
    { id: '01', author: 'LUMEN', accountType: '공식 계정', text: '프로젝트가 시작되었습니다! 많은 관심 부탁드립니다.', image: `${basePath}/images/ending-sns/01_lumen_activity.webp`, alt: 'LUMEN 프로젝트 시작 이미지', comments: [], revealAt: 0, deleteAt: 13 },
    { id: '02', author: 'SOLAR', accountType: '공식 계정', text: 'SOLAR도 함께합니다. 앞으로 잘 부탁드립니다!', image: `${basePath}/images/ending-sns/02_solar_activity.webp`, alt: 'SOLAR 프로젝트 시작 이미지', comments: [], revealAt: 0, deleteAt: 27 },
    { id: '03', author: '이든', accountType: '개인 계정', text: '아, 여러분! 그거 알아요? 우리 막내가 민초를 싫어한대요!', image: null, alt: '', comments: [{ author: '리브', text: '그걸 왜 먹어.' }], revealAt: 15.8, deleteAt: 40 },
    { id: '04', author: '미아', accountType: '개인 계정', text: '린 언니는 고양이를 좋아한대요! 귀엽지 않아요?', image: null, alt: '', comments: [{ author: '린', text: '아니거든? …약간은.' }], revealAt: 29.8, deleteAt: 55 },
    { id: '05', author: 'FOCUS ON YOU', accountType: '공식 계정', text: '첫 리허설을 마쳤습니다.', image: `${basePath}/images/ending-sns/03_first_rehearsal.webp`, alt: '첫 리허설 이미지', comments: [], revealAt: 42.8, deleteAt: junVerseAt - 2.8 },
    { id: '06', author: 'LUMEN', accountType: '공식 계정', text: '오늘의 멤버 이미지 📸', image: `${basePath}/images/ending-sns/04_lumen_backstage.webp`, alt: 'LUMEN 대기실 이미지', comments: [{ author: '이든', text: '좀 웃어봐요, 형.' }, { author: '리브', text: '저 정도면 뭐.' }], revealAt: junVerseAt, deleteAt: 108 },
    { id: '07', author: 'SOLAR', accountType: '공식 계정', text: '오늘의 멤버 이미지 📸', image: `${basePath}/images/ending-sns/05_solar_backstage.webp`, alt: 'SOLAR 대기실 이미지', comments: [{ author: '린', text: '…조금 이상한가?' }, { author: '소라', text: '아니! 너무 예쁜데?' }], revealAt: junVerseAt + 4.96, deleteAt: 123 },
    { id: '08', author: '리브', accountType: '개인 계정', text: '나중에 밴드도 해보고 싶어서 연습 중.', image: null, alt: '', comments: [{ author: '유지한', text: '막내, 딴짓하면 형한테 이른다?ㅋㅋ' }, { author: '리브', text: '아, 간다고!' }], revealAt: 110.8, deleteAt: 137 },
    { id: '09', author: '나비', accountType: '개인 계정', text: '술 마시는 중~ 역시 술은 집에서!', image: null, alt: '', comments: [{ author: '린', text: '술 마시는 거 올리지 말라 했지.' }, { author: '나비', text: '아, 여긴 개인 계정이라고!' }], revealAt: 125.8, deleteAt: 151 },
    { id: '10', author: 'FOCUS ON YOU', accountType: '공식 계정', text: '무대에서 만나요.', image: `${basePath}/images/ending-sns/06_stage_preparation.webp`, alt: '무대 이미지', comments: [], revealAt: 139.8, deleteAt: 161 },
    { id: '11', author: 'FOCUS ON YOU', accountType: '공식 계정', text: '마지막 무대까지 함께해 주셔서 감사합니다.', image: `${basePath}/images/ending-sns/07_stage_thankyou.webp`, alt: '마지막 무대 이미지', comments: [], revealAt: 153.8, deleteAt: 175.5 },
    { id: '12', author: 'FOCUS ON YOU', accountType: '공식 계정', text: '수고하셨습니다!', image: `${root}/all-eight.webp`, alt: 'LUMEN과 SOLAR 여덟 멤버의 단체 사진', comments: [], revealAt: 180.5, deleteAt: Infinity },
  ] satisfies EndingPost[],
}

export function endingSongTime(time: number) {
  return Math.max(0, time - endingConfig.timing.introDuration)
}
