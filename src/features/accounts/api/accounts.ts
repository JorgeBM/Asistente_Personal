import { backend } from '@/lib/supabase/client'
import * as mock from './accounts.mock'
import * as remote from './accounts.remote'

const impl: typeof mock = backend === 'supabase' ? remote : mock
export const { listAccounts, connectAccount, syncMail, disconnectAccount, updateIgnoredSenders } = impl
