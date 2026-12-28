import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_ANALYSIS_DURATION_SECONDS,
  MAX_ANALYSIS_FILE_BYTES,
  analysisDurationError,
  analysisFileSizeError
} from './audioGuards.js'

test('files at or under the size limit are accepted', () => {
  assert.equal(analysisFileSizeError({ size: 1024 }), null)
  assert.equal(
    analysisFileSizeError({ size: MAX_ANALYSIS_FILE_BYTES }),
    null
  )
  assert.equal(analysisFileSizeError(null), null)
  assert.equal(analysisFileSizeError({}), null)
})

test('oversized files get an actionable error', () => {
  const message = analysisFileSizeError({
    size: MAX_ANALYSIS_FILE_BYTES + 1
  })
  assert.match(message, /under 50 MB/)
})

test('recordings at or under the duration limit are accepted', () => {
  assert.equal(analysisDurationError({ duration: 60 }), null)
  assert.equal(
    analysisDurationError({ duration: MAX_ANALYSIS_DURATION_SECONDS }),
    null
  )
  assert.equal(analysisDurationError({}), null)
  assert.equal(analysisDurationError(null), null)
})

test('overlong recordings get an actionable error', () => {
  const message = analysisDurationError({ duration: 11 * 60 })
  assert.match(message, /11 minutes/)
  assert.match(message, /10 minutes or less/)
})
