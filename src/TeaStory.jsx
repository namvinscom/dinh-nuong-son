import { useCallback, useEffect, useRef, useState } from 'react'
import { PRODUCTS, SHOP } from './data'
import './tea-story.css'

const chapters = ['Tà Xùa', 'Búp trà', 'Pha trà', 'Thưởng trà']
const media = (file) => '/images/' + file
const greenTea = PRODUCTS[0]
const fieldNotes = [
  ['Tà Xùa', 'Vùng chè trong mây', 'hero.jpg'],
  ['Búp Shan Tuyết', 'Một tôm, hai lá', 'product-co-thu.jpg'],
  ['Lục Trà', 'Hương lúa mới và hoa cỏ', 'product-luc-tra.jpg'],
  ['Hồng Trà', 'Hương mật ong rừng', 'product-hong-tra.jpg'],
]

function BrewingArt({ active, replay }) {
  return (
    <div className="tea-brew-visual" aria-hidden="true">
      <div className="tea-brew-art" key={replay} data-playing={active}>
        <div className="tea-brew-board" />
        <div className="tea-brew-pitcher"><i /></div>
        <div className="tea-brew-leaves"><i /><i /><i /><i /></div>
        <div className="tea-brew-water" />
        <div className="tea-brew-pot"><i /><b /><em /></div>
        <div className="tea-brew-steam"><i /><i /><i /></div>
        <div className="tea-brew-pour" />
        <div className="tea-brew-cup"><i /></div>
      </div>
    </div>
  )
}

export default function TeaStory() {
  const [scene, setScene] = useState(0)
  const [replay, setReplay] = useState(0)
  const stage = useRef(null)
  const current = useRef(0)
  const lockedUntil = useRef(0)

  const go = useCallback((destination, gesture = false) => {
    const next = Math.min(chapters.length - 1, Math.max(0, destination))
    const now = performance.now()
    if (next === current.current || (gesture && now < lockedUntil.current)) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    lockedUntil.current = now + (reduced ? 160 : 1150)
    current.current = next
    setScene(next)
  }, [])

  useEffect(() => {
    const element = stage.current
    let previousWheel = 0
    let previousDelta = 0
    let wheelTotal = 0
    let wheelConsumed = false
    let touchStart = null

    const wheel = (event) => {
      if (event.ctrlKey) return
      event.preventDefault()
      const now = performance.now()
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1
      const delta = event.deltaY * units
      if (!delta) return
      const fresh = now - previousWheel > 160 || Math.abs(delta) > Math.abs(previousDelta) * 1.6 + 4
      if (fresh) {
        wheelConsumed = false
        wheelTotal = 0
      }
      previousWheel = now
      previousDelta = delta
      if (wheelConsumed) return
      wheelTotal += delta
      if (Math.abs(wheelTotal) >= 24) {
        wheelConsumed = true
        go(current.current + Math.sign(wheelTotal), true)
      }
    }

    const keydown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === ' ' && event.target.closest?.('a, button')) return
      const offset = {
        ArrowUp: -1, ArrowLeft: -1, PageUp: -1,
        ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1,
      }[event.key]
      if (!offset && event.key !== 'Home' && event.key !== 'End') return
      event.preventDefault()
      if (event.repeat) return
      const destination = offset ? current.current + offset : event.key === 'Home' ? 0 : chapters.length - 1
      go(destination, Boolean(offset))
    }

    const start = (event) => {
      touchStart = event.touches.length === 1 ? event.touches[0] : null
    }

    const end = (event) => {
      if (!touchStart) return
      const point = event.changedTouches[0]
      const vertical = touchStart.clientY - point.clientY
      const horizontal = touchStart.clientX - point.clientX
      touchStart = null
      if (Math.abs(vertical) > 40 && Math.abs(vertical) > Math.abs(horizontal)) {
        go(current.current + Math.sign(vertical), true)
      }
    }

    const cancel = () => { touchStart = null }
    element.addEventListener('wheel', wheel, { passive: false })
    element.addEventListener('touchstart', start, { passive: true })
    element.addEventListener('touchend', end, { passive: true })
    element.addEventListener('touchcancel', cancel)
    window.addEventListener('keydown', keydown)
    return () => {
      element.removeEventListener('wheel', wheel)
      element.removeEventListener('touchstart', start)
      element.removeEventListener('touchend', end)
      element.removeEventListener('touchcancel', cancel)
      window.removeEventListener('keydown', keydown)
    }
  }, [go])

  const shopLink = '/#san-pham'

  return (
    <main className="tea-experience" data-scene={scene} ref={stage}>
      <header className="tea-story-header">
        <button className="tea-story-brand" type="button" onClick={() => go(0)} aria-label={SHOP.name + ' – về cảnh đầu'}>
          <img src={media('logo-xanh-tinh-te.png')} alt="" />
          <span>Đỉnh Nương Sơn</span>
        </button>
        <nav aria-label="Các cảnh trải nghiệm">
          {chapters.map((title, index) => (
            <button key={title} type="button" onClick={() => go(index)} aria-current={scene === index ? 'step' : undefined}>{title}</button>
          ))}
        </nav>
        <a className="tea-story-shop" href={shopLink}>Cửa hàng <span aria-hidden="true">↗</span></a>
      </header>

      <section className="tea-story-scene tea-opening" data-active={scene === 0} inert={scene !== 0} aria-labelledby="tea-opening-title">
        <img className="tea-opening-landscape" src={media('hero.jpg')} alt="" fetchPriority="high" />
        <div className="tea-opening-mist" aria-hidden="true" />
        <div className="tea-opening-copy">
          <p className="tea-story-label">Tà Xùa · Sơn La</p>
          <h1 id="tea-opening-title">Đỉnh Nương Sơn</h1>
          <p>Trà Shan Tuyết cổ thụ</p>
        </div>
      </section>

      <section className="tea-story-scene tea-field" data-active={scene === 1} inert={scene !== 1} aria-labelledby="tea-field-title">
        <div className="tea-field-heading">
          <p className="tea-story-label">Vùng trà Tà Xùa</p>
          <h2 id="tea-field-title">Từ búp trà cổ thụ</h2>
        </div>
        <ul className="tea-field-notes">
          {fieldNotes.map(([title, note, file]) => (
            <li key={title}><img src={media(file)} alt="" /><strong>{title}</strong><small>{note}</small></li>
          ))}
        </ul>
      </section>

      <section className="tea-story-scene tea-brewing" data-active={scene === 2} inert={scene !== 2} aria-labelledby="tea-brew-title">
        <div className="tea-brew-copy">
          <p className="tea-story-label">Cách pha lục trà</p>
          <h2 id="tea-brew-title">Một ấm trà Shan Tuyết</h2>
          <ol>
            <li>{greenTea.brewing.ratio}</li>
            <li>Rót nước ở {greenTea.brewing.waterTemp}</li>
            <li>Hãm {greenTea.brewing.steepTime} rồi rót ra chén</li>
          </ol>
          <button type="button" className="tea-replay" onClick={() => setReplay((count) => count + 1)}><span aria-hidden="true">↻</span> Xem lại cách pha</button>
        </div>
        <BrewingArt active={scene === 2} replay={replay} />
      </section>

      <section className="tea-story-scene tea-tasting" data-active={scene === 3} inert={scene !== 3} aria-labelledby="tea-tasting-title">
        <div className="tea-tasting-copy">
          <p className="tea-story-label">Thưởng trà</p>
          <h2 id="tea-tasting-title">Hương trà từ Tà Xùa</h2>
          <p>Vị thanh của Lục Trà, vị ngọt ấm của Hồng Trà.</p>
          <a href={shopLink}>Xem các dòng trà <span aria-hidden="true">↗</span></a>
        </div>
        <div className="tea-tasting-plinth" aria-hidden="true" />
      </section>

      <div className="tea-pack-position" aria-hidden="true">
        <div className="tea-pack">
          <div className="tea-pack-paper">
            <img src={media('logo-xanh-tinh-te.png')} alt="" />
            <strong>Shan Tuyết</strong>
            <small>Lục Trà Tà Xùa</small>
          </div>
        </div>
      </div>

      <footer className="tea-story-controls">
        <button type="button" onClick={() => go(scene - 1)} disabled={scene === 0} aria-label="Cảnh trước">↑</button>
        <span aria-live="polite">{scene + 1} / {chapters.length}<span className="tea-story-control-label"> · {scene === 0 ? 'Cuộn hoặc vuốt để xem' : chapters[scene]}</span></span>
        <button type="button" onClick={() => go(scene + 1)} disabled={scene === chapters.length - 1} aria-label="Cảnh sau">↓</button>
      </footer>
    </main>
  )
}
