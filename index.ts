import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'
import { wordlists } from 'bip39'
import os from 'node:os'
import path from 'node:path'

function choose<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function genName(words: number, maxNum: number): string {
  const parts: string[] = []
  for (let i = 0; i < words; i++) {
    parts.push(choose(wordlists.EN))
  }
  parts.push(`${Math.floor(Math.random() * (maxNum + 1))}`)
  return parts.join('-')
}

const CONFIG = {
  words: 3,
  maxNum: 9999,
  baseDir: os.tmpdir(),
} as const

export default function (pi: ExtensionAPI) {
  let tempDirAbs: string | null = null
  let injected = false

  pi.on('session_start', async (_, ctx) => {
    const tempDirName = genName(CONFIG.words, CONFIG.maxNum)

    injected = false
    tempDirAbs = path.join(CONFIG.baseDir, tempDirName)

    if (ctx.hasUI) {
      ctx.ui.notify(`Temp dir for this session: ${tempDirAbs}`, 'info')
    }
  })

  pi.on('before_agent_start', async () => {
    if (injected || !tempDirAbs) return

    injected = true

    return {
      message: {
        customType: 'pi-auto-temp-dir',
        content: [
          '---',
          `NOTE: For this session, use \`${tempDirAbs}\` if you need to create or store temporary files.`,
          'Create this directory on-demand at your discretion.',
          '---',
        ].join('\n'),
        display: true,
      },
    }
  })

  pi.on('session_shutdown', async () => {
    tempDirAbs = null
    injected = false
  })
}
