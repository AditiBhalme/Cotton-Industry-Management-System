import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Prevent DF0045 EPERM error when writing to ~/.devframe/instances on Windows
process.env.DEVFRAME_DISABLE_INSTANCE_REGISTRY ??= '1'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
})
