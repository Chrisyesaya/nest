import type { User } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Loading } from '../components/Loading'
import { LoadFailed } from '../components/LoadFailed'
import { Failure, reasonOf } from '../failure'
import { changes } from '../finance/changes'
import type { NestData } from '../finance/types'
import { StartPage } from '../pages/StartPage'
import { deleteEverything, loadData, save, startUsingNest } from '../server/api'
import { type Actions, StoreContext, useToday } from '.'

/** Data pengguna di Supabase. Layar baru berubah setelah server menerima perubahannya. */
export function AccountStore({
  user,
  signOut,
  children,
}: {
  user: User
  signOut: () => Promise<void>
  children: ReactNode
}) {
  const today = useToday()
  const queryClient = useQueryClient()
  const queryKey = ['data', user.id]
  const { data, error, isFetching, refetch } = useQuery({
    queryKey,
    queryFn: ({ signal }) => loadData(signal),
  })

  async function commit(saving: Promise<void>, apply: (data: NestData) => NestData) {
    try {
      await saving
    } catch (failure) {
      // Datanya mungkin berubah di perangkat lain, atau sudah tersimpan tapi balasannya tidak sampai.
      void refetch()
      throw failure
    }
    // Muatan yang sedang berjalan bisa berisi data sebelum perubahan ini, jadi jangan sampai menimpanya.
    const needsRefresh = queryClient.isFetching({ queryKey }) > 0 || error !== null
    await queryClient.cancelQueries({ queryKey })
    queryClient.setQueryData<NestData | null>(queryKey, (current) => current && apply(current))
    if (needsRefresh) void refetch()
  }

  if (data === undefined) {
    if (error && !isFetching) return <LoadFailed reason={reasonOf(error)} onRetry={refetch} />
    return <Loading />
  }
  if (data === null) {
    return (
      <StartPage
        today={today}
        note={`Masuk sebagai ${user.email ?? ''}.`}
        leave={{ label: 'Ganti akun', run: signOut }}
        onStart={async (first) => {
          if (await startUsingNest(first)) queryClient.setQueryData(queryKey, first)
          else await refetch({ throwOnError: true })
        }}
      />
    )
  }

  const actions: Actions = {
    saveTransaction: (transaction) =>
      commit(save.saveTransaction(transaction), (current) => changes.saveTransaction(current, transaction)),
    deleteTransaction: (id) =>
      commit(save.deleteTransaction(id), (current) => changes.deleteTransaction(current, id)),
    saveCategory: (category) =>
      commit(save.saveCategory(category), (current) => changes.saveCategory(current, category)),
    deleteCategory: (id) =>
      commit(save.deleteCategory(id), (current) => changes.deleteCategory(current, id)),
    saveAccount: (account) =>
      commit(save.saveAccount(account), (current) => changes.saveAccount(current, account)),
    deleteAccount: (id) =>
      commit(save.deleteAccount(id), (current) => changes.deleteAccount(current, id)),
    savePayday: (payday) =>
      commit(save.savePayday(payday), (current) => changes.savePayday(current, payday)),
  }

  return (
    <StoreContext
      value={{
        ...data,
        ...actions,
        today,
        isDemo: false,
        backup: null,
        user: { email: user.email ?? '', photoUrl: user.user_metadata.avatar_url, signOut },
        refreshProblem: error && !isFetching ? { reason: reasonOf(error), retry: () => void refetch() } : null,
        loadLatest: async () => {
          const { data: latest } = await refetch({ throwOnError: true })
          if (!latest) throw new Failure('Datanya sudah dihapus di perangkat lain.')
          return latest
        },
        deleteEverything: async () => {
          try {
            await deleteEverything()
          } catch (failure) {
            void refetch()
            throw failure
          }
          await queryClient.cancelQueries({ queryKey })
          queryClient.setQueryData(queryKey, null)
        },
      }}
    >
      {children}
    </StoreContext>
  )
}
