const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Fixed identifiers: installing a newer profile replaces the former one instead of adding another icon.
const IDENTIFIER = 'com.github.patchamama.radiotv'
const PROFILE = '6F0B6C1E-3B7A-4E57-9C57-5E8C2B3A9D10'
const CLIP = 'A3D4F7B2-91C8-4C2D-8E6A-0F5B7D1C4E22'

/** An iOS configuration profile that adds the site to the home screen as a full screen app. */
export function webClip({ url, label, icon }: { url: string; label: string; icon: Buffer }): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
      <key>IsRemovable</key>
      <true/>
      <key>Icon</key>
      <data>${icon.toString('base64')}</data>
      <key>Label</key>
      <string>${escape(label)}</string>
      <key>URL</key>
      <string>${escape(url)}</string>
      <key>PayloadIdentifier</key>
      <string>${IDENTIFIER}.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>${CLIP}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
    </dict>
  </array>
  <key>PayloadDisplayName</key>
  <string>${escape(label)}</string>
  <key>PayloadDescription</key>
  <string>Adds ${escape(label)} to the home screen.</string>
  <key>PayloadIdentifier</key>
  <string>${IDENTIFIER}</string>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${PROFILE}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`
}
