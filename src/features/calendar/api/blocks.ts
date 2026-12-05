import { backend } from '@/lib/supabase/client'
import * as mock from './blocks.mock'
import * as remote from './blocks.remote'

const impl: typeof mock = backend === 'supabase' ? remote : mock
export const { listBlocks, insertBlock, updateBlock } = impl
