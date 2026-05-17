import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api.js'

const JournalContext = createContext(null)

export function JournalProvider({ children }) {
  const [journals, setJournals] = useState([])
  const [activeJournal, setActiveJournal] = useState(null)
  const [loadingJournals, setLoadingJournals] = useState(true)

  const fetchJournals = async () => {
    try {
      const { data } = await api.get('/journals')
      setJournals(data)
      const savedId = parseInt(localStorage.getItem('activeJournalId'))
      const saved = data.find(j => j.id === savedId)
      const def = data.find(j => j.is_default) || data[0]
      setActiveJournal(saved || def || null)
    } catch {
      // not logged in
    } finally {
      setLoadingJournals(false)
    }
  }

  useEffect(() => {
    if (localStorage.getItem('token')) fetchJournals()
    else setLoadingJournals(false)
  }, [])

  const switchJournal = (journal) => {
    setActiveJournal(journal)
    localStorage.setItem('activeJournalId', String(journal.id))
  }

  const addJournal = (journal) => {
    setJournals(prev => [...prev, journal])
    if (!activeJournal) {
      setActiveJournal(journal)
      localStorage.setItem('activeJournalId', String(journal.id))
    }
  }

  const removeJournal = (id) => {
    setJournals(prev => {
      const next = prev.filter(j => j.id !== id)
      if (activeJournal?.id === id) {
        const fallback = next[0] || null
        setActiveJournal(fallback)
        if (fallback) localStorage.setItem('activeJournalId', String(fallback.id))
        else localStorage.removeItem('activeJournalId')
      }
      return next
    })
  }

  return (
    <JournalContext.Provider value={{ journals, activeJournal, loadingJournals, switchJournal, addJournal, removeJournal, fetchJournals }}>
      {children}
    </JournalContext.Provider>
  )
}

export function useJournal() {
  return useContext(JournalContext)
}
