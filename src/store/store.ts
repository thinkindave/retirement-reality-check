import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppState, AppActions } from './types'
import { DEFAULT_STATE } from './defaults'

type Store = AppState & AppActions

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...DEFAULT_STATE,

      setHouseholdSize: (size) => set({ householdSize: size }),
      setPerson1: (p) => set(s => ({ person1: { ...s.person1, ...p } })),
      setPerson2: (p) => set(s => ({ person2: { ...s.person2, ...p } })),
      setMortgage: (m) => set(s => ({ mortgage: { ...s.mortgage, ...m } })),
      setBudget: (budget) => set({ budget }),
      setAssumptions: (a) => set(s => ({ assumptions: { ...s.assumptions, ...a } })),
      setResultsVisible: (v) => set({ resultsVisible: v }),

      clearData: () => set(DEFAULT_STATE),

      exportJSON: () => {
        const { resultsVisible: _rv, ...data } = get()
        return JSON.stringify(data, null, 2)
      },

      importJSON: (json) => {
        try {
          const data = JSON.parse(json)
          set({ ...DEFAULT_STATE, ...data, resultsVisible: false })
        } catch {
          // invalid JSON — ignore silently
        }
      },
    }),
    { name: 'retirement-reality-check' }
  )
)
