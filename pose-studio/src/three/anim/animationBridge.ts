type CaptureHandler = () => void

let captureHandler: CaptureHandler | null = null

export function setAnimationCaptureHandler(
  handler: CaptureHandler | null,
): void {
  captureHandler = handler
}

export function captureAnimationForManualEdit(): void {
  captureHandler?.()
}
