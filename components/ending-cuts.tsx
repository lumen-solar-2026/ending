'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { endingConfig, endingSongTime } from '@/lib/ending-config'

const crossfadeDuration = 0.5

export function EndingCuts({ mediaRef, time }: { mediaRef: RefObject<HTMLVideoElement | null>; time: number }) {
  const imageRef = useRef<HTMLDivElement>(null)
  const cuts = endingConfig.endingCuts
  const index = Math.max(0, cuts.findLastIndex(cut => time >= cut.at))
  const current = cuts[index]
  const fading = index > 0 && time < current.at + crossfadeDuration

  useEffect(() => {
    if (!fading) return
    const media = mediaRef.current
    const image = imageRef.current
    if (!media || !image) return
    let frame = 0
    const update = () => {
      image.style.opacity = String(Math.max(0, Math.min(1, (endingSongTime(media.currentTime) - current.at) / crossfadeDuration)))
    }
    const tick = () => {
      update()
      if (!media.paused && !media.ended && endingSongTime(media.currentTime) < current.at + crossfadeDuration) frame = requestAnimationFrame(tick)
    }
    const play = () => { cancelAnimationFrame(frame); tick() }
    media.addEventListener('play', play)
    media.addEventListener('pause', update)
    media.addEventListener('seeked', update)
    tick()
    return () => {
      cancelAnimationFrame(frame)
      media.removeEventListener('play', play)
      media.removeEventListener('pause', update)
      media.removeEventListener('seeked', update)
    }
  }, [mediaRef, current.at, fading])

  return <section className="final-scene" aria-label="엔딩 이미지">
    <div className="ending-cuts">
      {fading && <div className="ending-print" aria-hidden="true"><img src={cuts[index - 1].src} alt="" /></div>}
      <div key={current.src} className="ending-print" ref={imageRef} style={{ opacity: fading ? Math.max(0, Math.min(1, (time - current.at) / crossfadeDuration)) : 1 }}><img src={current.src} alt={current.alt} /></div>
    </div>
  </section>
}
