const known = (label: string | undefined) => {
  try {
    return new TextDecoder(label ?? 'utf-8')
  } catch {
    return new TextDecoder()
  }
}

/** The text of a feed in the alphabet it is written in: not all of them use UTF-8. */
export async function readText(response: Response): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer())
  const named = /charset=["']?([\w-]+)/i.exec(response.headers.get('content-type') ?? '')?.[1]
  const declared = () => /^[^>]*?<\?xml[^>]*encoding=["']([\w-]+)/i.exec(String.fromCharCode(...bytes.subarray(0, 200)))?.[1]
  // A server that says nothing often adds "UTF-8" by itself, so the file has the last word then.
  const label = named && !/^utf-?8$/i.test(named) ? named : (declared() ?? named)
  return known(label).decode(bytes)
}
