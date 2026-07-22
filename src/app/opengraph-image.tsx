import { ImageResponse } from 'next/og';
 
export const runtime = 'edge';
 
export const alt = 'AFL Mezun Platformu';
export const size = {
  width: 1200,
  height: 630,
};
 
export const contentType = 'image/png';
 
export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: '#FBFBFA', // --color-surface-0
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '12px 32px',
              borderRadius: '9999px',
              background: '#FFFFFF', // --color-surface-50
              border: '2px solid #EAEAEA', // --color-surface-200
              marginBottom: '40px',
            }}
          >
            <span
              style={{
                color: '#2b8950', // --color-brand-500
                fontSize: '28px',
                marginRight: '12px',
              }}
            >
              ✦
            </span>
            <span
              style={{
                color: '#1a5632', // --color-brand-700
                fontSize: '22px',
                fontWeight: 600,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
              }}
            >
              AFL Mentorship
            </span>
          </div>
          
          <h1
            style={{
              fontSize: '110px',
              fontWeight: 500,
              color: '#111111', // --color-surface-900
              lineHeight: 1.1,
              textAlign: 'center',
              margin: '0 0 40px 0',
              fontFamily: 'serif',
              letterSpacing: '-0.03em',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            Okulundan
            <span
              style={{
                color: '#1a5632', // --color-brand-700
                fontStyle: 'italic',
                marginLeft: '24px',
              }}
            >
              güç al.
            </span>
          </h1>

          <p
            style={{
              fontSize: '36px',
              color: '#525252', // --color-surface-600
              textAlign: 'center',
              lineHeight: 1.4,
              maxWidth: '85%',
              margin: 0,
            }}
          >
            Akhisar Fen Lisesi mezunlarıyla tanış, üniversite tercihlerin için ilk elden mentorluk al.
          </p>
        </div>
        
        {/* Dekoratif Alt Çizgi veya Element */}
        <div 
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: '12px',
            background: 'linear-gradient(90deg, #4da470, #1f6d3e)', // --color-brand-400 to --color-brand-600
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
