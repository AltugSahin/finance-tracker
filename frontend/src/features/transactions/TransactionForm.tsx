import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage, type MessageKey } from '../../i18n'
import { parseAmountInput, toAmountInput } from '../../lib/amountInput'
import { compareNames } from '../../lib/compareNames'
import { today } from '../../lib/dates'
import { errorMessage } from '../../lib/errorMessage'
import { accountKeys, type Account } from '../accounts/accountsApi'
import type { Category } from '../categories/categoriesApi'
import { categoryOptions } from '../categories/categoryOptions'
import {
  createTransaction,
  transactionKeys,
  updateTransaction,
  type Transaction,
  type TransactionType,
  type TransactionValues,
} from './transactionsApi'

interface TransactionFormProps {
  transaction?: Transaction
  accounts: Account[]
  categories: Category[]
  /** Called with the new id after creating one. */
  onSaved: (createdId?: number) => void
  onCancel: () => void
}

export function TransactionForm(props: TransactionFormProps) {
  const { transaction, accounts, categories, onSaved, onCancel } = props
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const sorted = [...accounts].sort(compareNames)
  // An archived account takes nothing new, but its existing entries can still be corrected
  const selectable = (account: Account) =>
    !account.archived || account.id === transaction?.accountId

  const [type, setType] = useState<TransactionType>(transaction?.type ?? 'EXPENSE')
  const [amount, setAmount] = useState(
    transaction ? toAmountInput(transaction.amount, currentLanguage()) : '',
  )
  const [date, setDate] = useState(transaction?.date ?? today())
  const [accountId, setAccountId] = useState(
    String(transaction?.accountId ?? sorted.find(selectable)?.id ?? ''),
  )
  const [categoryId, setCategoryId] = useState(String(transaction?.categoryId ?? ''))
  const [description, setDescription] = useState(transaction?.description ?? '')
  const [note, setNote] = useState(transaction?.note ?? '')
  const [errors, setErrors] = useState<Partial<Record<'amount' | 'date' | 'account', MessageKey>>>(
    {},
  )

  const save = useMutation({
    mutationFn: (values: TransactionValues) =>
      transaction ? updateTransaction(transaction.id, values) : createTransaction(values),
    onSuccess: async (saved) => {
      onSaved(transaction ? undefined : saved.id)
      toast(t(transaction ? 'transactions.updated' : 'transactions.created'))
      // Balances live under the account keys
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: accountKeys.all }),
      ])
    },
    onError: (error) => {
      // Archived since the form opened: refresh so that the choice is disabled
      if (error instanceof ApiError && error.code === 'ACCOUNT_ARCHIVED') {
        void queryClient.invalidateQueries({ queryKey: accountKeys.all })
      }
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseAmountInput(amount, currentLanguage())
    // Positive only; the type carries the direction
    const positive = parsed !== null && /[1-9]/.test(parsed) && !parsed.startsWith('-')
    const found: typeof errors = {
      amount: positive ? undefined : 'transactions.form.amountInvalid',
      date: date ? undefined : 'transactions.form.dateRequired',
      account: accountId ? undefined : 'transactions.form.accountRequired',
    }
    setErrors(found)
    save.reset()
    if (parsed !== null && positive && date && accountId) {
      save.mutate({
        accountId: Number(accountId),
        categoryId: categoryId ? Number(categoryId) : null,
        type,
        amount: parsed,
        date,
        description: description.trim() || null,
        note: note.trim() || null,
      })
    }
  }

  function changeType(next: TransactionType) {
    setType(next)
    // A category only fits one direction
    setCategoryId('')
  }

  const archived = save.error instanceof ApiError && save.error.code === 'ACCOUNT_ARCHIVED'

  return (
    <form className="form" onSubmit={submit} noValidate>
      <fieldset className="segmented">
        <legend className="visually-hidden">{t('transactions.form.type')}</legend>
        {(['EXPENSE', 'INCOME'] as const).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="transaction-type"
              className="visually-hidden"
              checked={type === option}
              onChange={() => changeType(option)}
            />
            <span>{t(`transactions.type.${option}`)}</span>
          </label>
        ))}
      </fieldset>
      <TextField
        label={t('transactions.form.amount')}
        inputMode="decimal"
        placeholder={t('accounts.form.amountPlaceholder')}
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        error={errors.amount && t(errors.amount)}
      />
      <TextField
        label={t('transactions.form.date')}
        type="date"
        value={date}
        onChange={(event) => setDate(event.target.value)}
        error={errors.date && t(errors.date)}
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
      <TextField
        label={t('transactions.form.description')}
        maxLength={255}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <TextField
        label={t('transactions.form.note')}
        maxLength={1000}
        value={note}
        onChange={(event) => setNote(event.target.value)}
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
