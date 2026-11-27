import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage, type MessageKey } from '../../i18n'
import { parsePositiveAmount, toAmountInput } from '../../lib/amountInput'
import { compareNames } from '../../lib/compareNames'
import { today } from '../../lib/dates'
import { errorMessage } from '../../lib/errorMessage'
import { accountKeys, type Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import { categoryOptions } from '../categories/categoryOptions'
import type { TransactionType } from '../transactions/transactionsApi'
import { TypeToggle } from '../transactions/TypeToggle'
import {
  createRule,
  frequencies,
  recurringKeys,
  updateRule,
  type Frequency,
  type RecurringRule,
  type RuleValues,
} from './recurringApi'
import { movesToMonthEnd } from './ruleDates'

interface RuleFormProps {
  rule?: RecurringRule
  accounts: Account[]
  categories: Category[]
  /** Called with the new id after creating one. */
  onSaved: (createdId?: number) => void
  onCancel: () => void
}

type Errors = Partial<Record<'amount' | 'account' | 'interval' | 'start' | 'end', MessageKey>>

export function RuleForm({ rule, accounts, categories, onSaved, onCancel }: RuleFormProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const sorted = [...accounts].sort(compareNames)
  // An archived account takes nothing new, but a rule already on it can still be edited
  const selectable = (account: Account) => !account.archived || account.id === rule?.accountId

  const [type, setType] = useState<TransactionType>(rule?.type ?? 'EXPENSE')
  const [amount, setAmount] = useState(rule ? toAmountInput(rule.amount, currentLanguage()) : '')
  const [accountId, setAccountId] = useState(
    String(rule?.accountId ?? sorted.find(selectable)?.id ?? ''),
  )
  const [categoryId, setCategoryId] = useState(String(rule?.categoryId ?? ''))
  const [description, setDescription] = useState(rule?.description ?? '')
  const [frequency, setFrequency] = useState<Frequency>(rule?.frequency ?? 'MONTHLY')
  const [interval, setEvery] = useState(String(rule?.interval ?? 1))
  const [startDate, setStartDate] = useState(rule?.startDate ?? today())
  const [endDate, setEndDate] = useState(rule?.endDate ?? '')
  const [errors, setErrors] = useState<Errors>({})

  const save = useMutation({
    mutationFn: (values: RuleValues) => (rule ? updateRule(rule.id, values) : createRule(values)),
    onSuccess: async (saved) => {
      onSaved(rule ? undefined : saved.id)
      toast(t(rule ? 'recurring.saved' : 'recurring.savedNew'))
      await queryClient.invalidateQueries({ queryKey: recurringKeys.all })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'ACCOUNT_ARCHIVED') {
        void queryClient.invalidateQueries({ queryKey: accountKeys.all })
      }
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parsePositiveAmount(amount, currentLanguage())
    const every = /^\d{1,3}$/.test(interval) ? Number(interval) : 0
    const year = Number(startDate.slice(0, 4))
    const found: Errors = {
      amount: parsed ? undefined : 'transactions.form.amountInvalid',
      account: accountId ? undefined : 'transactions.form.accountRequired',
      interval: every >= 1 && every <= 365 ? undefined : 'recurring.form.intervalInvalid',
      start: year >= 2000 && year <= 2100 ? undefined : 'recurring.form.startInvalid',
      end: endDate && endDate < startDate ? 'recurring.form.endBeforeStart' : undefined,
    }
    setErrors(found)
    save.reset()
    if (parsed && Object.values(found).every((value) => value === undefined)) {
      save.mutate({
        accountId: Number(accountId),
        categoryId: categoryId ? Number(categoryId) : null,
        type,
        amount: parsed,
        description: description.trim() || null,
        frequency,
        interval: every,
        startDate,
        endDate: endDate || null,
      })
    }
  }

  const archived = save.error instanceof ApiError && save.error.code === 'ACCOUNT_ARCHIVED'
  const monthEnd = movesToMonthEnd(frequency, startDate)
  // Only for new rules: an existing one does not repeat what already ran
  const pastStart = !rule && startDate !== '' && startDate < today()

  return (
    <form className="form" onSubmit={submit} noValidate>
      <TypeToggle
        value={type}
        onChange={(next) => {
          setType(next)
          setCategoryId('')
        }}
      />
      <TextField
        label={t('transactions.form.amount')}
        inputMode="decimal"
        placeholder={t('accounts.form.amountPlaceholder')}
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        error={errors.amount && t(errors.amount)}
      />
      <TextField
        label={t('transactions.form.description')}
        maxLength={255}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <SelectField
        label={t('transactions.form.account')}
        value={accountId}
        onChange={(event) => setAccountId(event.target.value)}
        error={errors.account && t(errors.account)}
      >
        {sorted.map((account) => (
          <option key={account.id} value={account.id} disabled={!selectable(account)}>
            {account.archived
              ? t('transactions.form.archivedOption', { name: account.name })
              : account.name}{' '}
            ({account.currency})
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('transactions.form.category')}
        value={categoryId}
        onChange={(event) => setCategoryId(event.target.value)}
      >
        <option value="">{t('transactions.uncategorized')}</option>
        {categoryOptions(categories, type).map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('recurring.form.frequency')}
        value={frequency}
        onChange={(event) => setFrequency(event.target.value as Frequency)}
      >
        {frequencies.map((value) => (
          <option key={value} value={value}>
            {t(`recurring.form.frequencies.${value}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        label={t('recurring.form.interval')}
        inputMode="numeric"
        hint={t('recurring.form.intervalHint')}
        value={interval}
        onChange={(event) => setEvery(event.target.value)}
        error={errors.interval && t(errors.interval)}
      />
      <TextField
        label={t('recurring.form.startDate')}
        type="date"
        hint={
          [monthEnd && t('recurring.form.monthEnd'), pastStart && t('recurring.form.pastStart')]
            .filter(Boolean)
            .join(' ') || undefined
        }
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        error={errors.start && t(errors.start)}
      />
      <TextField
        label={t('recurring.form.endDate')}
        type="date"
        value={endDate}
        onChange={(event) => setEndDate(event.target.value)}
        error={errors.end && t(errors.end)}
      />
      {save.error && (
        <p role="alert" className="form__error">
          {t(archived ? 'transactions.form.accountArchived' : errorMessage(save.error))}
        </p>
      )}
      <div className="actions actions--end">
        <Button variant="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}
