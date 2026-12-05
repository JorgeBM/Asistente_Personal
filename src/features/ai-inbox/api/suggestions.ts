import { backend } from '@/lib/supabase/client'
import * as mock from './suggestions.mock'
import * as remote from './suggestions.remote'

const impl: typeof mock = backend === 'supabase' ? remote : mock
export const { listPendingSuggestions, getSuggestion, approveSuggestion, dismissSuggestion, undoDecision } =
  impl
