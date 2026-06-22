'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { DraftOutput } from '@/lib/schemas/draft'
import type { FindingInput, UnitCandidate } from '@/lib/schemas/shared'
import type { VapiSession } from '@/lib/vapi/config'
import { CaptureScreen } from '@/components/voice/CaptureScreen'
import { ReadbackScreen } from '@/components/voice/ReadbackScreen'
import { ResultScreen } from '@/components/voice/ResultScreen'
import type { MicState } from '@/components/voice/MicButton'

type Phase = 'capture' | 'readback' | 'result'

interface VapiInstance {
  start: (assistant?: string) => Promise<unknown>
  stop: () => void
  on: (event: string, listener: (payload: unknown) => void) => void
}

/**
 * Best-effort parse of a Vapi client-side tool-call message. The exact shape can
 * vary across @vapi-ai/web versions — verify against current Vapi docs before
 * relying on the voice path. The manual entry path does not depend on this.
 */
function extractDraftArgs(message: unknown): { unit_reference: string; findings: FindingInput[] } | null {
  if (typeof message !== 'object' || message === null) return null
  const msg = message as Record<string, unknown>
  if (msg.type !== 'tool-calls' && msg.type !== 'function-call') return null

  const rawCalls =
    (msg.toolCalls as unknown[] | undefined) ??
    (msg.toolCallList as unknown[] | undefined) ??
    (msg.functionCall ? [msg.functionCall] : [])

  for (const raw of rawCalls) {
    const call = raw as Record<string, unknown>
    const fn = (call.function ?? call) as Record<string, unknown>
    if (fn.name !== 'draft_inspection') continue
    const argsValue = fn.arguments ?? fn.parameters
    try {
      const args = typeof argsValue === 'string' ? JSON.parse(argsValue) : argsValue
      const parsed = args as { unit_reference?: string; findings?: FindingInput[] }
      if (parsed?.unit_reference && Array.isArray(parsed.findings)) {
        return { unit_reference: parsed.unit_reference, findings: parsed.findings }
      }
    } catch {
      return null
    }
  }
  return null
}

export default function InspectPage() {
  const [phase, setPhase] = useState<Phase>('capture')
  const [draft, setDraft] = useState<DraftOutput | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultMessage, setResultMessage] = useState('')
  const [micState, setMicState] = useState<MicState>('idle')
  const [transcript, setTranscript] = useState('')
  const [vapiSession, setVapiSession] = useState<VapiSession | null>(null)

  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())
  const vapiRef = useRef<VapiInstance | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/vapi/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: VapiSession | null) => {
        if (active) setVapiSession(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const voiceEnabled = Boolean(vapiSession?.publicKey && vapiSession?.assistantId)

  const runDraft = useCallback(async (unitReference: string, findings: FindingInput[]) => {
    setBusy(true)
    setError(null)
    setMicState('processing')
    try {
      const res = await fetch('/api/tools/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unit_reference: unitReference,
          findings,
          client_idempotency_key: idempotencyKeyRef.current,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not create the draft.')
      setDraft(data as DraftOutput)
      setPhase('readback')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the draft.')
    } finally {
      setBusy(false)
      setMicState('idle')
    }
  }, [])

  const confirm = useCallback(async () => {
    if (!draft || draft.status !== 'ok' || !draft.resolved_unit) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/tools/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm',
          client_idempotency_key: idempotencyKeyRef.current,
          resolved_unit_id: draft.resolved_unit.unit_id,
          findings: draft.findings,
          work_orders: draft.proposed_work_orders,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not save the inspection.')
      setResultMessage(data.spoken_result ?? 'Inspection saved.')
      setPhase('result')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the inspection.')
    } finally {
      setBusy(false)
    }
  }, [draft])

  const resetToCapture = useCallback(() => {
    idempotencyKeyRef.current = crypto.randomUUID()
    setDraft(null)
    setTranscript('')
    setError(null)
    setPhase('capture')
  }, [])

  const cancel = useCallback(async () => {
    if (draft && draft.status === 'ok' && draft.resolved_unit) {
      try {
        await fetch('/api/tools/commit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'cancel',
            client_idempotency_key: idempotencyKeyRef.current,
            resolved_unit_id: draft.resolved_unit.unit_id,
            findings: draft.findings,
            work_orders: [],
          }),
        })
      } catch {
        // best-effort rejected audit row; reset regardless
      }
    }
    resetToCapture()
  }, [draft, resetToCapture])

  const chooseCandidate = useCallback(
    (candidate: UnitCandidate) => {
      if (!draft) return
      runDraft(`${candidate.unit_label} at ${candidate.property_name}`, draft.findings)
    },
    [draft, runDraft],
  )

  const toggleMic = useCallback(async () => {
    if (!voiceEnabled || !vapiSession?.publicKey || !vapiSession.assistantId) return
    if (micState !== 'idle') {
      vapiRef.current?.stop()
      return
    }
    try {
      const VapiModule = await import('@vapi-ai/web')
      const Vapi = VapiModule.default
      const instance = new Vapi(vapiSession.publicKey) as unknown as VapiInstance
      vapiRef.current = instance
      instance.on('call-start', () => setMicState('listening'))
      instance.on('call-end', () => setMicState('idle'))
      instance.on('error', () => {
        setError('Voice connection error. Use manual entry below.')
        setMicState('idle')
      })
      instance.on('message', (payload) => {
        const m = payload as Record<string, unknown>
        if (m?.type === 'transcript' && m.transcriptType === 'final' && typeof m.transcript === 'string') {
          const text = m.transcript
          setTranscript((prev) => (prev ? `${prev} ${text}` : text))
        }
        const draftArgs = extractDraftArgs(payload)
        if (draftArgs) runDraft(draftArgs.unit_reference, draftArgs.findings)
      })
      await instance.start(vapiSession.assistantId)
    } catch {
      setError('Could not start voice. Use manual entry below.')
      setMicState('idle')
    }
  }, [voiceEnabled, vapiSession, micState, runDraft])

  return (
    <>
      {phase === 'capture' ? (
        <CaptureScreen
          voiceEnabled={voiceEnabled}
          micState={micState}
          transcript={transcript}
          busy={busy}
          error={error}
          onToggleMic={toggleMic}
          onSubmit={runDraft}
        />
      ) : null}

      {phase === 'readback' && draft ? (
        <>
          <ReadbackScreen
            draft={draft}
            busy={busy}
            onConfirm={confirm}
            onCancel={cancel}
            onChooseCandidate={chooseCandidate}
          />
          {error ? (
            <p role="alert" className="mt-3 text-sm font-medium text-cancel">
              {error}
            </p>
          ) : null}
        </>
      ) : null}

      {phase === 'result' ? <ResultScreen message={resultMessage} onNext={resetToCapture} /> : null}
    </>
  )
}
