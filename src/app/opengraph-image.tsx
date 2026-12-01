import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'CodeCraft: Galactic Developer — build a space colony by writing real code'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 72,
        background: '#16110d',
        color: '#ece3d0',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ fontSize: 28, letterSpacing: 4, color: '#e8896a', marginBottom: 16 }}>
        CODECRAFT
      </div>
      <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, maxWidth: 900 }}>
        Galactic Developer
      </div>
      <div style={{ fontSize: 28, color: '#b5a993', marginTop: 24, maxWidth: 800 }}>
        Build a space colony by writing real HTML and CSS.
      </div>
    </div>,
    { ...size }
  )
}
