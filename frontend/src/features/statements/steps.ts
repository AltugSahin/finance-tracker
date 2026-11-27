export const steps = ['upload', 'preview', 'done'] as const

export type Step = (typeof steps)[number]
