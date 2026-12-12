'use client'

// Seconds measured from the beginning of the existing MP3, not the intro video.
// End times supplied as whole seconds are inclusive; next cue takes precedence.
const cues: ReadonlyArray<readonly [number, number, string, string]> = [
  [10, 12, '마지막 곡이 끝나고', '유지한'],
  [13, 18, '왼쪽 귀에서 인이어를 빼', '유지한'],
  [19, 21, '박수가 멀어지는 동안', '유지한'],
  [22, 23, '습관처럼 옆을 봤어', '유지한'],
  [24, 27, '하나 둘 셋에 인사하자', '유지한'],
  [29, 32, '처음에 내가 정한 거였지', '유지한'],
  [33, 35, '내가 둘까지 세면 꼭 누가', '유지한 · 이든'],
  [36, 41, '못 참고 먼저 고갤 숙였었어', '유지한'],
  [44, 45, '오늘은 셋을 세기 전에', '유지한 · 권준 · 이든'],
  [46, 48, '조금만 더 여기 서 있자', '유지한 · 권준 · 이든'],
  [49, 51, '조명이 꺼지고 나면', '유지한 · 권준 · 이든'],
  [51, 53, '어디를 봐야 할지 모르겠어', '유지한 · 권준 · 이든'],
  [54, 56, '아직 하고 싶은 말이 있어', '유지한 · 권준 · 이든'],
  [57, 58, '그날은 뭐가 그렇게 급했을까', '유지한 · 권준 · 이든'],
  [59, 61, '잘 들어가 그 말 한마디를', '유지한 · 권준 · 이든'],
  [62, 64, '이제 와서 몇 번이고 해', '유지한 · 권준 · 이든'],
  [84, 85, '대기실 거울, 우리의 사진은', '권준'],
  [86, 88, '테이프 한쪽이 들떠 있어', '권준'],
  [89, 90, '다시 붙이려 손을 뻗다가', '권준'],
  [91, 93, '그날의 내 얼굴을 봐', '권준'],
  [94, 95, '웃으라는 마음에 나만 늦어서', '권준'],
  [96, 97, '한 장만 더 찍자고 했지', '권준'],
  [98, 100, '그때 누가 내 어깨를 쳤어', '권준'],
  [101, 102, '그냥 이게 형 같아서 좋대', '유지한 · 권준'],
  [103, 105, '오늘은 셋을 세기 전에', '전원'],
  [106, 108, '조금만 더 여기 서 있자', '전원'],
  [109, 110, '조명이 꺼지고 나면', '전원'],
  [111, 112, '어디를 봐야 할지 모르겠어', '전원'],
  [113, 115, '아직 하고 싶은 말이 있어', '전원'],
  [116, 117, '그날은 뭐가 그렇게 급했을까', '전원'],
  [118, 120, '잘 들어가 그 말 한마디를', '전원'],
  [120, 122, '이제 와서 몇 번이고 해', '전원'],
  [123, 125, '오늘은 셋을 세기 전에', '유지한 · 권준'],
  [126, 127, '조금만 더 여기 서 있자', '유지한 · 권준'],
  [128, 129, '조명이 꺼지고 나면', '유지한 · 권준'],
  [130, 132, '어디를 봐야 할지 모르겠어', '유지한 · 권준'],
  [133, 135, '아직 하고 싶은 말이 있어', '유지한 · 권준'],
  [136, 137, '그날은 뭐가 그렇게 급했을까', '유지한 · 권준'],
  [138, 140, '잘 들어가 그 말 한마디를', '유지한 · 권준'],
  [141, 146, '이제 와서 몇 번이고 해', '유지한 · 권준'],
  [147, 151, '아직 하고 싶은 말이 있어', '유지한'],
  [152, 157, '잘 들어가', '이든'],
  [158, 160, '안녕', '이든'],
]

export function EndingLyrics({ time, active = true }: { time: number; active?: boolean }) {
  const index = active && Number.isFinite(time)
    ? cues.findIndex(([start, end], i) => time >= start && time < Math.min(end + 1, cues[i + 1]?.[0] ?? Infinity))
    : -1
  const cue = cues[index]
  return (
    <div className="fou-lyrics" aria-label="엔딩곡 가사" aria-hidden={!cue}>
      <style>{`
        .fou-lyrics { display: none; }
        @media (min-width: 701px) and (hover: hover) and (pointer: fine) {
          .fou-lyrics { display: block; flex: 0 0 auto; min-height: 100px; margin-top: clamp(18px, 5vh, 64px); padding: 0 0 8px; pointer-events: none; }
          .fou-lyrics__content { opacity: 1; transition: opacity .25s ease; }
          .fou-lyrics[aria-hidden='true'] .fou-lyrics__content { opacity: 0; }
          .fou-lyrics__label { color: #a69aa4; font-size: 10px; font-weight: 500; letter-spacing: .08em; margin: 0 0 9px; }
          .fou-lyrics__line { color: #f4eff0; font-size: clamp(17px, 1.65vw, 24px); font-weight: 400; line-height: 1.55; margin: 0; overflow-wrap: anywhere; animation: fou-lyric-in .3s ease both; }
          .fou-lyrics__singer { color: #d8b6c8; font-size: 11px; margin: 6px 0 0; }
          .is-final .fou-lyrics, .phase-transition .fou-lyrics { visibility: hidden; }
        }
        @media (prefers-reduced-motion: reduce) { .fou-lyrics__line { animation: none; } .fou-lyrics__content { transition: none; } }
        @keyframes fou-lyric-in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <div className="fou-lyrics__content">
        <p className="fou-lyrics__label">♪ 셋을 세기 전에</p>
        <p key={index} className="fou-lyrics__line">{cue?.[2] ?? '\u00a0'}</p>
        <p className="fou-lyrics__singer">{cue?.[3] ?? '\u00a0'}</p>
      </div>
    </div>
  )
}
