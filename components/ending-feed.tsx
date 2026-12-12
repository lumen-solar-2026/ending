'use client'

import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Heart, MessageCircle, MoreHorizontal, Sparkle, Image as ImageIcon } from 'lucide-react'
import { endingConfig, endingSongTime, type EndingPost } from '@/lib/ending-config'

export function MediaSlot({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return <div className={`media-slot ${className}`}>
    {!failed && <img src={src} alt={alt} onError={() => setFailed(true)} />}
    {failed && <div className="media-placeholder" role="img" aria-label={`${alt} 준비 중`}><ImageIcon size={22} strokeWidth={1.3} /><span>PHOTO COMING SOON</span></div>}
  </div>
}

function Avatar({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false)
  return <div className="avatar" aria-hidden="true">{src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : name.slice(0, 1)}</div>
}

const posts = endingConfig.posts.filter(post => post.id !== '12')
const { deletionNotice, collapseDuration } = endingConfig.timing

type TimedAnimation = { animation: Animation; start: number; duration: number }
type Position = { top: number; left: number; width: number; height: number }

function stagesAt(time: number) {
  const stages = posts.map(post => time < post.revealAt ? '0' : time < post.deleteAt ? '1' : time < post.deleteAt + deletionNotice ? '2' : time < post.deleteAt + deletionNotice + collapseDuration ? '3' : '4').join('')
  let latestTime = -Infinity
  let mobileIndex = -1
  let lastEvent: 'reveal' | 'delete' = 'reveal'
  for (const [index, post] of posts.entries()) {
    if (post.revealAt <= time && post.revealAt > latestTime) {
      latestTime = post.revealAt
      mobileIndex = index
      lastEvent = 'reveal'
    }
    if (post.deleteAt <= time && post.deleteAt > latestTime) {
      latestTime = post.deleteAt
      mobileIndex = index
      lastEvent = 'delete'
    }
  }
  if (lastEvent === 'delete' && stages[mobileIndex] === '4') {
    return `${stages}|${posts.some(post => post.revealAt > time) ? 'm' : 'e'}`
  }
  return `${stages}|${mobileIndex}`
}

export const EndingFeed = memo(function EndingFeed({ mediaRef }: { mediaRef: RefObject<HTMLVideoElement | null> }) {
  const feedRef = useRef<HTMLElement>(null)
  const preloaded = useRef(new Set<string>())
  const [stages, setStages] = useState(() => stagesAt(endingSongTime(mediaRef.current?.currentTime ?? 0)))
  const stagesRef = useRef(stages)
  const previousStages = useRef(stages)
  const positions = useRef(new Map<string, Position>())
  const animations = useRef<TimedAnimation[]>([])
  const jumped = useRef(false)
  const lastTime = useRef(endingSongTime(mediaRef.current?.currentTime ?? 0))

  useEffect(() => {
    const media = mediaRef.current
    if (!media) return
    let frame = 0
    const update = () => {
      const time = endingSongTime(media.currentTime)
      const next = stagesAt(time)
      if (next !== stagesRef.current) {
        jumped.current = media.seeking || Math.abs(time - lastTime.current) > 1.5
        stagesRef.current = next
        setStages(next)
      }
      lastTime.current = time
      for (const item of animations.current) item.animation.currentTime = Math.max(0, Math.min(item.duration, (time - item.start) * 1000))
    }
    const tick = () => { update(); if (!media.paused && !media.ended) frame = requestAnimationFrame(tick) }
    const play = () => { cancelAnimationFrame(frame); tick() }
    media.addEventListener('play', play)
    media.addEventListener('seeking', update)
    media.addEventListener('seeked', update)
    media.addEventListener('timeupdate', update)
    media.addEventListener('pause', update)
    update()
    if (!media.paused) play()
    return () => {
      cancelAnimationFrame(frame)
      media.removeEventListener('play', play)
      media.removeEventListener('seeking', update)
      media.removeEventListener('seeked', update)
      media.removeEventListener('timeupdate', update)
      media.removeEventListener('pause', update)
      animations.current.forEach(({ animation }) => animation.cancel())
    }
  }, [mediaRef])

  useEffect(() => {
    const time = endingSongTime(mediaRef.current?.currentTime ?? 0)
    const upcoming = posts.filter(post => post.image && post.deleteAt > time)
    const visible = upcoming.filter(post => post.revealAt <= time)
    const next = upcoming.find(post => post.revealAt > time)
    for (const post of [...visible, ...(next ? [next] : [])]) {
      if (!post.image || preloaded.current.has(post.image)) continue
      preloaded.current.add(post.image)
      const image = new Image()
      image.src = post.image
      void image.decode().catch(() => {})
    }
  }, [mediaRef, stages])

  useLayoutEffect(() => {
    const feed = feedRef.current
    const media = mediaRef.current
    if (!feed || !media) return
    const mobile = window.matchMedia('(max-width: 700px)').matches
    const shellSelector = mobile ? '.post-shell[data-mobile-current="true"]' : '.post-shell'
    const oldPositions = positions.current
    const oldStages = previousStages.current
    animations.current.forEach(({ animation }) => animation.cancel())
    animations.current = []
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const shells = Array.from(feed.querySelectorAll<HTMLElement>(shellSelector))
    const feedRect = feed.getBoundingClientRect()
    const initialRects = new Map(shells.map(shell => [shell, shell.getBoundingClientRect()]))
    const changedCollapse = posts.findIndex((_, i) => stages[i] === '3' && oldStages[i] !== '3')
    const changedDelete = posts.findIndex((_, i) => stages[i] === '2' && oldStages[i] !== '2')
    const movementIndex = changedCollapse >= 0 ? changedCollapse : changedDelete
    const movementDuration = changedCollapse >= 0 ? collapseDuration : .35
    const movementStart = movementIndex < 0 ? endingSongTime(media.currentTime) : posts[movementIndex].deleteAt + (changedCollapse >= 0 ? deletionNotice : 0)
    const animate = (element: HTMLElement, keyframes: Keyframe[], start: number, duration: number) => {
      if (reducedMotion) return
      const animation = element.animate(keyframes, { duration: duration * 1000, fill: 'both', easing: 'linear' })
      animation.pause()
      animation.currentTime = Math.max(0, Math.min(duration * 1000, (endingSongTime(media.currentTime) - start) * 1000))
      animations.current.push({ animation, start, duration: duration * 1000 })
    }

    for (const shell of shells) {
      const index = posts.findIndex(post => post.id === shell.dataset.postId)
      if (stages[index] !== '3') {
        for (const property of ['position', 'top', 'left', 'width', 'height', 'opacity']) shell.style.removeProperty(property)
        continue
      }
      if (shell.style.position === 'absolute') continue
      const rect = initialRects.get(shell)!
      const old = oldPositions.get(posts[index].id)
      shell.style.position = 'absolute'
      shell.style.top = `${old?.top ?? rect.top - feedRect.top}px`
      shell.style.left = `${old?.left ?? rect.left - feedRect.left}px`
      shell.style.width = `${old?.width ?? rect.width}px`
      shell.style.height = `${old?.height ?? rect.height}px`
      if (reducedMotion) shell.style.opacity = '0'
    }

    const nextFeedRect = feed.getBoundingClientRect()
    const nextRects = new Map(shells.map(shell => [shell, shell.getBoundingClientRect()]))
    for (const shell of shells) {
      const index = posts.findIndex(post => post.id === shell.dataset.postId)
      const post = posts[index]
      if (stages[index] === '3') {
        animate(shell, [{ transform: 'scaleY(1)', opacity: 1 }, { transform: 'scaleY(0)', opacity: 0 }], post.deleteAt + deletionNotice, collapseDuration)
      } else {
        const old = oldPositions.get(post.id)
        const top = nextRects.get(shell)!.top - nextFeedRect.top
        if (!jumped.current && old && movementIndex >= 0 && Math.abs(old.top - top) > 1) {
          animate(shell, [{ transform: `translateY(${old.top - top}px)` }, { transform: 'translateY(0)' }], movementStart, movementDuration)
        } else if (!old && post.revealAt > 0 && stages[index] === '1' && !jumped.current) {
          animate(shell, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], post.revealAt, .45)
        }
      }
    }
    jumped.current = false
    previousStages.current = stages
    return () => {
      const bounds = feed.getBoundingClientRect()
      positions.current = new Map(Array.from(feed.querySelectorAll<HTMLElement>(shellSelector)).map(shell => {
        const rect = shell.getBoundingClientRect()
        return [shell.dataset.postId!, { top: rect.top - bounds.top, left: rect.left - bounds.left, width: rect.width, height: rect.height }]
      }))
    }
  }, [mediaRef, stages])

  const mobileEvent = stages.slice(posts.length + 1)
  const archiveState = mobileEvent === 'm' || mobileEvent === 'e' ? mobileEvent : ''
  const mobileIndex = archiveState ? -1 : Number(mobileEvent)

  return <section ref={feedRef} className="feed" aria-label="프로젝트 피드" tabIndex={0} data-archive-state={archiveState || 'active'}>
    {posts.map((post, index) => stages[index] !== '0' && stages[index] !== '4' && <FeedPost key={post.id} post={post} stage={stages[index]} mobileCurrent={!archiveState && index === mobileIndex} />)}
    <div className="feed-empty" aria-hidden={!archiveState}><Sparkle size={12} aria-hidden="true" /><span>{archiveState === 'e' ? 'End of archive.' : 'Our memories, forever.'}</span></div>
  </section>
})

const FeedPost = memo(function FeedPost({ post, stage, mobileCurrent }: { post: EndingPost; stage: string; mobileCurrent: boolean }) {
  const colors = endingConfig.accountColors
  const color = post.accountType === '개인 계정' ? colors.member : post.author === 'LUMEN' ? colors.lumen : post.author === 'SOLAR' ? colors.solar : colors.focus
  return <article className="post-shell" data-post-id={post.id} data-stage={stage} data-mobile-current={mobileCurrent} style={{ '--account-color': color } as CSSProperties}>
    <div className="post-overflow"><div className="post">
      {stage !== '1' ? <div className="deleted-post"><span className="deleted-dot" />삭제된 게시물입니다.</div> : <>
        <div className="post-head"><Avatar name={post.author} src={post.avatar} /><div className="post-identity"><strong>{post.author}<span className="account-mark" aria-hidden="true" /></strong><span>{post.accountType}</span></div><MoreHorizontal size={20} aria-hidden="true" /></div>
        <p className="post-text">{post.text}</p>
        {post.image && <MediaSlot src={post.image} alt={post.alt} />}
        <div className="post-actions" aria-hidden="true"><Heart size={16} /><MessageCircle size={16} /><span>함께하는 이야기</span></div>
        {post.comments.length > 0 && <div className="comments">{post.comments.map((comment, i) => <p key={`${comment.author}-${i}`}><strong>{comment.author}</strong> {comment.text}</p>)}</div>}
      </>}
    </div></div>
  </article>
})
