import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { buildBackup } from './backup'
import { TickerSection } from './TickerSection'

beforeEach(() => usePrefs.setState({ lang: 'en', ticker: true, tickerSpeed: 'normal' }))

it('switches the headlines line off and chooses its speed, and backs both up', async () => {
  render(<TickerSection />)
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Speed of the headlines' }), 'fast')
  await userEvent.click(screen.getByRole('checkbox', { name: 'Show headlines under the player' }))
  expect(usePrefs.getState()).toMatchObject({ ticker: false, tickerSpeed: 'fast' })
  expect(buildBackup().settings).toMatchObject({ ticker: false, tickerSpeed: 'fast' })
})
