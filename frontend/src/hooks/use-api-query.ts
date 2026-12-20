import { useCallback, useEffect, useState } from 'react'
import { getApiErrorMessage } from '../services/api-client'

interface ApiQueryState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

/**
 * Minimal data-fetching hook bound to the API.
 * Aborts the in-flight request when dependencies change or the component unmounts.
 */
export function useApiQuery<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
): ApiQueryState<T> & { refetch: () => void } {
  const [state, setState] = useState<ApiQueryState<T>>({
    data: null,
    loading: true,
    error: null,
  })
  const [refreshToken, setRefreshToken] = useState(0)

  const refetch = useCallback(() => setRefreshToken((token) => token + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setState({ data: null, loading: true, error: null })

    fetcher(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data, loading: false, error: null })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            data: null,
            loading: false,
            error: getApiErrorMessage(error),
          })
        }
      })

    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetcher, refreshToken, ...deps])

  return { ...state, refetch }
}
