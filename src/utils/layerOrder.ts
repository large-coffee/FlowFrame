import type { Annotation } from '../types/annotations'

export type LayerAction =
  | 'bring-forward'
  | 'send-backward'
  | 'bring-front'
  | 'send-back'

const isSelected = (id: string, selectedIds: Set<string>) => selectedIds.has(id)

export const applyLayerAction = (
  annotations: Annotation[],
  ids: string[],
  action: LayerAction,
): Annotation[] => {
  if (ids.length === 0) {
    return annotations
  }

  const selectedIds = new Set(ids)
  const list = [...annotations]

  if (action === 'bring-front') {
    const selected = list.filter((item) => isSelected(item.id, selectedIds))
    const others = list.filter((item) => !isSelected(item.id, selectedIds))
    return [...others, ...selected]
  }

  if (action === 'send-back') {
    const selected = list.filter((item) => isSelected(item.id, selectedIds))
    const others = list.filter((item) => !isSelected(item.id, selectedIds))
    return [...selected, ...others]
  }

  if (action === 'bring-forward') {
    for (let index = list.length - 2; index >= 0; index -= 1) {
      const current = list[index]
      const next = list[index + 1]
      if (
        isSelected(current.id, selectedIds) &&
        !isSelected(next.id, selectedIds)
      ) {
        list[index] = next
        list[index + 1] = current
      }
    }
    return list
  }

  for (let index = 1; index < list.length; index += 1) {
    const current = list[index]
    const previous = list[index - 1]
    if (
      isSelected(current.id, selectedIds) &&
      !isSelected(previous.id, selectedIds)
    ) {
      list[index] = previous
      list[index - 1] = current
    }
  }

  return list
}
