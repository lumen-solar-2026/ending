'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { endingConfig } from '@/lib/ending-config'
import { EndingFeed } from './ending-feed'
import { EndingCuts } from './ending-cuts'
import { BandDock } from './band-dock'
import { EndingLyrics } from './ending-lyrics'

type Phase = 'ready' | 'intro' | 'transition' | 'playing' | 'finalPhoto' | 'fadingOut' | 'finished'

function timelineKey(time: number) {
  const cuts = endingConfig.endingCuts
  return `${Math.floor(time)}:${cuts.findLastIndex(cut => time >= cut.at)}:${cuts.some(cut => time >= cut.at && time < cut.at + 0.5)}`
}

export function EndingExperience({ autoStart = false, onComplete }: { autoStart?: boolean; onComplete?: () => void }) {
  const mainRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const audioUnlock = useRef<Promise<void> | null>(null)
  const songStarted = useRef(false)
  const endingStarted = useRef(false)
  const phaseRef = useRef<Phase>('ready')
  const [phase, setPhaseState] = useState<Phase>('ready')
  const setPhase = useCallback((next: Phase) => { phaseRef.current = next; setPhaseState(next) }, [])
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(182.52)
  const [playing, setPlaying] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [audioBlocked, setAudioBlocked] = useState(false)
  const [introFailed, setIntroFailed] = useState(false)
  const [started, setStarted] = useState(false)
  const { timing } = endingConfig

  const clearTimers = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = [] }, [])
  useEffect(() => () => clearTimers(), [clearTimers])

  const startSong = useCallback(() => {
    const audio = audioRef.current
    if (!audio || songStarted.current) return
    songStarted.current = true
    clearTimers()
    setTime(0)
    setPhase('playing')
    const playSong = async () => {
      try {
        await audioUnlock.current
        audio.pause()
        audio.currentTime = 0
        audio.muted = false
        await audio.play()
        setPhase('playing')
        setPlaying(true)
        setAudioBlocked(false)
      } catch {
        audio.muted = false
        setPhase('playing')
        setPlaying(false)
        setAudioBlocked(true)
      }
    }
    void playSong()
  }, [clearTimers])

  const start = useCallback(() => {
    const audio = audioRef.current
    const video = videoRef.current
    clearTimers()
    endingStarted.current = false
    setStarted(true)
    setAudioBlocked(false)
    setControlsOpen(false)
    mainRef.current?.style.setProperty('--intro-progress', '0')
    setTime(0)
    songStarted.current = false
    if (audio) {
      audio.currentTime = 0
      audio.muted = true
      audioUnlock.current = audio.play().then(() => { audio.pause(); audio.currentTime = 0 }).catch(() => {})
    }
    if (!video || introFailed) { startSong(); return }
    setPhase('intro')
    video.currentTime = 0
    video.play().catch(() => { setIntroFailed(true); startSong() })
  }, [clearTimers, introFailed, startSong])

  useEffect(() => { if (autoStart && !started) start() }, [autoStart, started, start])

  useEffect(() => {
    if (phase !== 'playing') return
    let cancelled = false
    const preloadCuts = async () => {
      for (const cut of endingConfig.endingCuts) {
        if (cancelled) break
        const image = new Image()
        image.src = cut.src
        try { await image.decode() } catch { /* The rendered image still handles loading normally. */ }
      }
    }
    void preloadCuts()
    return () => { cancelled = true }
  }, [phase])

  useEffect(() => {
    if (phase !== 'intro' && phase !== 'transition') return
    const video = videoRef.current
    if (!video) return
    let frame = 0
    const update = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const progress = Math.max(0, Math.min(1, (video.currentTime - (video.duration - timing.introTransitionDuration)) / timing.introTransitionDuration))
        mainRef.current?.style.setProperty('--intro-progress', String(progress))
        if (progress > 0 && phase === 'intro') setPhase('transition')
      }
      if (!video.ended) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [phase, timing.introTransitionDuration])

  const handleEnded = () => {
    if (endingStarted.current) return
    endingStarted.current = true
    setPlaying(false)
    setControlsOpen(false)
    setTime(Math.max(audioRef.current?.currentTime ?? duration, endingConfig.endingCuts.at(-1)!.at + 0.5))
    setPhase('finalPhoto')
    clearTimers()
    timers.current.push(setTimeout(() => {
      setPhase('fadingOut')
      timers.current.push(setTimeout(() => {
        setPhase('finished')
        onComplete?.()
      }, timing.fadeDuration * 1000))
    }, timing.finalHoldAfterSong * 1000))
  }

  const seek = (target: number, play = false) => {
    const audio = audioRef.current
    if (!audio || endingStarted.current) return
    clearTimers()
    songStarted.current = true
    audio.muted = false
    videoRef.current?.pause()
    setStarted(true)
    audio.currentTime = Math.min(Math.max(target, 0), Number.isFinite(audio.duration) ? audio.duration : duration)
    setPhase(audio.currentTime >= endingConfig.endingCuts.at(-1)!.at ? 'finalPhoto' : 'playing')
    setTime(audio.currentTime)
    if (play) audio.play().then(() => { setPlaying(true); setAudioBlocked(false) }).catch(() => setAudioBlocked(true))
  }

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      if (audio.ended) { seek(0, true); return }
      audio.play().then(() => { setPlaying(true); setAudioBlocked(false) }).catch(() => setAudioBlocked(true))
    } else audio.pause()
  }

  const syncTime = (next: number, force = false) => {
    if (endingStarted.current || (phaseRef.current !== 'playing' && phaseRef.current !== 'finalPhoto')) return
    const nextPhase = next >= endingConfig.endingCuts.at(-1)!.at ? 'finalPhoto' : 'playing'
    if (phaseRef.current !== nextPhase) setPhase(nextPhase)
    setTime(previous => force || timelineKey(previous) !== timelineKey(next) ? next : previous)
  }

  const credit = [...endingConfig.credits].reverse().find(item => time >= item.at) ?? endingConfig.credits[0]
  const isFinal = (time >= endingConfig.endingCuts[0].at && phase !== 'ready' && phase !== 'intro') || phase === 'finalPhoto' || phase === 'fadingOut' || phase === 'finished'
  const visualPhase = phase === 'playing' || phase === 'finalPhoto' ? 'credits' : phase
  const formatTime = (value: number) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`

  useEffect(() => { if (isFinal) setControlsOpen(false) }, [isFinal])

  return <main ref={mainRef} className={`ending-page phase-${visualPhase}${isFinal ? ' is-final' : ''}`} data-ending-state={phase}>
    <audio ref={audioRef} src={endingConfig.song} preload="auto" onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onTimeUpdate={e => syncTime(e.currentTarget.currentTime)} onSeeked={e => syncTime(e.currentTarget.currentTime, true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={handleEnded} />
    <link rel="preload" as="image" href={endingConfig.pixelSolo} />
    <link rel="preload" as="image" href={endingConfig.pixelJunVocal} />
    <video ref={videoRef} className="intro-video" src={endingConfig.introVideo} poster={endingConfig.introPoster} playsInline muted preload="auto" onEnded={startSong} onError={() => { setIntroFailed(true); if (phase === 'intro' || phase === 'transition') startSong() }} aria-hidden="true" />
    <div className="ambient-layer" aria-hidden="true" />
    <header className="site-header" inert={isFinal} aria-hidden={isFinal}><a href="#top" className="wordmark">FOCUS <span>ON</span> YOU<span className="wordmark-dot">.</span></a><span className="header-label">THE ENDING CREDITS</span><span className="header-right">A STORY WE SHARED <span>✳</span></span></header>
    {phase === 'ready' || phase === 'intro' ? <section id="top" className="opening" aria-label="엔딩 오프닝"><div className="opening-copy"><h1>FOCUS ON YOU</h1><button className="start-button" onClick={start} disabled={phase !== 'ready'}><Play size={16} fill="currentColor" aria-hidden="true" /> 엔딩 재생</button></div></section> : <>
      <div id="top" className="credits-layout" role="region" aria-label="크레딧과 SNS 피드" tabIndex={isFinal ? -1 : 0} inert={isFinal} aria-hidden={isFinal}><section className="credit-column" aria-label="제작진 크레딧"><div className="section-kicker"><span className="tiny-dot" /> THE PEOPLE BEHIND THE STORY</div><div className="credit-intro"><p>우리의 모든 순간에,</p><h1>Thank you<br /><em>for being here.</em></h1><p className="credit-description">함께 만들어 온 이야기의 마지막 페이지.<br />그 장면을 빛내 준 모든 분들께 감사드립니다.</p></div><div className="credit-current" key={credit.at}><span>{credit.role}</span><strong>{credit.name}</strong>{credit.author && <small className="credit-author">{credit.author}</small>}{credit.role === 'CREATED & DIRECTED BY' && <small>AI-assisted independent project</small>}</div><EndingLyrics time={time} active={phase === 'playing' && !isFinal} />
<div className="credit-bottom"><span>FOCUS ON YOU</span><span>ENDING CREDIT / {formatTime(time)}</span></div></section><section className="social-window" aria-label="SNS 피드"><div className="social-topbar"><div className="window-dots"><i /><i /><i /></div><strong>our moments</strong><span>FOCUS ON YOU</span></div><div className="feed-heading"><div><span className="section-kicker">A LITTLE ARCHIVE OF US</span><h2>Our moments<span>.</span></h2><p>함께여서 더 빛났던 순간들</p></div><span className="live-label"><span className="tiny-dot" /> LIVE ARCHIVE</span></div>{phase !== 'finished' && <EndingFeed audioRef={audioRef} />}</section></div>
      {isFinal && phase !== 'finished' && <EndingCuts audioRef={audioRef} time={time} />}
      {phase === 'finished' && <button className="ending-replay" onClick={start}>다시 보기 <RotateCcw size={14} aria-hidden="true" /></button>}
      {phase !== 'finished' && <BandDock audioRef={audioRef} isFinal={isFinal} />}
      {isFinal && (phase === 'playing' || phase === 'finalPhoto') && !endingStarted.current && <button className="final-controls-toggle" onClick={() => setControlsOpen(open => !open)} aria-controls="ending-player" aria-expanded={controlsOpen}>{controlsOpen ? '재생 제어 닫기' : '재생 제어'}</button>}
      {phase !== 'transition' && <div id="ending-player" className={`player-bar${isFinal && !controlsOpen ? ' player-bar-hidden' : ''}`} inert={isFinal && !controlsOpen}><button onClick={togglePlay} aria-label={playing ? '일시정지' : '재생'}>{playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}</button><span>{formatTime(time)}</span><input aria-label="엔딩곡 재생 위치" type="range" min="0" max={duration || 182.52} step="0.1" value={Math.min(time, duration || 182.52)} onChange={e => seek(Number(e.target.value))} /><span>{formatTime(duration)}</span><button onClick={() => seek(0, true)} aria-label="엔딩곡 처음부터 다시 재생"><RotateCcw size={16} aria-hidden="true" /></button>{audioBlocked && <span className="sr-only" role="status">음악을 시작하려면 재생 버튼을 눌러 주세요.</span>}</div>}
    </>}
    <footer className="site-footer"><div><span>MADE WITH EVERY MOMENT</span><strong>FOCUS ON YOU <span>©</span></strong></div><span>THANK YOU FOR WATCHING</span></footer>
  </main>
}
