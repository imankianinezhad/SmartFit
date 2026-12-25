import { copyFileSync } from 'node:fs'

// The workout app is the front page; nutrition lives in dist/nutrition.
copyFileSync('workout/index.html', 'dist/index.html')
