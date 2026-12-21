import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { loadAnimalSculpt } from '@/lib/animajs/loader.js'
import { addCloseDetail } from '@/lib/animajs/detail.js'
import { makeCarnivore, type CarnivoreActivity } from '@/lib/animajs/carnivores.js'
import { makeInsectGroup } from '@/lib/animajs/group.js'
import { makeInsectView, makeSurface } from '@/lib/animajs/frame.js'
import { disposeInsectLibrary } from '@/lib/animajs/catalog.js'

type PetMood = 'walk' | 'sit' | 'groom' | 'sleep' | 'jump'

const QUIPS = [
  'Meow~ Semangat nabung hari ini! ✨',
  'Sudah catat jajan hari ini? 💰',
  'Purrr... keuangan rapi, hati tenang 🐾',
  'Jangan lupa cek budget bulan ini ya~ 🪙',
  'Meow! Terima kasih sudah dielus 😸',
  'Pelan-pelan yang penting konsisten! 📈',
  'Ada struk? Langsung kirim ke Chilo AI aja! 🧾',
]

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI
  if (diff < -Math.PI) diff += Math.PI * 2
  return current + diff * factor
}

export default function ChiloPet3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [mood, setMood] = useState<PetMood>('walk')
  const [bubble, setBubble] = useState<string | null>(null)
  const [hearts, setHearts] = useState<number[]>([])

  const xRef = useRef(80)
  const dirRef = useRef<1 | -1>(1)
  const moodRef = useRef<PetMood>('walk')
  const hoveredRef = useRef(false)
  const jumpElapsedRef = useRef(0)
  const quipIdxRef = useRef(0)
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const getCanvasSize = () => {
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024
    return isDesktop ? { w: 118, h: 110 } : { w: 94, h: 88 }
  }

  // Jalur jalan-jalan penuh menyesuaikan lebar layar (dari kiri layar sampai sebelum tombol AI di kanan bawah)
  const getBounds = () => {
    if (typeof window === 'undefined') return { minX: 6, maxX: 600 }
    const w = window.innerWidth
    const { w: canvasW } = getCanvasSize()
    const rightReserve = w >= 640 ? 74 : 66
    const minX = 4
    const maxX = Math.max(minX + 24, w - rightReserve - canvasW)
    return { minX, maxX }
  }

  // Siklus aktivitas alami kucing 3D: jalan -> duduk / jilat kaki (groom) / tidur -> jalan lagi
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const scheduleNext = () => {
      const current = moodRef.current
      let nextMood: PetMood = 'walk'
      let delayMs = 7500

      if (current === 'walk') {
        const roll = Math.random()
        if (roll < 0.34) {
          nextMood = 'sit'
          delayMs = 4200 + Math.random() * 2600
        } else if (roll < 0.7) {
          nextMood = 'groom'
          delayMs = 5200 + Math.random() * 3000
        } else {
          nextMood = 'sleep'
          delayMs = 6000 + Math.random() * 3500
        }
      } else if (current === 'jump') {
        nextMood = 'sit'
        delayMs = 2400
      } else {
        nextMood = 'walk'
        if (Math.random() < 0.4) {
          dirRef.current = dirRef.current === 1 ? -1 : 1
        }
        delayMs = 7500 + Math.random() * 6000
      }

      timer = setTimeout(() => {
        if (moodRef.current !== 'jump') {
          moodRef.current = nextMood
          setMood(nextMood)
        }
        scheduleNext()
      }, delayMs)
    }

    scheduleNext()
    return () => clearTimeout(timer)
  }, [])

  // Setup Three.js WebGL 60fps + model 3D domestic-cat.glb + animaJS biomechanical rig
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    let disposed = false
    let rafId = 0
    let library: Map<string, any> | null = null
    let group: ReturnType<typeof makeInsectGroup> | null = null
    let renderer: THREE.WebGLRenderer | null = null

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      })
    } catch {
      setFailed(true)
      return undefined
    }

    const initialSize = getCanvasSize()
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(initialSize.w, initialSize.h, false)
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, initialSize.w / initialSize.h, 0.05, 20)

    const hemi = new THREE.HemisphereLight(0xf6faff, 0xd8bfa3, 1.55)
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.25)
    const rimLight = new THREE.DirectionalLight(0xa7f3d0, 0.7)
    scene.add(hemi, keyLight, rimLight)

    // Bayangan oval lembut (radial gradient feather) di bawah tapak kaki kucing
    const shadowCanvas = document.createElement('canvas')
    shadowCanvas.width = 128
    shadowCanvas.height = 128
    const sctx = shadowCanvas.getContext('2d')
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60)
      grad.addColorStop(0, 'rgba(0,0,0,0.42)')
      grad.addColorStop(0.55, 'rgba(0,0,0,0.18)')
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      sctx.fillStyle = grad
      sctx.fillRect(0, 0, 128, 128)
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas)
    const shadowGeo = new THREE.PlaneGeometry(0.64, 0.4)
    shadowGeo.rotateX(-Math.PI / 2)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat)
    shadowDisc.position.y = 0.002
    scene.add(shadowDisc)

    const onResize = () => {
      if (!renderer) return
      const sz = getCanvasSize()
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
      renderer.setSize(sz.w, sz.h, false)
      camera.aspect = sz.w / sz.h
      camera.updateProjectionMatrix()

      const { minX, maxX } = getBounds()
      xRef.current = Math.min(maxX, Math.max(minX, xRef.current))
      if (containerRef.current) {
        containerRef.current.style.transform = `translate3d(${Math.round(xRef.current)}px, 0, 0)`
      }
    }
    window.addEventListener('resize', onResize)

    const { minX, maxX } = getBounds()
    xRef.current = Math.min(maxX, Math.max(minX, Math.round((minX + maxX) * 0.25)))
    if (containerRef.current) {
      containerRef.current.style.transform = `translate3d(${Math.round(xRef.current)}px, 0, 0)`
    }

    const start = async () => {
      try {
        library = await loadAnimalSculpt('/pets/chilo-3d', 'domestic-cat')
        if (disposed) {
          disposeInsectLibrary(library)
          return
        }

        const rawModel = library.get('domestic-cat')
        const model = addCloseDetail(rawModel, { density: 0.75, coat: true })
        group = makeInsectGroup(scene, model, 1, false)
        const view = makeInsectView({ closeSpans: 7.5, nearSpans: 30, maxDistance: 35 })

        const WALK_METERS_PER_SEC = 0.42
        const motion = makeCarnivore({
          model,
          ground: makeSurface(),
          activity: 'walk',
          path: (s: number, out: { set: (x: number, y: number) => any }) => out.set(s * WALK_METERS_PER_SEC, 0),
        })

        setReady(true)

        let lastNow = performance.now()
        let animClock = 0
        let walkClock = 0
        let camYaw = 0.16
        let strideWeight = 1

        // Fase lompatan lengkap: -0.42 (jongkok ancang-ancang) -> 0..1 (melayang) -> 1.32 (mendarat halus)
        const JUMP_PHASE_START = -0.42
        const JUMP_PHASE_END = 1.32
        const JUMP_TOTAL_DUR = 0.88
        const JUMP_AIR_SECONDS = 0.36 // puncak lompatan ~16 cm, utuh di dalam frame!

        const loop = (now: number) => {
          if (disposed || !renderer || !group) return
          const dt = Math.min(0.05, (now - lastNow) / 1000)
          lastNow = now

          if (!document.hidden) {
            animClock += dt
            const activeMood = moodRef.current
            const isWalking = activeMood === 'walk' && !hoveredRef.current
            const bounds = getBounds()

            // Kecepatan adaptif terhadap lebar layar agar enak dilihat di HP maupun monitor lebar
            const spanW = Math.max(240, bounds.maxX - bounds.minX)
            const screenPxPerSec = Math.min(62, Math.max(36, spanW * 0.045))

            if (isWalking) {
              walkClock += dt
              strideWeight = Math.min(1, strideWeight + dt * 4.5)
              let nextX = xRef.current + dirRef.current * screenPxPerSec * dt
              if (nextX >= bounds.maxX) {
                nextX = bounds.maxX
                dirRef.current = -1
              } else if (nextX <= bounds.minX) {
                nextX = bounds.minX
                dirRef.current = 1
              }
              xRef.current = nextX
              if (containerRef.current) {
                containerRef.current.style.transform = `translate3d(${Math.round(nextX)}px, 0, 0)`
              }
            } else {
              strideWeight = Math.max(0, strideWeight - dt * 5.5)
            }

            let gait: CarnivoreActivity = 'walk'
            let sampleSeconds = animClock
            let jumpPhase: number | undefined

            if (activeMood === 'walk') {
              gait = hoveredRef.current ? 'sit' : 'walk'
              sampleSeconds = hoveredRef.current ? animClock : walkClock
            } else if (activeMood === 'jump') {
              gait = 'jump'
              jumpElapsedRef.current += dt
              const u = Math.min(1, jumpElapsedRef.current / JUMP_TOTAL_DUR)
              jumpPhase = JUMP_PHASE_START + u * (JUMP_PHASE_END - JUMP_PHASE_START)
              sampleSeconds = walkClock

              // Dorongan maju halus saat melayang di udara (0 < jumpPhase < 1)
              if (jumpPhase > 0 && jumpPhase < 1) {
                const nextX = Math.min(
                  bounds.maxX,
                  Math.max(bounds.minX, xRef.current + dirRef.current * 28 * dt),
                )
                xRef.current = nextX
                if (containerRef.current) {
                  containerRef.current.style.transform = `translate3d(${Math.round(nextX)}px, 0, 0)`
                }
              }

              if (jumpElapsedRef.current >= JUMP_TOTAL_DUR) {
                moodRef.current = 'sit'
                setMood('sit')
              }
            } else {
              gait = activeMood
              sampleSeconds = animClock
            }

            const pose = motion({
              seconds: sampleSeconds,
              gait,
              strideWeight: gait === 'walk' ? strideWeight : 0,
              ...(jumpPhase !== undefined ? { jumpPhase, jumpSeconds: JUMP_AIR_SECONDS } : {}),
            })

            const faceOffset = (gait === 'sit' || gait === 'groom' || gait === 'jump') ? 0.5 : 0.16
            const targetCamYaw = dirRef.current === 1 ? faceOffset : Math.PI - faceOffset
            camYaw = lerpAngle(camYaw, targetCamYaw, Math.min(1, dt * 6.5))

            const cx = pose.position.x
            const cz = pose.position.z
            const rise = Number(pose.rise || 0)

            // Jarak kamera sedikit lebih jauh supaya kucing lebih mungil & ada ruang atas lega saat melompat!
            const dist = gait === 'sleep' ? 1.24 : gait === 'jump' ? 1.56 : 1.44
            const camY = gait === 'sleep' ? 0.36 : 0.34 + rise * 0.45
            const lookY = gait === 'sleep' ? 0.15 : 0.25 + rise * 0.5

            camera.position.set(
              cx + Math.sin(camYaw) * dist,
              camY,
              cz + Math.cos(camYaw) * dist,
            )
            camera.lookAt(cx, lookY, cz)
            camera.updateMatrixWorld()

            keyLight.position.set(
              cx + Math.sin(camYaw + 0.55) * 2.2,
              2.6,
              cz + Math.cos(camYaw + 0.55) * 2.2,
            )
            rimLight.position.set(
              cx - Math.sin(camYaw) * 1.8,
              1.4,
              cz - Math.cos(camYaw) * 1.8,
            )

            shadowDisc.position.set(cx, 0.002, cz)
            const shadowScale = Math.max(0.55, 1 - rise * 1.4)
            shadowDisc.scale.set(shadowScale, 1, shadowScale)
            shadowMat.opacity = Math.max(0.28, 0.85 - rise * 2.2)

            view.update(camera)
            group.reset(view)
            group.place(pose)
            group.finish()
            renderer.render(scene, camera)
          }

          rafId = requestAnimationFrame(loop)
        }

        rafId = requestAnimationFrame(loop)
      } catch {
        if (!disposed) setFailed(true)
      }
    }

    start()

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      if (group) {
        try { group.dispose() } catch { /* ignore */ }
      }
      if (library) {
        try { disposeInsectLibrary(library) } catch { /* ignore */ }
      }
      shadowGeo.dispose()
      shadowMat.dispose()
      shadowTex.dispose()
      if (renderer) renderer.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => () => {
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
  }, [])

  const handlePetClick = () => {
    jumpElapsedRef.current = 0
    moodRef.current = 'jump'
    setMood('jump')

    const msg = QUIPS[quipIdxRef.current % QUIPS.length]
    quipIdxRef.current += 1
    setBubble(msg)

    const heartId = Date.now()
    setHearts((prev) => [...prev.slice(-3), heartId])
    setTimeout(() => {
      setHearts((prev) => prev.filter((id) => id !== heartId))
    }, 1150)

    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
    bubbleTimerRef.current = setTimeout(() => setBubble(null), 3200)
  }

  if (failed) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-32 overflow-visible"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <style>{`
        @keyframes chilo3dFloatUp {
          0% { opacity: 0; transform: translateY(4px) scale(0.75); }
          25% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-24px) scale(1.15); }
        }
        @keyframes chilo3dZzz {
          0% { opacity: 0; transform: translate(0px, 2px) scale(0.7); }
          30% { opacity: 0.95; }
          100% { opacity: 0; transform: translate(8px, -18px) scale(1.1); }
        }
        .chilo3d-heart { animation: chilo3dFloatUp 1.05s ease-out forwards; }
        .chilo3d-zzz { animation: chilo3dZzz 2.2s ease-out infinite; }
      `}</style>

      <div
        ref={containerRef}
        className="pointer-events-auto absolute bottom-0 left-0 will-change-transform"
        style={{
          transform: `translate3d(${Math.round(xRef.current)}px, 0, 0)`,
          opacity: ready ? 1 : 0,
          transition: 'opacity 300ms ease',
        }}
      >
        {bubble && (
          <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/95 px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] shadow-lg backdrop-blur-md">
            {bubble}
          </div>
        )}

        {mood === 'sleep' && (
          <div className="pointer-events-none absolute top-5 right-3 flex gap-0.5 text-[11px] font-bold text-amber-300 drop-shadow">
            <span className="chilo3d-zzz">z</span>
            <span className="chilo3d-zzz" style={{ animationDelay: '0.65s' }}>Z</span>
            <span className="chilo3d-zzz" style={{ animationDelay: '1.3s' }}>z</span>
          </div>
        )}

        {hearts.map((id) => (
          <span
            key={id}
            className="chilo3d-heart pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 text-sm text-rose-400 drop-shadow"
          >
            ♥
          </span>
        ))}

        <button
          type="button"
          onClick={handlePetClick}
          onMouseEnter={() => { hoveredRef.current = true }}
          onMouseLeave={() => { hoveredRef.current = false }}
          title="Chilo si Kucing 3D — klik untuk elus & bikin loncat!"
          aria-label="Elus Chilo si kucing 3D"
          className="block cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
        >
          <canvas
            ref={canvasRef}
            className="block h-[88px] w-[94px] sm:h-[110px] sm:w-[118px]"
          />
        </button>
      </div>
    </div>
  )
}
