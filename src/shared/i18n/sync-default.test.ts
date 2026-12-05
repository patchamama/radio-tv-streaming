import { usePrefs } from './prefs'

const migrate = (stored: object, version: number) => usePrefs.persist.getOptions().migrate!(stored, version) as { syncExtra: number }

it('lets the sound come 2 s after its text unless set otherwise', () => {
  expect(usePrefs.getInitialState().syncExtra).toBe(2)
  // Saved before this default existed: nothing added by hand moves to it.
  expect(migrate({ syncExtra: 0 }, 3).syncExtra).toBe(2)
  expect(migrate({ syncExtra: 5 }, 3).syncExtra).toBe(5)
  expect(migrate({ syncExtra: 0 }, 4).syncExtra).toBe(0)
})
