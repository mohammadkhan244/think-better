'use client'

import { useState, useEffect, useRef } from 'react'

interface Questions {
  defend: string[]
  challenge: string[]
  missing: string[]
}

const S = {
  root: {
    fontFamily: "'JetBrains Mono', 'IBM Plex Mono', monospace",
    background: '#0a0908',
    color: '#e8e4db',
    minHeight: '100vh',
    padding: '24px 20px 40px',
    boxSizing: 'border-box' as const,
  } as React.CSSProperties,
  prompt: {
    fontSize: '0.65rem',
    letterSpacing: '0.18em',
    color: '#c8a84b',
    textTransform: 'uppercase' as const,
    marginBottom: '12px',
  },
  textarea: {
    width: '100%',
    minHeight: '120px',
    background: '#111010',
    border: '1px solid #2a2a28',
    color: '#e8e4db',
    fontFamily: 'inherit',
    fontSize: '0.875rem',
    lineHeight: '1.6',
    padding: '12px 14px',
    resize: 'vertical' as const,
    outline: 'none',
    boxSizing: 'border-box' as const,
  },
  btn: {
    marginTop: '10px',
    background: '#c8a84b',
    color: '#0a0908',
    border: 'none',
    fontFamily: 'inherit',
    fontSize: '0.7rem',
    letterSpacing: '0.12em',
    textTransform: 'uppercase' as const,
    padding: '10px 20px',
    cursor: 'pointer',
    minHeight: '44px',
  } as React.CSSProperties,
  btnLoading: {
    opacity: 0.6,
    cursor: 'not-allowed' as const,
  },
  err: {
    marginTop: '12px',
    fontSize: '0.8rem',
    color: '#c06060',
  },
  section: {
    marginTop: '28px',
  },
  sectionLabel: {
    fontSize: '0.6rem',
    letterSpacing: '0.16em',
    color: '#c8a84b',
    textTransform: 'uppercase' as const,
    marginBottom: '12px',
  },
  qList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
  },
  qItem: {
    fontSize: '0.9rem',
    lineHeight: '1.55',
    color: '#ccc8be',
    paddingLeft: '14px',
    borderLeft: '2px solid #2a2a28',
  },
  divider: {
    border: 'none',
    borderTop: '1px solid #1e1e1c',
    margin: '24px 0 0',
  },
  link: {
    display: 'block',
    marginTop: '24px',
    fontSize: '0.6rem',
    letterSpacing: '0.12em',
    color: '#444440',
    textTransform: 'uppercase' as const,
    textDecoration: 'none',
  },
}

export default function EmbedPage() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [questions, setQuestions] = useState<Questions | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  // Notify parent of height so it can resize the iframe
  useEffect(() => {
    if (!rootRef.current) return
    const obs = new ResizeObserver(() => {
      const h = rootRef.current?.scrollHeight ?? 0
      window.parent.postMessage({ type: 'rm-embed-height', height: h }, '*')
    })
    obs.observe(rootRef.current)
    return () => obs.disconnect()
  }, [])

  async function analyze() {
    const trimmed = text.trim()
    if (!trimmed || trimmed.split(/\s+/).length < 5) {
      setError('Paste at least a sentence or two.')
      return
    }
    setError('')
    setLoading(true)
    setQuestions(null)
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, sourceType: 'text' }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || `Error ${res.status}`)
      }
      const data = await res.json()
      const qs: Questions =
        data.followUpQuestions ||
        (data.speakers?.[0]?.followUpQuestions) ||
        { defend: [], challenge: [], missing: [] }
      setQuestions(qs)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const groups: { key: keyof Questions; label: string }[] = [
    { key: 'defend',    label: 'Questions that will come for this argument' },
    { key: 'challenge', label: 'Where to press, in order'                   },
    { key: 'missing',  label: 'Outside the frame'                           },
  ]

  return (
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap');*{box-sizing:border-box;margin:0;padding:0}body{background:#0a0908}`}</style>
      <div ref={rootRef} style={S.root}>
        <p style={S.prompt}>The Reasoning Machine</p>
        <textarea
          style={S.textarea}
          placeholder="Paste something you heard this week — an argument, a claim, an opinion. Run it through the machine."
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) analyze() }}
          aria-label="Text to analyse"
        />
        <button
          style={{ ...S.btn, ...(loading ? S.btnLoading : {}) }}
          onClick={analyze}
          disabled={loading}
        >
          {loading ? 'Running…' : 'Run it through the machine'}
        </button>
        {error && <p style={S.err}>{error}</p>}

        {questions && (
          <>
            {groups.map(({ key, label }) => {
              const list = questions[key]
              if (!list || list.length === 0) return null
              return (
                <div key={key} style={S.section}>
                  <p style={S.sectionLabel}>{label}</p>
                  <ul style={S.qList}>
                    {list.map((q, i) => (
                      <li key={i} style={S.qItem}>{q}</li>
                    ))}
                  </ul>
                </div>
              )
            })}
            <hr style={S.divider} />
            <a
              href="https://think-better-nine.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              style={S.link}
            >
              Full analysis — The Reasoning Machine ↗
            </a>
          </>
        )}
      </div>
    </>
  )
}
