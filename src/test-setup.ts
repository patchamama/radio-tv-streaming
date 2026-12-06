import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'

// The app starts with word picking on; tests read plain text unless they ask for it.
// Loaded late, so that what a test mocks is already in place when the store brings its modules.
beforeEach(async () => (await import('./shared/vocabulary/store')).usePicking.setState({ on: false }))

afterEach(() => {
  cleanup()
  if (typeof localStorage !== "undefined") localStorage.clear()
})
