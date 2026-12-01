'use client'

import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Icon } from '@/components/ui/Icon'
import { type ColonyResource, RESOURCE_ICONS } from '@/components/ui/resourceMeta'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { processTick } from '@/store/slices/resourceSlice'

type ResourceType = Extract<ColonyResource, 'energy' | 'minerals' | 'water' | 'food'>

const RESOURCE_ORDER: ResourceType[] = ['energy', 'minerals', 'water', 'food']

const RESOURCE_NAMES: Record<ResourceType, string> = {
  energy: 'Energy',
  minerals: 'Minerals',
  water: 'Water',
  food: 'Food',
}

export default function ResourceHUD() {
  const dispatch = useAppDispatch()
  const storage = useAppSelector((state) => state.resource.storage) as Record<ResourceType, number>
  const capacity = useAppSelector((state) => state.resource.capacity) as Record<
    ResourceType,
    number
  >
  const productionRates = useAppSelector((state) => state.resource.productionRates) as Record<
    ResourceType,
    number
  >

  useEffect(() => {
    const interval = setInterval(() => {
      dispatch(processTick(1))
    }, 1000)
    return () => clearInterval(interval)
  }, [dispatch])

  return (
    <section
      aria-label="Colony resources"
      className="panel flex items-stretch divide-x divide-white/[0.08] overflow-hidden"
    >
      {RESOURCE_ORDER.map((resourceType, index) => {
        const amount = storage[resourceType] ?? 0
        const rate = productionRates[resourceType] ?? 0
        const full = capacity[resourceType] > 0 ? amount / capacity[resourceType] : 0

        return (
          <motion.div
            key={resourceType}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: index * 0.06 }}
            className="relative flex min-h-[44px] flex-1 flex-col justify-center gap-1 px-3 py-1.5 md:min-w-[84px]"
            title={`${RESOURCE_NAMES[resourceType]} ${Math.floor(amount)} / ${capacity[resourceType]} (${rate > 0 ? '+' : ''}${rate.toFixed(1)}/s)`}
          >
            <div className="flex items-center gap-1.5 text-[rgb(var(--text-primary))]">
              <Icon
                icon={RESOURCE_ICONS[resourceType]}
                size={14}
                className="text-[rgb(var(--accent-subtle))]"
              />
              <span className="sr-only">{RESOURCE_NAMES[resourceType]}</span>
              <span className="font-[family-name:var(--font-display)] text-xs tabular-nums">
                {Math.floor(amount)}
              </span>
              {rate !== 0 && (
                <span
                  className={`text-xs tabular-nums ${
                    rate > 0 ? 'text-[rgb(var(--success))]' : 'text-[rgb(var(--error))]'
                  }`}
                >
                  {rate > 0 ? '+' : ''}
                  {rate.toFixed(1)}
                </span>
              )}
            </div>
            <div className="h-[3px] bg-white/[0.1]" aria-hidden="true">
              <div
                className="h-full bg-[rgb(var(--accent-subtle))]"
                style={{ width: `${Math.min(100, Math.max(0, full * 100))}%` }}
              />
            </div>
          </motion.div>
        )
      })}
    </section>
  )
}
