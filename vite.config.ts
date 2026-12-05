import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  // Puerto fijo (Tauri, Fase 5). 3000 = "Site URL" por defecto de Supabase Auth: los enlaces
  // mágicos vuelven aquí sin configurar nada más (otros orígenes → Redirect URLs del panel).
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  clearScreen: false,
})
