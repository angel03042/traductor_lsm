import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import { validateVocabulary } from './src/data/recognizer.js'

const vocabFilePath = fileURLToPath(new URL('./src/data/sena-vocabulario.json', import.meta.url))
const vocabBackupPath = fileURLToPath(new URL('./src/data/sena-vocabulario.backup.json', import.meta.url))
const MAX_PAYLOAD_BYTES = 15 * 1024 * 1024 // Límite estricto de 15 MB

const SECURITY_HEADERS = {
  'Permissions-Policy': 'camera=(self), microphone=(self), fullscreen=(self), geolocation=()',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
}

function vocabularyDiskPlugin() {
  return {
    name: 'sena-vocabulary-disk-sync',
    configureServer(server) {
      server.middlewares.use('/api/vocabulary', (req, res, next) => {
        if (req.method === 'GET') {
          try {
            const content = fs.readFileSync(vocabFilePath, 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Cache-Control', 'no-store')
            res.end(content)
          } catch {
            res.statusCode = 404
            res.end(JSON.stringify({ error: 'Vocabulario no encontrado' }))
          }
          return
        }

        if (req.method === 'POST') {
          // Proteger contra peticiones externas o sin cabecera explícita del Modo Creador
          const isCreatorHeader = req.headers['x-sena-creator'] === '1'
          const contentType = String(req.headers['content-type'] || '')
          if (!isCreatorHeader || !contentType.includes('application/json')) {
            res.statusCode = 403
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Escritura permitida solo desde Modo Creador.' }))
            return
          }

          let body = ''
          let totalBytes = 0
          let aborted = false

          req.on('data', chunk => {
            totalBytes += chunk.length
            if (totalBytes > MAX_PAYLOAD_BYTES) {
              aborted = true
              res.statusCode = 413
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'El vocabulario excede el límite permitido de 15 MB.' }))
              req.destroy()
              return
            }
            body += chunk
          })

          req.on('end', () => {
            if (aborted) return
            try {
              const parsed = JSON.parse(body)
              // Validación estricta del esquema y coordenadas en el servidor antes de tocar el disco
              const cleanWords = validateVocabulary(parsed)
              const cleanPayload = { version: 1, words: cleanWords }

              fs.mkdirSync(path.dirname(vocabFilePath), { recursive: true })
              // Crear respaldo automático del archivo anterior antes de sobrescribir
              if (fs.existsSync(vocabFilePath)) {
                fs.copyFileSync(vocabFilePath, vocabBackupPath)
              }
              fs.writeFileSync(vocabFilePath, JSON.stringify(cleanPayload, null, 2), 'utf-8')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ ok: true }))
            } catch (err) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: err.message || 'Formato de vocabulario inválido.' }))
            }
          })
          return
        }

        next()
      })
    }
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    tailwindcss(),
    ...(mode !== 'http' ? [basicSsl()] : []),
    vocabularyDiskPlugin()
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@vits-piper': fileURLToPath(
        new URL('./node_modules/@diffusionstudio/vits-web/dist/piper-DeOu3H9E.js', import.meta.url)
      )
    }
  },
  server: {
    host: true,
    port: 4173,
    headers: SECURITY_HEADERS,
    watch: {
      ignored: [
        '**/src/data/sena-vocabulario.json',
        '**/src/data/sena-vocabulario.backup.json'
      ]
    }
  },
  preview: {
    headers: SECURITY_HEADERS
  },
  worker: {
    format: 'es'
  }
}))
