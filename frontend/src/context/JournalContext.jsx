import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../api.js'

const JournalContext = createContext(null)

export function JournalProvider({ children }) {
  const [journals, setJournals] = useState([])
  const [activeJournal, setActiveJournal] = useState(null)
  const [loadingJournals, setLoadingJournals] = useState(true)

  const fetchJournals = useCallback(async () => {
    try {
      const { data } = await api.get('/journals')
      setJournals(data)
      setActiveJournal(prev => {
        // Keep current selection if still valid
        if (prev && data.find(j => j.id === prev.id)) return prev
        return data[0] ?? null
      })
    } catch (e) {
      console.error('Failed to fetch journals', e)
    } finally {
      setLoadingJournals(false)
    }
  }, [])

  useEffect(() => {
    fetchJournals()
  }, [fetchJournals])

  const switchJournal = useCallback((journal) => {
    setActiveJournal(journal)
  }, [])

  const addJournal = useCallback(async (journalData) => {
    const { data } = await api.post('/journals', journalData)
    setJournals(prev => [...prev, data])
    setActiveJournal(data)
    return data
  }, [])

  const removeJournal = useCallback(async (journalId) => {
    await api.delete(`/journals/${journalId}`)
    setJournals(prev => {
      const updated = prev.filter(j => j.id !== journalId)
      setActiveJournal(curr => {
        if (curr?.id === journalId) return updated[0] ?? null
        return curr
      })
      return updated
    })
  }, [])

  return (
    <JournalContext.Provider value={{
      journals,
      activeJournal,
      loadingJournals,
      fetchJournals,
      switchJournal,
      addJournal,
      removeJournal,
    }}>
      {children}
    </JournalContext.Provider>
  )
}

export function useJournal() {
  const ctx = useContext(JournalContext)
  if (!ctx) throw new Error('useJournal must be used inside JournalProvider')
  return ctx
}
