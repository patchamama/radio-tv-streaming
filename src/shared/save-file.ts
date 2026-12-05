/** Hands a file to the person's downloads. */
export function saveFile(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  // Some browsers read a large file after the click has returned.
  const address = a.href
  setTimeout(() => URL.revokeObjectURL(address), 60_000)
}
