import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { currentLanguage, type MessageKey } from '../../i18n'
import { parseAmountInput, toAmountInput } from '../../lib/amountInput'
import { errorMessage } from '../../lib/errorMessage'
import {
  accountKeys,
  accountTypes,
  createAccount,
  currencies,
  updateAccount,
  type Account,
  type AccountType,
} from './accountsApi'

/** Creates an account, or edits the given one. */
export function AccountForm({ account, onDone }: { account?: Account; onDone: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'BANK')
  const [currency, setCurrency] = useState(account?.currency ?? 'TRY')
  const [balance, setBalance] = useState(
    account ? toAmountInput(account.openingBalance, currentLanguage()) : '',
  )
  const [errors, setErrors] = useState<{ name?: MessageKey; balance?: MessageKey }>({})

  const save = useMutation({
    mutationFn: (openingBalance: string) =>
      account
        ? updateAccount({ ...account, name: name.trim(), type, openingBalance })
        : createAccount({ name: name.trim(), type, currency, openingBalance }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.all })
      toast(t(account ? 'accounts.updated' : 'accounts.created'))
      onDone()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ name: 'accounts.form.nameTaken' })
      }
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const openingBalance = balance.trim() ? parseAmountInput(balance, currentLanguage()) : '0'
    const found: typeof errors = {
      name: name.trim() ? undefined : 'accounts.form.nameRequired',
      balance: openingBalance === null ? 'accounts.form.amountInvalid' : undefined,
    }
    setErrors(found)
    save.reset()
    if (!found.name && openingBalance !== null) {
      save.mutate(openingBalance)
    }
  }

  const conflict = save.error instanceof ApiError && save.error.status === 409

  return (
    <form className="form" onSubmit={submit} noValidate>
      <TextField
        label={t('accounts.form.name')}
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name && t(errors.name)}
      />
      <SelectField
        label={t('accounts.form.type')}
        value={type}
        onChange={(event) => setType(event.target.value as AccountType)}
      >
        {accountTypes.map((value) => (
          <option key={value} value={value}>
            {t(`accounts.type.${value}`)}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('accounts.form.currency')}
        hint={account ? t('accounts.form.currencyLocked') : undefined}
        disabled={Boolean(account)}
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
      >
        {[...new Set([...currencies, currency])].map((code) => (
          <option key={code}>{code}</option>
        ))}
      </SelectField>
      <TextField
        label={t('accounts.form.openingBalance')}
        inputMode="decimal"
        placeholder={t('accounts.form.amountPlaceholder')}
        hint={t('accounts.form.openingBalanceHint')}
        value={balance}
        onChange={(event) => setBalance(event.target.value)}
        error={errors.balance && t(errors.balance)}
      />
      {save.error && !conflict && (
        <p role="alert" className="form__error">
          {t(errorMessage(save.error))}
        </p>
      )}
      <div className="actions actions--end">
        <Button variant="secondary" onClick={onDone}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}
