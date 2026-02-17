import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { API_BASE } from '../api'

const categories = ['Book', 'Instrument', 'Calculator', 'Notes'] as const
const types = ['For Sale', 'Donation'] as const

interface Material {
  id: number
  title: string
  category: string
  course: string
  semester: string
  condition: string
  type: 'For Sale' | 'Donation'
  price: string
  owner: string
  ownerContact?: string
  imageUrl?: string
  description?: string
}

type ViewMode = 'browse' | 'add'

export function Resources() {
  const { user } = useAuth()
  const [view, setView] = useState<ViewMode>('browse')
  const [items, setItems] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<'All' | (typeof categories)[number]>('All')
  const [typeFilter, setTypeFilter] = useState<'All' | (typeof types)[number]>('All')
  const [query, setQuery] = useState('')

  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<(typeof categories)[number]>('Book')
  const [course, setCourse] = useState('')
  const [semester, setSemester] = useState('')
  const [condition, setCondition] = useState('')
  const [type, setType] = useState<(typeof types)[number]>('For Sale')
  const [price, setPrice] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [description, setDescription] = useState('')
  const [ownerName, setOwnerName] = useState(user?.name ?? '')
  const [ownerContact, setOwnerContact] = useState('')

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch(`${API_BASE}/api/materials`)
        if (!response.ok) {
          throw new Error('Failed to load materials from backend')
        }
        const data: Material[] = await response.json()
        setItems(data)
      } catch (err) {
        console.error(err)
        setError('Unable to reach backend. Please make sure the server is running.')
      } finally {
        setLoading(false)
      }
    }

    fetchMaterials()
  }, [])

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    setSaving(true)

    try {
      const payload = {
        title,
        category,
        course,
        semester,
        condition,
        type,
        price: type === 'Donation' ? 'Free' : price || '₹0',
        owner: ownerName || (user?.name ?? 'Anonymous'),
        ownerContact,
        imageUrl,
        description,
        userId: user?.id,
      }

      const response = await fetch(`${API_BASE}/api/materials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error('Failed to save resource.')
      }

      const created: Material = await response.json()
      setItems((prev) => [...prev, created])

      setTitle('')
      setCourse('')
      setSemester('')
      setCondition('')
      setType('For Sale')
      setPrice('')
      setImageUrl('')
      setDescription('')
      setOwnerName(user?.name ?? '')
      setOwnerContact('')
      setView('browse')
    } catch (err) {
      setFormError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const filteredItems = items.filter((item) => {
    const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter
    const matchesType = typeFilter === 'All' || item.type === typeFilter
    const text = `${item.title} ${item.course} ${item.semester} ${item.owner}`.toLowerCase()
    const matchesQuery = !query.trim() || text.includes(query.toLowerCase())
    return matchesCategory && matchesType && matchesQuery
  })

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Resources
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sell, donate, or browse study materials.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 text-xs shadow-sm">
          <button
            type="button"
            onClick={() => setView('browse')}
            className={`rounded-full px-3 py-1.5 font-medium ${
              view === 'browse' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            Browse
          </button>
          <button
            type="button"
            onClick={() => setView('add')}
            className={`rounded-full px-3 py-1.5 font-medium ${
              view === 'add' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            Add Resource
          </button>
        </div>
      </header>

      {view === 'add' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-800 sm:text-sm shadow-sm">
          <form onSubmit={handleAdd} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-slate-700 dark:text-slate-300">Item title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                  placeholder="e.g. Engineering Mathematics – 3rd Sem"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700 dark:text-slate-300">Course</label>
                  <input
                    type="text"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                    placeholder="e.g. B.E. CSE"
                  />
                </div>
                <div className="w-24">
                  <label className="mb-1 block text-slate-700 dark:text-slate-300">Semester</label>
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                    placeholder="3"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as (typeof categories)[number])}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700 dark:text-slate-300">Condition</label>
                  <input
                    type="text"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                    placeholder="Like New / Good / Used"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700 dark:text-slate-300">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as (typeof types)[number])}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {types.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700 dark:text-slate-300">
                    Price {type === 'Donation' && '(will be shown as Free)'}
                  </label>
                  <input
                    type="text"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    disabled={type === 'Donation'}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100"
                    placeholder="e.g. ₹400"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-slate-700">Image URL</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                  placeholder="Paste a link to the item photo"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-700">Short description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                  placeholder="Mention highlights, usage, and any important details."
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700">Your name</label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-slate-700">Contact (phone / email)</label>
                  <input
                    type="text"
                    value={ownerContact}
                    onChange={(e) => setOwnerContact(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setView('browse')}
                  className="rounded-full border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {saving ? 'Saving…' : 'Save resource'}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {view === 'browse' && (
        <>
          <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
              <select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(event.target.value as 'All' | (typeof categories)[number])
                }
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 outline-none"
              >
                <option value="All">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as 'All' | (typeof types)[number])
                }
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 outline-none"
              >
                <option value="All">Sale + Donation</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by title, course, semester, or seller..."
                className="mt-1 w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400 sm:text-sm"
              />
            </div>
          </section>

          {loading && (
            <p className="text-sm text-slate-500">Loading resources from backend…</p>
          )}
          {error && !loading && <p className="text-xs text-amber-300">{error}</p>}

          <section className="grid gap-4 md:grid-cols-2">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/80"
              >
                <div className="flex gap-3">
                    {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="hidden h-24 w-24 flex-shrink-0 rounded-xl object-cover sm:block"
                    />
                    ) : (
                    <div className="hidden h-24 w-24 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400 sm:flex">
                      No image
                    </div>
                  )}
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {item.course} • Semester {item.semester}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Category: {item.category} • Condition: {item.condition}
                    </p>
                    {item.description && (
                      <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs sm:text-sm">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-medium ${
                      item.type === 'Donation'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                        : 'bg-blue-500/10 text-blue-300 border border-blue-500/40'
                    }`}
                  >
                    {item.type === 'Donation' ? 'Donation' : `For Sale • ${item.price}`}
                  </span>
                  <div className="text-right text-[11px] text-slate-500">
                    <p>Seller: {item.owner}</p>
                    {item.ownerContact && <p>Contact: {item.ownerContact}</p>}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2 text-[11px]">
                  <button
                    type="button"
                    className="rounded-full border border-slate-300 px-3 py-1 text-slate-700 hover:bg-slate-100"
                  >
                    View details
                  </button>
                  <button
                    type="button"
                    disabled
                    className="rounded-full bg-slate-200 px-3 py-1 font-medium text-slate-700 disabled:cursor-not-allowed"
                  >
                    Payment (coming soon)
                  </button>
                </div>
              </article>
            ))}

            {!loading && filteredItems.length === 0 && (
              <p className="text-sm text-slate-500">
                No resources match your filters yet. Try changing the filters or add a new resource.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}

