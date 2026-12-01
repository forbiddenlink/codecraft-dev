'use client'

import { CheckCircle2, Code2, Home } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useAppSelector } from '@/store/hooks'
import type { Challenge } from '@/types/challenges'
import { checkObjectives, objectiveTags } from '@/utils/objectiveChecks'
import { SectionDrawing } from './SectionDrawing'

interface BuildDocketProps {
  challenge: Challenge
  index: number
  total: number
  /** html + css + js as the editor holds them right now */
  code: string
  completed: boolean
  feedback: { success: boolean; message: string } | null
  placeCta: { name: string } | null
  placementFeedback: string | null
  firstMission: boolean
  pixelMood: string
  pixelTip: string
  onPrev: () => void
  onNext: () => void
  onEdit: () => void
  onCheck: () => void
  onPlace: () => void
  /** Offer card, hint strip: rendered inside the docket, below the buttons. */
  children?: ReactNode
  hints?: ReactNode
}

const DIFFICULTY = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' } as const

/**
 * The Build Docket: one work order for the current challenge. Objectives are punched checklist
 * rows that ink in as the typed code satisfies them, beside a section drawing of the learner's
 * DOM. Hints fold in as a tear-off strip. Everything here is read-only over the editor state.
 */
export default function BuildDocket(props: BuildDocketProps) {
  const { challenge, index, total, code, completed, feedback, placeCta } = props
  const nodes = useAppSelector((state) => state.game.htmlStructure)

  const passed = completed || feedback?.success === true
  const states = useMemo(() => checkObjectives(challenge.objectives, code), [challenge, code])
  const met = challenge.objectives.map((_, i) => passed || states[i] === true)
  const ghostTags = useMemo(() => objectiveTags(challenge.objectives), [challenge])
  const order = String(index + 1).padStart(2, '0')

  return (
    <article className="docket w-full md:w-[22rem]" aria-labelledby="docket-title">
      <div className="px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="docket-tag">
            [Work order {order}/{total}]
          </span>
          <span className="docket-tag">[{DIFFICULTY[challenge.difficulty]}]</span>
        </div>
        <h2 id="docket-title" className="mt-2 text-xl font-semibold leading-tight">
          {challenge.title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[rgb(var(--ink-muted))]">
          {challenge.description}
        </p>
      </div>

      <div className="docket-row px-4 py-3">
        <span className="docket-tag mb-1 block">[Section drawing]</span>
        <SectionDrawing nodes={nodes} ghostTags={ghostTags} lifted={passed} />
      </div>

      <div className="docket-row px-4 py-3">
        <h3 className="docket-tag mb-2">
          [Objectives {met.filter(Boolean).length}/{met.length}]
        </h3>
        <ul className="space-y-2">
          {challenge.objectives.map((objective, i) => (
            <li key={objective} className="flex items-start gap-2.5 text-sm">
              <span className="docket-punch" data-met={met[i]} aria-hidden="true" />
              <span>
                {objective}
                <span className="sr-only">{met[i] ? ' (done)' : ' (open)'}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {(feedback || placeCta || props.placementFeedback || props.firstMission) && (
        <div className="docket-row space-y-2 px-4 py-3 text-sm">
          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className={`flex items-start gap-1.5 font-semibold ${
                feedback.success ? 'text-[rgb(var(--lichen))]' : 'text-[rgb(var(--accent))]'
              }`}
            >
              <Icon icon={CheckCircle2} size={15} className="mt-0.5 shrink-0" />
              {feedback.message}
            </p>
          )}
          {placeCta && (
            <div>
              <p className="mb-2">
                Blueprint unlocked: <span className="font-semibold">{placeCta.name}</span>
              </p>
              <button
                type="button"
                onClick={props.onPlace}
                className="docket-btn w-full"
                data-primary="true"
              >
                <Icon icon={Home} size={15} />
                Place {placeCta.name}
              </button>
            </div>
          )}
          {props.placementFeedback && (
            <p role="status" className="text-[rgb(var(--ink-muted))]">
              {props.placementFeedback}
            </p>
          )}
          {props.firstMission && !placeCta && (
            <p className="text-[rgb(var(--ink-muted))]">
              First mission: write a header, check your solution, then place your Habitat Module.
            </p>
          )}
        </div>
      )}

      <div className="docket-row flex flex-col gap-2 px-4 py-3">
        <button type="button" onClick={props.onEdit} className="docket-btn" data-primary="true">
          <Icon icon={Code2} size={15} />
          {completed ? 'Edit code' : 'Start coding'}
        </button>
        {!completed && (
          <button type="button" onClick={props.onCheck} className="docket-btn">
            <Icon icon={CheckCircle2} size={15} />
            Check solution
          </button>
        )}
        <div className="flex justify-between">
          <button
            type="button"
            onClick={props.onPrev}
            disabled={index === 0}
            className="docket-link"
          >
            Prev order
          </button>
          <button
            type="button"
            onClick={props.onNext}
            disabled={index === total - 1}
            className="docket-link"
          >
            Next order
          </button>
        </div>
      </div>

      {props.children}
      {props.hints}

      <div className="docket-row px-4 py-3">
        <span className="docket-tag block">[Pixel / {props.pixelMood}]</span>
        <p className="mt-1 text-sm leading-relaxed text-[rgb(var(--ink-muted))]">
          {props.pixelTip}
        </p>
      </div>
    </article>
  )
}
