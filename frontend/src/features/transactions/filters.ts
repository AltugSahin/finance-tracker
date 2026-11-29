import type { TransactionType } from './transactionsApi'

export const PAGE_SIZE = 20

export const sortOptions = ['date,desc', 'date,asc', 'amount,desc', 'amount,asc'] as const

export type SortOption = (typeof sortOptions)[number]

/** What the list shows. Kept in the address, so it survives a reload and can be shared. */
export interface Filters {
  from: string
  to: string
  account: string
  category: string
  type: TransactionType | ''
  q: string
  /** Id of the recurring rule that created the transactions. */
  rule: string
  sort: SortOption
  /** One based. */
  page: number
}

const DATE = /^\d{4}-\d{2}-\d{2}$/
const ID = /^[1-9]\d{0,15}$/

/** Addresses can be edited or outdated, so anything unrecognised is ignored. */
export function readFilters(params: URLSearchParams): Filters {
  const value = (name: string, pattern: RegExp) => {
    const text = params.get(name) ?? ''
    return pattern.test(text) ? text : ''
  }
  const type = params.get('type')
  const sort = params.get('sort') as SortOption
  return {
    from: value('from', DATE),
    to: value('to', DATE),
    account: value('account', ID),
    category: value('category', ID),
    type: type === 'INCOME' || type === 'EXPENSE' ? type : '',
    q: (params.get('q') ?? '').slice(0, 100),
    rule: value('rule', ID),
    sort: sortOptions.includes(sort) ? sort : 'date,desc',
    page: Number(value('page', ID)) || 1,
  }
}

/** The address form; defaults are left out. */
export function toSearchParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  const { sort, page, ...rest } = filters
  for (const [name, value] of Object.entries(rest)) {
    if (value) {
      params.set(name, value)
    }
  }
  if (sort !== 'date,desc') {
    params.set('sort', sort)
  }
  if (page > 1) {
    params.set('page', String(page))
  }
  return params
}

/** The filters as the API names them; the listing and the summary share them. */
function criteria(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  const names = {
    from: filters.from,
    to: filters.to,
    accountId: filters.account,
    categoryId: filters.category,
    type: filters.type,
    q: filters.q.trim(),
    recurringRuleId: filters.rule,
  }
  for (const [name, value] of Object.entries(names)) {
    if (value) {
      params.set(name, value)
    }
  }
  return params
}

export const toSummaryQuery = (filters: Filters) => criteria(filters).toString()

export function toApiQuery(filters: Filters): string {
  const params = criteria(filters)
  params.set('sort', filters.sort)
  params.set('page', String(filters.page - 1))
  params.set('size', String(PAGE_SIZE))
  return params.toString()
}

export function isFiltered(filters: Filters) {
  const { from, to, account, category, type, q, rule } = filters
  return Boolean(from || to || account || category || type || q || rule)
}

export function hasInvalidRange(filters: Filters) {
  return Boolean(filters.from && filters.to && filters.from > filters.to)
}
