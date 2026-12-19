/**
 * Hands a file to the user: the share sheet where it exists (on iPhone it can save to Files),
 * or a normal download. Returns false if the user cancels.
 */
export async function shareFile(name: string, content: string): Promise<boolean> {
  const file = new File([content], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      // Sharing can be blocked even if available. Fall through to the download.
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}
