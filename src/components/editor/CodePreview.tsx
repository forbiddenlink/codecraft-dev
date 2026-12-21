'use client'

import { motion } from 'motion/react'
import React, { useEffect, useMemo, useRef, useState } from 'react'

import { buildPreviewDocument, parsePreviewMessage } from './previewDocument'

interface CodePreviewProps {
  html: string
  css: string
  javascript: string
  isVisible?: boolean
}

export function CodePreview({ html, css, javascript, isVisible = true }: CodePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [error, setError] = useState<string | null>(null)

  // The frame has an opaque origin, so the parent origin is injected into the child and
  // read only on the client to keep server and client markup identical.
  const [parentOrigin, setParentOrigin] = useState('')
  useEffect(() => {
    setParentOrigin(window.location.origin)
  }, [])

  const srcDoc = useMemo(
    () => (parentOrigin ? buildPreviewDocument(html, css, javascript, parentOrigin) : ''),
    [html, css, javascript, parentOrigin]
  )

  // A new document means a fresh run, so drop the previous run's error.
  // biome-ignore lint/correctness/useExhaustiveDependencies: srcDoc is the trigger, not a read value
  useEffect(() => {
    setError(null)
  }, [srcDoc])

  // Accept errors only from our own preview frame, and only in the expected shape.
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      const parsed = parsePreviewMessage(event.data)
      if (parsed) setError(`JavaScript Error: ${parsed.message}`)
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  if (!isVisible) return null

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="h-full flex flex-col bg-white rounded-lg shadow-lg overflow-hidden"
    >
      {/* Preview Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse" />
          <h3 className="font-semibold">Live Preview</h3>
        </div>
        <div className="text-xs opacity-80">Updates in real-time</div>
      </div>

      {/* Error Display */}
      {error && (
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: 'auto' }}
          className="bg-red-50 border-l-4 border-red-500 p-3"
        >
          <p className="text-red-800 text-sm font-mono">{error}</p>
        </motion.div>
      )}

      {/* Preview Iframe */}
      <div className="flex-1 relative">
        <iframe
          ref={iframeRef}
          title="Code Preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="w-full h-full border-0"
        />

        {/* Empty State */}
        {!html && !css && !javascript && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
            <div className="text-center text-gray-400">
              <svg
                className="w-16 h-16 mx-auto mb-4 opacity-50"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
              <p className="text-sm font-medium">Start coding to see your creation!</p>
            </div>
          </div>
        )}
      </div>

      {/* Preview Controls */}
      <div className="bg-gray-50 px-4 py-2 flex items-center justify-between text-xs text-gray-600 border-t">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            HTML: {html.length} chars
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-purple-500" />
            CSS: {css.length} chars
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            JS: {javascript.length} chars
          </span>
        </div>
      </div>
    </motion.div>
  )
}
