'use client'

import { ChevronRight, Lightbulb } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { HudPanel } from '@/components/ui/HudPanel'
import { Icon } from '@/components/ui/Icon'
import { formatTimeUntilHint, useProgressiveHints } from '@/hooks/useProgressiveHints'
import type { Challenge } from '@/types/challenges'

interface HintPanelProps {
  challenge: Challenge | null | undefined
  className?: string
  /** 'tear' renders as a tear-off strip inside the Build Docket. */
  variant?: 'panel' | 'tear'
}

export default function HintPanel({
  challenge,
  className = '',
  variant = 'panel',
}: HintPanelProps) {
  const {
    visibleHints,
    hintsRevealed,
    totalHints,
    timeUntilNextHint,
    progressToNextHint,
    allHintsRevealed,
    revealNextHint,
  } = useProgressiveHints(challenge)

  if (!challenge || totalHints === 0) {
    return null
  }

  const tear = variant === 'tear'
  const strong = tear ? 'text-[rgb(var(--ink))]' : 'text-[rgb(var(--text-primary))]'
  const soft = tear ? 'text-[rgb(var(--ink-muted))]' : 'text-[rgb(var(--text-secondary))]'
  const faint = tear ? 'text-[rgb(var(--ink-muted))]' : 'text-[rgb(var(--text-muted))]'

  const wrap = (children: ReactNode) =>
    tear ? (
      <div className={`docket-tear px-4 py-3 ${className}`}>{children}</div>
    ) : (
      <HudPanel className={className} padding="sm">
        {children}
      </HudPanel>
    )

  return wrap(
    <>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className={`flex items-center gap-2 text-sm font-medium ${strong}`}>
          <Icon
            icon={Lightbulb}
            size={15}
            className={tear ? 'text-[rgb(var(--accent))]' : 'text-[rgb(var(--energy))]'}
          />
          {tear ? '[Hints' : 'Hints'}
          <span className={faint}>
            ({hintsRevealed}/{totalHints}){tear ? ']' : ''}
          </span>
        </h4>

        {!allHintsRevealed && (
          <button
            type="button"
            onClick={revealNextHint}
            className={
              tear
                ? 'docket-link inline-flex items-center gap-1'
                : `inline-flex min-h-[44px] items-center gap-1 rounded-[var(--radius-sm)] bg-white/[0.06] px-3 text-xs transition-colors hover:bg-white/[0.1] ${soft}`
            }
            title="Reveal next hint early"
          >
            Show next
            <Icon icon={ChevronRight} size={12} />
          </button>
        )}
      </div>

      {!allHintsRevealed && timeUntilNextHint !== null && (
        <div className="mb-3">
          <div className={`mb-1 flex justify-between text-xs ${faint}`}>
            <span>Next hint</span>
            <span>{formatTimeUntilHint(timeUntilNextHint)}</span>
          </div>
          <div
            className={`h-1 overflow-hidden ${tear ? 'bg-[rgb(var(--ink)/0.15)]' : 'rounded-full bg-white/[0.08]'}`}
          >
            <motion.div
              className={`h-full ${tear ? 'bg-[rgb(var(--accent))]' : 'bg-[rgb(var(--accent-subtle))]'}`}
              initial={{ width: 0 }}
              animate={{ width: `${progressToNextHint}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}

      <AnimatePresence mode="popLayout">
        {visibleHints.length === 0 ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`text-sm italic ${faint}`}
          >
            Hints appear as you work on this challenge.
          </motion.p>
        ) : (
          <ul className="space-y-2">
            {visibleHints.map((hint, index) => (
              <motion.li
                key={index}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.08 }}
                className="flex items-start gap-2 text-sm"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-xs font-semibold ${
                    tear
                      ? 'border border-[rgb(var(--ink))] text-[rgb(var(--ink))]'
                      : 'rounded-full bg-[rgb(var(--energy)/0.15)] text-[rgb(var(--energy))]'
                  }`}
                >
                  {index + 1}
                </span>
                <span className={soft}>{hint}</span>
              </motion.li>
            ))}
          </ul>
        )}
      </AnimatePresence>
    </>
  )
}
