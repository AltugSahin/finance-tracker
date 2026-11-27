import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { accountKeys } from '../accounts/accountsApi'
import { transactionKeys } from '../transactions/transactionsApi'
import { statementKeys } from './statementsApi'

/** An import or its undo changes transactions, reports, balances and the history. */
export function useRefreshAfterImport() {
  const queryClient = useQueryClient()
  return useCallback(
    () =>
      Promise.all(
        [transactionKeys.all, accountKeys.all, statementKeys.batches].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
    [queryClient],
  )
}
