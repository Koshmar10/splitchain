import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Fără globals, testing-library nu curăță singură DOM-ul între teste.
afterEach(cleanup)
