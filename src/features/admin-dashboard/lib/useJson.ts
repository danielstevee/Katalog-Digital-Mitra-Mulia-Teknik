import { useEffect, useState } from 'react'

import { fetchJson } from './data'

type JsonState<T> =
  | { status: 'loading'; data: null; error: null }
  | { status: 'ready'; data: T; error: null }
  | { status: 'error'; data: null; error: unknown }

export function useJson<T>(name: string): JsonState<T> {
  const [state, setState] = useState<JsonState<T>>({
    status: 'loading',
    data: null,
    error: null,
  })

  useEffect(() => {
    let alive = true
    fetchJson(name)
      .then((data) => {
        if (alive) setState({ status: 'ready', data: data as T, error: null })
      })
      .catch((error: unknown) => {
        if (alive) setState({ status: 'error', data: null, error })
      })
    return () => {
      alive = false
    }
  }, [name])

  return state
}
