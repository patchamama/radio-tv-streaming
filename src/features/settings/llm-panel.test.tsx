import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useLlm } from '../../shared/llm/config'
import { useSecrets } from '../../shared/secrets'
import { LlmSettings } from './LlmSettings'

const calls: string[] = []
beforeEach(() => {
  calls.length = 0
  usePrefs.setState({ lang: 'en' })
  useLlm.setState({ kind: 'off', url: '', model: '' })
  useSecrets.setState({ accounts: [] })
  vi.stubGlobal('fetch', async (url: string) => {
    calls.push(url)
    if (url.endsWith('/api/tags')) return Response.json({ models: [{ name: 'llama3.2' }, { name: 'o3' }] })
    if (url.endsWith('/models')) return Response.json({ data: [{ id: 'gpt-4o-mini' }, { id: 'o3' }] })
    return Response.json({ choices: [{ message: { content: '{"translation":"casa","sentence":"La casa es grande.","frequent":["casa"],"english":"house","examples":[]}' } }] })
  })
})
afterEach(() => vi.unstubAllGlobals())

it('is folded away until it is opened, and folds again', async () => {
  render(<LlmSettings />)
  expect(screen.queryByLabelText('Service')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show the model options' }))
  expect(screen.getByLabelText('Service')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Hide the model options' }))
  expect(screen.queryByLabelText('Service')).not.toBeInTheDocument()
})

it('gets the models of a server, takes one, and tests that the card comes back', async () => {
  render(<LlmSettings />)
  await userEvent.click(screen.getByRole('button', { name: 'Show the model options' }))
  await userEvent.selectOptions(screen.getByLabelText('Service'), 'ollama')
  await userEvent.type(screen.getByLabelText('Server address'), 'http://pc:11434/v1')
  await userEvent.click(screen.getByRole('button', { name: 'Get models' }))
  expect(await screen.findByText('2 models available')).toBeInTheDocument()
  await userEvent.selectOptions(screen.getByRole('listbox', { name: 'Choose a model' }), 'o3')
  expect(useLlm.getState().model).toBe('o3')
  await userEvent.click(screen.getByRole('button', { name: 'Test the model' }))
  expect(await screen.findByText(/It works: .Haus. → casa/)).toBeInTheDocument()
  expect(screen.getByText('Ready')).toBeInTheDocument()
})

it('keeps the key in the vault, and says why it cannot while the vault is locked', async () => {
  render(<LlmSettings />)
  await userEvent.click(screen.getByRole('button', { name: 'Show the model options' }))
  await userEvent.selectOptions(screen.getByLabelText('Service'), 'openai')
  act(() => useSecrets.setState({ accounts: null }))
  expect(screen.getByLabelText('Access key (API key)')).toBeDisabled()
  expect(screen.getByText(/Unlock the vault/)).toBeInTheDocument()
})
