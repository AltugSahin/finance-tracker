import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'
import { parseAmountInput, toAmountInput } from '../../lib/amountInput'
import { errorMessage } from '../../lib/errorMessage'
import {
  accountKeys,
  accountTypeLabels,
  createAccount,
  currencies,
  updateAccount,
  type Account,
  type AccountType,
} from './accountsApi'

/** Creates an account, or edits the given one. */
export function AccountForm({ account, onDone }: { account?: Account; onDone: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'BANK')
  const [currency, setCurrency] = useState(account?.currency ?? 'TRY')
  const [balance, setBalance] = useState(account ? toAmountInput(account.openingBalance) : '')
  const [errors, setErrors] = useState<{ name?: string; balance?: string }>({})

  const save = useMutation({
    mutationFn: (openingBalance: string) =>
      account
        ? updateAccount({ ...account, name: name.trim(), type, openingBalance })
        : createAccount({ name: name.trim(), type, currency, openingBalance }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: accountKeys.all })
      toast(account ? 'Hesap güncellendi.' : 'Hesap oluşturuldu.')
      onDone()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ name: 'Bu adda bir hesabın zaten var.' })
      }
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const openingBalance = balance.trim() ? parseAmountInput(balance) : '0'
    const found = {
      name: name.trim() ? undefined : 'Hesaba bir ad ver.',
      balance: openingBalance === null ? 'Tutarı 1.234,56 biçiminde yaz.' : undefined,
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
        label="Hesap adı"
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
      />
      <SelectField
        label="Tür"
        value={type}
        onChange={(event) => setType(event.target.value as AccountType)}
      >
        {Object.entries(accountTypeLabels).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Para birimi"
        hint={account ? 'Para birimi sonradan değiştirilemez.' : undefined}
        disabled={Boolean(account)}
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
      >
        {[...new Set([...currencies, currency])].map((code) => (
          <option key={code}>{code}</option>
        ))}
      </SelectField>
      <TextField
        label="Açılış bakiyesi"
        inputMode="decimal"
        placeholder="0,00"
        hint="Borç için başına - koy."
        value={balance}
        onChange={(event) => setBalance(event.target.value)}
        error={errors.balance}
      />
      {save.error && !conflict && (
        <p role="alert" className="form__error">
          {errorMessage(save.error)}
        </p>
      )}
      <div className="actions actions--end">
        <Button variant="secondary" onClick={onDone}>
          Vazgeç
        </Button>
        <Button type="submit" disabled={save.isPending}>
          Kaydet
        </Button>
      </div>
    </form>
  )
}
