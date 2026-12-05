import { decodeBytes } from '../text'

/** The text of an answer in the alphabet it is written in: not all of them use UTF-8. */
export async function readText(response: Response): Promise<string> {
  return decodeBytes(new Uint8Array(await response.arrayBuffer()), response.headers.get('content-type') ?? '')
}
