'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { endingConfig, endingSongTime } from '@/lib/ending-config'
import { EndingFeed } from './ending-feed'
import { EndingCuts } from './ending-cuts'
import { BandDock } from './band-dock'
import { EndingLyrics } from './ending-lyrics'

type Phase = 'ready' | 'intro' | 'transition' | 'playing' | 'finalPhoto' | 'fadingOut' | 'finished'

const { timing, endingCuts } = endingConfig
const firstCut = endingCuts[0].at
const lastCut = endingCuts[endingCuts.length - 1].at

function timelineKey(time: number) {
  return `${Math.floor(time)}:${endingCuts.findLastIndex(cut => time >= cut.at)}:${endingCuts.some(cut => time >= cut.at && time < cut.at + 0.5)}`
}

export function EndingExperience({ autoStart = false, onComplete }: { autoStart?: boolean; onComplete?: () => void }) {
  const mainRef = useRef<HTMLElement>(null)
  const mediaRef = useRef<HTMLVideoElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const hasPlayed = useRef(false)
  const attempt = useRef(0)
  const endingStarted = useRef(false)
  const phaseRef = useRef<Phase>('ready')
  const [phase, setPhaseState] = useState<Phase>('ready')
  const setPhase = useCallback((next: Phase) => {
    if (phaseRef.current === next) return
    phaseRef.current = next
    setPhaseState(next)
  }, [])
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(182.52)
  const [playing, setPlaying] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [mediaError, setMediaError] = useState('')

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])
  useEffect(() => () => { ++attempt.current; clearTimers() }, [clearTimers])

  const playMedia = useCallback(() => {
    const media = mediaRef.current
    if (!media) return
    const token = ++attempt.current
    setMediaError('')
    void media.play().catch(error => {
      if (token !== attempt.current) return
      setPlaying(false)
      setMediaError(error.name === 'NotAllowedError'
        ? '아래 버튼을 눌러 엔딩을 재생해 주세요.'
        : '엔딩을 재생하지 못했습니다. 다시 재생해 주세요.')
    })
  }, [])

  const start = useCallback(() => {
    const media = mediaRef.current
    if (!media) return
    clearTimers()
    endingStarted.current = false
    hasPlayed.current = false
    setTime(0)
    setPlaying(false)
    setControlsOpen(false)
    mainRef.current?.style.setProperty('--intro-progress', '0')
    setPhase('intro')
    if (media.error) media.load()
    if (media.currentTime > 0) media.currentTime = 0
    // Keep the intro and song on the same inline player and start it in the tap handler.
    playMedia()
  }, [clearTimers, playMedia, setPhase])

  useEffect(() => { if (autoStart) start() }, [autoStart, start])

  useEffect(() => {
    if (phase !== 'playing') return
    for (const cut of endingCuts) {
      const image = new Image()
      image.src = cut.src
    }
  }, [phase])

  const syncTime = useCallback((media: HTMLVideoElement, force = false) => {
    if (!hasPlayed.current || endingStarted.current || !Number.isFinite(media.currentTime)) return
    if (media.currentTime < timing.introDuration) {
      const remaining = timing.introDuration - media.currentTime
      const progress = Math.max(0, 1 - remaining / timing.introTransitionDuration)
      mainRef.current?.style.setProperty('--intro-progress', String(progress))
      setPhase(progress > 0 ? 'transition' : 'intro')
      return
    }
    const next = endingSongTime(media.currentTime)
    setPhase(next >= lastCut ? 'finalPhoto' : 'playing')
    setTime(previous => force || timelineKey(previous) !== timelineKey(next) ? next : previous)
  }, [setPhase])

  useEffect(() => {
    if (phase !== 'intro' && phase !== 'transition') return
    const media = mediaRef.current
    if (!media) return
    let frame = 0
    const update = () => {
      syncTime(media)
      if (media.currentTime < timing.introDuration && !media.ended) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [phase, syncTime])

  const handleEnded = () => {
    const media = mediaRef.current
    if (!media || !media.ended || !hasPlayed.current || endingStarted.current) return
    setPlaying(false)
    const songTime = endingSongTime(media.currentTime)
    if (!Number.isFinite(media.duration) || songTime < lastCut + 0.5 || media.currentTime < media.duration - 0.25) {
      setMediaError('엔딩이 끝까지 재생되지 않았습니다. 다시 재생해 주세요.')
      return
    }
    endingStarted.current = true
    setControlsOpen(false)
    setTime(songTime)
    setPhase('finalPhoto')
    timers.current.push(setTimeout(() => {
      setPhase('fadingOut')
      timers.current.push(setTimeout(() => {
        setPhase('finished')
        onComplete?.()
      }, timing.fadeDuration * 1000))
    }, timing.finalHoldAfterSong * 1000))
  }

  const seek = (target: number, play = false) => {
    const media = mediaRef.current
    if (!media || !hasPlayed.current || endingStarted.current || !Number.isFinite(media.duration)) return
    media.currentTime = timing.introDuration + Math.min(Math.max(target, 0), duration)
    syncTime(media, true)
    if (play) playMedia()
  }

  const togglePlay = () => {
    const media = mediaRef.current
    if (!media) return
    if (media.paused) playMedia()
    else media.pause()
  }

  const credit = [...endingConfig.credits].reverse().find(item => time >= item.at) ?? endingConfig.credits[0]
  const isFinal = (time >= firstCut && (phase === 'playing' || phase === 'finalPhoto')) || phase === 'fadingOut' || phase === 'finished'
  const visualPhase = phase === 'playing' || phase === 'finalPhoto' ? 'credits' : phase
  const formatTime = (value: number) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`

  useEffect(() => { if (isFinal) setControlsOpen(false) }, [isFinal])

  return <main ref={mainRef} className={`ending-page phase-${visualPhase}${isFinal ? ' is-final' : ''}`} data-ending-state={phase}>
    <link rel="preload" as="image" href={endingConfig.pixelSolo} />
    <link rel="preload" as="image" href={endingConfig.pixelJunVocal} />
    <video ref={mediaRef} className="intro-video" src={endingConfig.playbackVideo} poster={endingConfig.introPoster} playsInline preload="metadata"
      onLoadedMetadata={e => { if (Number.isFinite(e.currentTarget.duration)) setDuration(endingSongTime(e.currentTarget.duration)) }}
      onPlaying={e => { hasPlayed.current = true; setPlaying(true); setMediaError(''); syncTime(e.currentTarget, true) }}
      onTimeUpdate={e => syncTime(e.currentTarget)}
      onSeeked={e => syncTime(e.currentTarget, true)}
      onPause={() => setPlaying(false)}
      onEnded={handleEnded}
      onError={() => { setPlaying(false); setMediaError('엔딩 영상을 불러오지 못했습니다. 다시 재생해 주세요.') }}
      aria-hidden="true" />
    <div className="ambient-layer" aria-hidden="true" />
    <header className="site-header" inert={isFinal} aria-hidden={isFinal}><a href="#top" className="wordmark">FOCUS <span>ON</span> YOU<span className="wordmark-dot">.</span></a><span className="header-label">THE ENDING CREDITS</span><span className="header-right">A STORY WE SHARED <span>✳</span></span></header>
    {phase === 'ready' || phase === 'intro' ? <section id="top" className="opening" aria-label="엔딩 오프닝"><div className="opening-copy"><h1>FOCUS ON YOU</h1><button className="start-button" onClick={start} disabled={phase !== 'ready'}><Play size={16} fill="currentColor" aria-hidden="true" /> 엔딩 재생</button></div></section> : <>
      <div id="top" className="credits-layout" role="region" aria-label="크레딧과 SNS 피드" tabIndex={isFinal ? -1 : 0} inert={isFinal} aria-hidden={isFinal}><section className="credit-column" aria-label="제작진 크레딧"><div className="section-kicker"><span className="tiny-dot" /> THE PEOPLE BEHIND THE STORY</div><div className="credit-intro"><h1>
  True Ending.
  <em style={{
    display: 'block',
    marginTop: '0.5rem',
    fontFamily: 'system-ui, sans-serif',
    fontStyle: 'normal',
    letterSpacing: 'normal',
    fontSize: 'clamp(1.125rem, 3vw, 1.75rem)',
    lineHeight: 1.4,
  }}>
    플레이해 주셔서 감사합니다.
  </em>
</h1>
<p className="credit-description">
  셋을 세기 전에,<br />우리 조금만 더 여기 서 있자.
</p></div><div className="credit-with-lyrics">
        <style>{`
          .credit-with-lyrics { display: flex; flex-direction: column; }
          @media (min-width: 701px) and (hover: hover) and (pointer: fine) {
            .credit-with-lyrics {
              display: grid;
              grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
              column-gap: clamp(12px, 2vw, 28px);
              align-items: start;
              margin-top: clamp(12px, 3vh, 36px);
              padding-top: 14px;
              border-top: 1px solid rgba(244, 239, 240, .16);
            }
            .credit-with-lyrics > .credit-current {
              margin-top: 0;
              padding-top: 0;
              border-top: 0;
            }
            .credit-with-lyrics > .fou-lyrics { margin-top: 0; }
          }
        `}</style>
        <div className="credit-current" key={credit.at}>
          <span>{credit.role}</span>
          <strong style={{ wordBreak: 'keep-all', overflowWrap: 'break-word' }}>{credit.name}</strong>
          {credit.author && <small className="credit-author">{credit.author}</small>}
          {credit.role === 'CREATED & DIRECTED BY' && <small>AI-assisted independent project</small>}
        </div>
        <EndingLyrics time={time} active={phase === 'playing' && !isFinal} />
      </div>
      <div className="credit-bottom"><span>FOCUS ON YOU</span><span>ENDING CREDIT / {formatTime(time)}</span></div></section><section className="social-window" aria-label="SNS 피드"><div className="social-topbar"><div className="window-dots"><i /><i /><i /></div><strong>our moments</strong><span>FOCUS ON YOU</span></div><div className="feed-heading"><div><span className="section-kicker">A LITTLE ARCHIVE OF US</span><h2>Our moments<span>.</span></h2><p>함께여서 더 빛났던 순간들</p></div><span className="live-label"><span className="tiny-dot" /> LIVE ARCHIVE</span></div>{phase !== 'finished' && <EndingFeed mediaRef={mediaRef} />}</section></div>
      {isFinal && phase !== 'finished' && <EndingCuts mediaRef={mediaRef} time={time} />}
      {phase === 'finished' && <button className="ending-replay" onClick={start}>다시 보기 <RotateCcw size={14} aria-hidden="true" /></button>}
      {phase !== 'finished' && <BandDock mediaRef={mediaRef} isFinal={isFinal} />}
      {isFinal && (phase === 'playing' || phase === 'finalPhoto') && !endingStarted.current && <button className="final-controls-toggle" onClick={() => setControlsOpen(open => !open)} aria-controls="ending-player" aria-expanded={controlsOpen}>{controlsOpen ? '재생 제어 닫기' : '재생 제어'}</button>}
      {phase !== 'transition' && <div id="ending-player" className={`player-bar${isFinal && !controlsOpen ? ' player-bar-hidden' : ''}`} inert={isFinal && !controlsOpen}><button onClick={togglePlay} aria-label={playing ? '일시정지' : '재생'}>{playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}</button><span>{formatTime(time)}</span><input aria-label="엔딩곡 재생 위치" type="range" min="0" max={duration || 182.52} step="0.1" value={Math.min(time, duration || 182.52)} onChange={e => seek(Number(e.target.value))} /><span>{formatTime(duration)}</span><button onClick={() => seek(0, true)} aria-label="엔딩곡 처음부터 다시 재생"><RotateCcw size={16} aria-hidden="true" /></button></div>}
    </>}
    {mediaError && <div className="playback-error" role="status" style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 16, padding: 24, background: '#211c24', color: '#f4eff0', textAlign: 'center' }}>
      <p>{mediaError}</p>
      <button className="start-button" onClick={start}><Play size={16} fill="currentColor" aria-hidden="true" /> 다시 재생</button>
    </div>}
    <footer className="site-footer"><div><span>MADE WITH EVERY MOMENT</span><strong>FOCUS ON YOU <span>©</span></strong></div><span>THANK YOU FOR WATCHING</span></footer>
  </main>
}
