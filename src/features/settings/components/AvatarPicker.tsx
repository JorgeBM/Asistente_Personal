import { useRef } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar } from '@/components/common/Avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { squareThumbnail } from '@/lib/image'
import { useProfile, useUpdateProfile } from '../hooks/useSettings'

/** Foto de perfil: se reduce en el dispositivo a 128 px antes de guardarla en el perfil. */
export function AvatarPicker({ fallbackName }: { fallbackName: string }) {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const input = useRef<HTMLInputElement>(null)

  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      update.mutate({ avatar_url: await squareThumbnail(file) })
    } catch (e) {
      toast.error('No se pudo usar esa imagen', { description: (e as Error).message })
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Cambiar foto de perfil"
          className="focus-visible:ring-ring group relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          <Avatar
            src={profile?.avatar_url}
            name={profile?.display_name || fallbackName}
            className="size-11"
          />
          <span className="bg-surface-raised border-border text-muted-foreground group-hover:text-foreground absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border">
            <Camera className="size-3" />
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => input.current?.click()}>
            <Camera /> {profile?.avatar_url ? 'Cambiar foto' : 'Subir foto'}
          </DropdownMenuItem>
          {profile?.avatar_url && (
            <DropdownMenuItem onSelect={() => update.mutate({ avatar_url: null })}>
              <Trash2 /> Quitar foto
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
