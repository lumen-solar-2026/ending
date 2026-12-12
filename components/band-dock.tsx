'use client'

import { useEffect, useState, type RefObject } from 'react'
import { endingConfig, endingSongTime } from '@/lib/ending-config'

function performanceAt(time: number) {
  const { soloStartAt, junVocalStartAt, junVocalEndAt } = endingConfig.timing
  return time >= soloStartAt ? 'solo' : time >= junVocalStartAt && time < junVocalEndAt ? 'vocal' : 'band'
}

export function BandDock({ mediaRef, isFinal }: { mediaRef: RefObject<HTMLVideoElement | null>; isFinal: boolean }) {
  const [performance, setPerformance] = useState(() => performanceAt(endingSongTime(mediaRef.current?.currentTime ?? 0)))
  const [soloLoaded, setSoloLoaded] = useState(false)
  const [vocalLoaded, setVocalLoaded] = useState(false)
  const [bandFailed, setBandFailed] = useState(false)
  const [soloFailed, setSoloFailed] = useState(false)
  const [vocalFailed, setVocalFailed] = useState(false)

  useEffect(() => {
    const media = mediaRef.current
    if (!media) return
    let frame = 0
    let current = performanceAt(endingSongTime(media.currentTime))
    setPerformance(current)
    const update = () => {
      const next = performanceAt(endingSongTime(media.currentTime))
      if (next !== current) { current = next; setPerformance(next) }
    }
    const tick = () => { update(); if (!media.paused && !media.ended) frame = requestAnimationFrame(tick) }
    const play = () => { cancelAnimationFrame(frame); tick() }
    media.addEventListener('play', play)
    media.addEventListener('seeked', update)
    media.addEventListener('timeupdate', update)
    if (!media.paused) play()
    return () => { cancelAnimationFrame(frame); media.removeEventListener('play', play); media.removeEventListener('seeked', update); media.removeEventListener('timeupdate', update) }
  }, [mediaRef])

  const showSolo = performance === 'solo' && soloLoaded && !soloFailed
  const showVocal = performance === 'vocal' && vocalLoaded && !vocalFailed
  const showBand = !showSolo && !showVocal
  const failed = performance === 'solo' ? soloFailed : performance === 'vocal' ? vocalFailed : bandFailed
  const failedImage = performance === 'solo' ? endingConfig.pixelSolo : performance === 'vocal' ? endingConfig.pixelJunVocal : endingConfig.pixelBand
  return <div className={`band-dock${isFinal ? ' band-dock-fade' : ''}`} aria-hidden={isFinal}>
    {failed && <p role="alert">도트 밴드 이미지를 불러오지 못했습니다. ({failedImage})</p>}
    <div className="band-images" hidden={failed} style={{ position: 'relative' }}>
      <picture className={showBand ? 'is-active' : ''} aria-hidden={!showBand}>
        <source srcSet={endingConfig.pixelBandStill} media="(prefers-reduced-motion: reduce)" />
        <img src={endingConfig.pixelBand} alt={showBand ? '권준, 유지한, 이든, 소라, 세준의 도트 밴드 연주' : ''} onError={() => setBandFailed(true)} />
      </picture>
      <picture className={showSolo ? 'is-active' : ''} aria-hidden={!showSolo}>
        <source srcSet={endingConfig.pixelSoloStill} media="(prefers-reduced-motion: reduce)" />
        <img src={endingConfig.pixelSolo} alt={showSolo ? '기타 솔로를 연주하는 도트 밴드' : ''} onLoad={() => setSoloLoaded(true)} onError={() => setSoloFailed(true)} />
      </picture>
      <picture className={showVocal ? 'is-active' : ''} aria-hidden={!showVocal} style={{ position: 'absolute', inset: 0 }}>
        <img src={endingConfig.pixelJunVocal} alt={showVocal ? '권준이 노래하는 도트 밴드' : ''} style={{ height: '100%', objectFit: 'fill' }} onLoad={() => setVocalLoaded(true)} onError={() => setVocalFailed(true)} />
      </picture>
    </div>
  </div>
}
