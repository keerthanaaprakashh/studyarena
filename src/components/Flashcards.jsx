import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const INPUT =
  'w-full px-4 py-2 rounded-lg bg-slate-800 outline-none focus:ring-2 focus:ring-violet-500'
const BUTTON =
  'px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 cursor-pointer'

function Flashcards() {
  const [cards, setCards] = useState([])
  const [deck, setDeck] = useState('All')
  const [form, setForm] = useState({ deck: '', front: '', back: '' })
  const [position, setPosition] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let ignore = false

    supabase
      .from('flashcards')
      .select('id, deck, front, back, known')
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (ignore) return
        if (error) {
          setError(error.message)
          return
        }
        setCards(data)
      })

    return () => {
      ignore = true
    }
  }, [refresh])

  const decks = [...new Set(cards.map((card) => card.deck))]
  const activeDeck = decks.includes(deck) ? deck : 'All'
  const inDeck = cards.filter(
    (card) => activeDeck === 'All' || card.deck === activeDeck,
  )
  const queue = inDeck.filter((card) => !card.known)
  const current = queue.length ? queue[position % queue.length] : null

  async function run(query) {
    setError('')
    const { error } = await query
    if (error) setError(error.message)
    else setRefresh((count) => count + 1)
    return !error
  }

  async function addCard(event) {
    event.preventDefault()
    const front = form.front.trim()
    const back = form.back.trim()
    if (!front || !back) return

    const saved = await run(
      supabase
        .from('flashcards')
        .insert({ deck: form.deck.trim() || 'General', front, back }),
    )
    if (saved) setForm({ ...form, front: '', back: '' })
  }

  function chooseDeck(name) {
    setDeck(name)
    setPosition(0)
    setFlipped(false)
  }

  function again() {
    setFlipped(false)
    setPosition((position % queue.length) + 1)
  }

  function gotIt() {
    setFlipped(false)
    run(
      supabase.from('flashcards').update({ known: true }).eq('id', current.id),
    )
  }

  function restart() {
    setPosition(0)
    setFlipped(false)
    run(
      supabase
        .from('flashcards')
        .update({ known: false })
        .in(
          'id',
          inDeck.map((card) => card.id),
        ),
    )
  }

  return (
    <div className="mt-6">
      <h2 className="font-bold text-lg mb-3">Flashcards</h2>

      {decks.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {['All', ...decks.filter((name) => name !== 'All')].map((name) => (
            <button
              key={name}
              onClick={() => chooseDeck(name)}
              className={`px-4 py-1 rounded-full text-sm cursor-pointer ${
                activeDeck === name ? 'bg-violet-600' : 'bg-slate-800'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {current && (
        <div className="mt-4">
          <button
            key={`${current.id}-${flipped}`}
            onClick={() => setFlipped(!flipped)}
            className="flip-in w-full min-h-44 p-6 rounded-3xl bg-slate-800 border-2 border-slate-700 cursor-pointer"
          >
            <span className="block text-xs text-slate-400">
              {flipped ? 'Answer' : 'Question'} (tap to flip)
            </span>
            <span className="block mt-3 text-xl font-bold whitespace-pre-wrap break-words">
              {flipped ? current.back : current.front}
            </span>
          </button>
          <div className="flex justify-center gap-3 mt-3">
            <button
              onClick={again}
              className="px-6 py-2 rounded-lg bg-slate-800 cursor-pointer"
            >
              Again
            </button>
            <button onClick={gotIt} className={BUTTON}>
              Got it
            </button>
          </div>
          <p className="mt-2 text-center text-sm text-slate-400">
            {queue.length} to learn, {inDeck.length - queue.length} known
          </p>
        </div>
      )}

      {!current && inDeck.length > 0 && (
        <div className="mt-4 text-center">
          <p className="font-bold">Deck complete. Purrfect!</p>
          <button onClick={restart} className={`${BUTTON} mt-3`}>
            Study again
          </button>
        </div>
      )}

      {cards.length === 0 && (
        <p className="text-slate-400">No cards yet. Add your first one below.</p>
      )}

      <form onSubmit={addCard} className="mt-8 space-y-2">
        <h3 className="font-bold">New card</h3>
        <input
          list="deck-list"
          placeholder="Deck (for example: Maths)"
          value={form.deck}
          onChange={(e) => setForm({ ...form, deck: e.target.value })}
          maxLength={30}
          className={INPUT}
        />
        <datalist id="deck-list">
          {decks.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <textarea
          placeholder="Question"
          value={form.front}
          onChange={(e) => setForm({ ...form, front: e.target.value })}
          maxLength={300}
          rows={2}
          required
          className={INPUT}
        />
        <textarea
          placeholder="Answer"
          value={form.back}
          onChange={(e) => setForm({ ...form, back: e.target.value })}
          maxLength={600}
          rows={3}
          required
          className={INPUT}
        />
        <button type="submit" className={BUTTON}>
          Add card
        </button>
      </form>

      {error && <p className="mt-2 text-amber-400">{error}</p>}

      <ul className="mt-6 space-y-2">
        {inDeck.map((card) => (
          <li
            key={card.id}
            className="flex justify-between gap-3 bg-slate-800 rounded-xl px-4 py-2"
          >
            <span className="min-w-0 break-words">{card.front}</span>
            <button
              onClick={() =>
                run(supabase.from('flashcards').delete().eq('id', card.id))
              }
              className="text-sm text-red-400 cursor-pointer"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default Flashcards