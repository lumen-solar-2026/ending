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
  const valid = active && Number.isFinite(time)
  const exact = valid ? cues.findIndex(([start, end], i) => time >= start && time < Math.min(end + 1, cues[i + 1]?.[0] ?? Infinity)) : -1
  // Keep the last line during brief breaths; hide during longer instrumental breaks.
  const previous = valid ? cues.reduce((last, [start], i) => time >= start ? i : last, -1) : -1
  const next = cues[previous + 1]
  const bridging = previous >= 0 && next && next[0] - (cues[previous][1] + 1) <= 3 && time < next[0]
  const preview = valid && exact < 0 && !bridging && next && next[0] - time <= 2 && next[0] > time
  const index = exact >= 0 ? exact : bridging ? previous : preview ? previous + 1 : -1
  const cue = cues[index]
  const visible = Boolean(cue)
  return (
    <div className="fou-lyrics" aria-label="엔딩곡 가사" aria-hidden={!visible}>
      <style>{`
        .fou-lyrics { display: none; }
        @media (min-width: 701px) and (hover: hover) and (pointer: fine) {
          .fou-lyrics { --lyric-row: clamp(24px, 3.5vh, 36px); --lyric-window: 5; display: block; flex: 0 0 auto; min-width: 0; margin-top: clamp(12px, 3vh, 32px); padding-bottom: 4px; pointer-events: none; }
          .fou-lyrics__content { opacity: 1; transition: opacity .25s ease; }
          .fou-lyrics[aria-hidden='true'] .fou-lyrics__content { opacity: 0; }
          .fou-lyrics__label { color: #a69aa4; font-size: 10px; font-weight: 500; letter-spacing: .08em; margin: 0 0 5px; }
          .fou-lyrics__viewport { position: relative; overflow: hidden; height: calc(var(--lyric-row) * var(--lyric-window)); mask-image: linear-gradient(to bottom, transparent, black 13%, black 87%, transparent); }
          .fou-lyrics__track { position: absolute; inset: 0 0 auto; top: 50%; transform: translateY(calc(var(--lyric-row) * var(--lyric-offset))); transition: transform .42s cubic-bezier(.22,.7,.25,1); will-change: transform; }
          .fou-lyrics__line { display: flex; align-items: center; height: var(--lyric-row); white-space: nowrap; overflow: hidden; font-size: clamp(12px, 1.15vw, 16px); line-height: 1.25; color: #a69aa4; opacity: .48; font-weight: 400; letter-spacing: -.025em; margin: 0; transition: color .28s ease, opacity .28s ease, font-size .28s ease; }
          .fou-lyrics__line[data-distance="1"] { opacity: .78; }
          .fou-lyrics__line[data-current="true"] { color: #f4eff0; opacity: 1; font-size: clamp(15px, 1.65vw, 23px); font-weight: 500; }
          .fou-lyrics__line[data-preview="true"] { color: #d8b6c8; opacity: .7; }
          .fou-lyrics__singer { color: #d8b6c8; font-size: 11px; line-height: 1.3; min-height: 15px; margin: 4px 0 0; }
          .is-final .fou-lyrics, .phase-transition .fou-lyrics { visibility: hidden; }
        }
        @media (min-width: 701px) and (max-height: 850px) {
          .fou-lyrics { --lyric-window: 3; margin-top: 12px; }
        }
        @media (min-width: 701px) and (max-height: 660px) {
          .fou-lyrics { --lyric-row: 23px; margin-top: 6px; }
          .fou-lyrics__label { margin-bottom: 2px; }
          .fou-lyrics__line[data-current="true"] { font-size: 16px; }
        }
        @media (prefers-reduced-motion: reduce) { .fou-lyrics__track, .fou-lyrics__line, .fou-lyrics__content { transition: none; } }
      `}</style>
      <div className="fou-lyrics__content">
        <p className="fou-lyrics__label">♪ 셋을 세기 전에</p>
        <div className="fou-lyrics__viewport">
          <div className="fou-lyrics__track" style={{ '--lyric-offset': -(Math.max(0, index) + 0.5) } as import('react').CSSProperties}>
            {cues.map((line, i) => (
              <p key={line[0]} className="fou-lyrics__line" data-distance={Math.abs(i - index)} data-current={i === index && !preview} data-preview={i === index && !!preview} aria-hidden={i !== index}>{line[2]}</p>
            ))}
          </div>
        </div>
        <p className="fou-lyrics__singer">{cue?.[3] ?? '\u00a0'}</p>
      </div>
    </div>
  )
}
