const express = require('express')
const cors = require('cors')
const { load, save } = require('./store')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())

function getData() {
  return load()
}

function persist(data) {
  save(data)
}

// In-memory state loaded from JSON (persisted on every mutation)
let state = getData()

function users() { return state.users }
function studyMaterials() { return state.studyMaterials }
function accommodations() { return state.accommodations }
function lostFound() { return state.lostFound }
function events() { return state.events }
function studyGroups() { return state.studyGroups }
function loginLog() { return state.loginLog || [] }
function notifications() { return state.notifications || [] }

function isAdmin(userId) {
  const u = state.users.find((x) => x.id === Number(userId))
  return u && u.role === 'admin'
}

// --- Auth ---

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {}
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required.' })
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters.' })
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(String(email))) {
    return res.status(400).json({ message: 'Please enter a valid email address.' })
  }

  const existing = state.users.find((u) => u.email === email)
  if (existing) {
    return res.status(409).json({ message: 'User with this email already exists.' })
  }

  const user = {
    id: state.nextUserId++,
    name,
    email,
    password,
    role: 'user',
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  }
  state.users.push(user)
  persist(state)

  const { password: _, ...safeUser } = user
  res.status(201).json(safeUser)
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {}
  const user = state.users.find((u) => u.email === email && u.password === password)

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' })
  }

  user.lastLoginAt = new Date().toISOString()
  if (!state.loginLog) state.loginLog = []
  state.loginLog.push({ userId: user.id, at: user.lastLoginAt })
  persist(state)

  const { password: _, ...safeUser } = user
  res.json(safeUser)
})

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body || {}
  const user = state.users.find((u) => u.email === email)
  const token = Math.random().toString(36).slice(2) + Date.now()
  if (!state.resetTokens) state.resetTokens = {}
  state.resetTokens[token] = { userId: user ? user.id : null, expires: Date.now() + 3600000 }
  persist(state)
  res.json({
    message: user
      ? 'If this email is registered, a reset link would be sent. Demo: use the link below.'
      : 'If this email is registered, a reset link would be sent.',
    demoResetLink: user ? `/reset-password?token=${token}` : null,
  })
})

app.post('/api/auth/reset-password', (req, res) => {
  const { token, password } = req.body || {}
  if (!token || !password || password.length < 6) {
    return res.status(400).json({ message: 'Token and password (min 6 chars) required.' })
  }
  const rec = state.resetTokens && state.resetTokens[token]
  if (!rec || rec.expires < Date.now()) {
    return res.status(400).json({ message: 'Invalid or expired reset link.' })
  }
  const user = state.users.find((u) => u.id === rec.userId)
  if (!user) {
    return res.status(400).json({ message: 'User not found.' })
  }
  user.password = password
  delete state.resetTokens[token]
  persist(state)
  res.json({ message: 'Password updated. You can log in now.' })
})

// --- Routes ---

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Campus Utility backend is running' })
})

// Study materials
app.get('/api/materials', (req, res) => {
  res.json(state.studyMaterials)
})

app.post('/api/materials', (req, res) => {
  const payload = req.body || {}
  const userId = payload.userId ? Number(payload.userId) : null
  const newItem = {
    id: state.studyMaterials.length + 1,
    title: payload.title || 'Untitled',
    category: payload.category || 'Book',
    course: payload.course || 'Unknown',
    semester: payload.semester || '1',
    condition: payload.condition || 'Good',
    type: payload.type || 'For Sale',
    price: payload.price || '₹0',
    owner: payload.owner || 'Anonymous',
    ownerContact: payload.ownerContact || '',
    imageUrl: payload.imageUrl || '',
    description: payload.description || '',
    postedByUserId: userId,
  }
  state.studyMaterials.push(newItem)
  persist(state)
  res.status(201).json(newItem)
})

app.delete('/api/materials/:id', (req, res) => {
  const id = Number(req.params.id)
  const index = state.studyMaterials.findIndex((item) => item.id === id)
  if (index === -1) return res.status(404).json({ message: 'Material not found.' })
  const [removed] = state.studyMaterials.splice(index, 1)
  persist(state)
  res.json(removed)
})

// Lost & Found
app.get('/api/lost-found', (req, res) => {
  res.json(state.lostFound)
})
app.post('/api/lost-found', (req, res) => {
  const payload = req.body || {}
  const userId = payload.userId ? Number(payload.userId) : null
  const item = {
    id: state.nextLostFoundId++,
    type: payload.type || 'found',
    title: payload.title || 'Untitled',
    description: payload.description || '',
    location: payload.location || '',
    contact: payload.contact || '',
    createdAt: new Date().toISOString().slice(0, 10),
    postedByUserId: userId,
  }
  state.lostFound.push(item)
  persist(state)
  res.status(201).json(item)
})

// Events
app.get('/api/events', (req, res) => {
  res.json(state.events)
})
app.post('/api/events', (req, res) => {
  const adminId = req.headers['x-user-id']
  if (!isAdmin(adminId)) return res.status(403).json({ message: 'Admin only' })
  const payload = req.body || {}
  const event = {
    id: state.nextEventId++,
    title: payload.title || 'Untitled Event',
    date: payload.date || '',
    time: payload.time || '',
    venue: payload.venue || '',
    description: payload.description || '',
  }
  state.events.push(event)
  if (!state.notifications) state.notifications = []
  state.notifications.push({
    id: Date.now(),
    userId: null,
    title: `New event: ${event.title}`,
    body: `${event.date}${event.time ? ` · ${event.time}` : ''}${event.venue ? ` · ${event.venue}` : ''}`,
    at: new Date().toISOString(),
    read: false,
  })
  persist(state)
  res.status(201).json(event)
})

app.delete('/api/events/:id', (req, res) => {
  const adminId = req.headers['x-user-id']
  if (!isAdmin(adminId)) return res.status(403).json({ message: 'Admin only' })
  const id = Number(req.params.id)
  const idx = state.events.findIndex((e) => e.id === id)
  if (idx === -1) return res.status(404).json({ message: 'Event not found' })
  const [removed] = state.events.splice(idx, 1)
  persist(state)
  res.json(removed)
})

// Study groups
app.get('/api/study-groups', (req, res) => {
  res.json(state.studyGroups)
})
app.post('/api/study-groups', (req, res) => {
  const payload = req.body || {}
  const userId = payload.userId ? Number(payload.userId) : null
  const group = {
    id: state.nextStudyGroupId++,
    subject: payload.subject || 'General',
    course: payload.course || '',
    semester: payload.semester || '',
    size: payload.size || 4,
    contact: payload.contact || '',
    description: payload.description || '',
    postedByUserId: userId,
    members: [],
  }
  state.studyGroups.push(group)
  persist(state)
  res.status(201).json(group)
})

// Join a group (requires X-User-Id)
app.post('/api/study-groups/:id/join', (req, res) => {
  const userId = Number(req.headers['x-user-id'])
  if (!userId) return res.status(401).json({ message: 'Unauthorized' })
  const id = Number(req.params.id)
  const group = state.studyGroups.find((g) => g.id === id)
  if (!group) return res.status(404).json({ message: 'Group not found' })

  if (!Array.isArray(group.members)) group.members = []
  if (group.members.includes(userId)) return res.json(group)

  if (group.members.length >= Number(group.size || 0)) {
    return res.status(400).json({ message: 'Group is full' })
  }

  group.members.push(userId)
  persist(state)
  res.json(group)
})

// Global search
app.get('/api/search', (req, res) => {
  const q = (req.query.q || '').toLowerCase().trim()
  if (!q) {
    return res.json({ materials: [], accommodations: [], lostFound: [], events: [], studyGroups: [] })
  }
  const materials = state.studyMaterials.filter(
    (m) =>
      m.title.toLowerCase().includes(q) ||
      (m.course && m.course.toLowerCase().includes(q)) ||
      (m.owner && m.owner.toLowerCase().includes(q))
  )
  const acc = state.accommodations.filter(
    (a) => a.name.toLowerCase().includes(q) || (a.facilities && a.facilities.join(' ').toLowerCase().includes(q))
  )
  const lf = state.lostFound.filter(
    (l) =>
      l.title.toLowerCase().includes(q) ||
      (l.description && l.description.toLowerCase().includes(q)) ||
      (l.location && l.location.toLowerCase().includes(q))
  )
  const ev = state.events.filter(
    (e) =>
      e.title.toLowerCase().includes(q) ||
      (e.description && e.description.toLowerCase().includes(q)) ||
      (e.venue && e.venue.toLowerCase().includes(q))
  )
  const sg = state.studyGroups.filter(
    (g) =>
      g.subject.toLowerCase().includes(q) ||
      (g.course && g.course.toLowerCase().includes(q)) ||
      (g.description && g.description.toLowerCase().includes(q))
  )
  res.json({ materials, accommodations: acc, lostFound: lf, events: ev, studyGroups: sg })
})

// My listings (for profile) – requires X-User-Id header
app.get('/api/users/me/listings', (req, res) => {
  const userId = Number(req.headers['x-user-id'])
  if (!userId) return res.status(401).json({ message: 'Unauthorized' })
  const materials = state.studyMaterials.filter((m) => m.postedByUserId === userId)
  const lost = state.lostFound.filter((l) => l.postedByUserId === userId)
  const groups = state.studyGroups.filter((g) => g.postedByUserId === userId)
  res.json({ materials, lostFound: lost, studyGroups: groups })
})

// Notifications – X-User-Id for "my" notifications
app.get('/api/notifications', (req, res) => {
  const userId = req.headers['x-user-id']
  const list = (state.notifications || []).filter(
    (n) => n.userId === null || n.userId === undefined || String(n.userId) === String(userId)
  )
  res.json(list.slice(-50))
})

app.post('/api/notifications', (req, res) => {
  const payload = req.body || {}
  if (!state.notifications) state.notifications = []
  state.notifications.push({
    id: Date.now(),
    userId: payload.userId ?? null,
    title: payload.title || 'Notification',
    body: payload.body || '',
    at: new Date().toISOString(),
    read: false,
  })
  persist(state)
  res.status(201).json(state.notifications[state.notifications.length - 1])
})

// Admin – requires X-User-Id header and user must be admin
app.get('/api/admin/users', (req, res) => {
  const adminId = req.headers['x-user-id']
  if (!isAdmin(adminId)) return res.status(403).json({ message: 'Admin only' })
  const list = state.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  }))
  res.json(list)
})

app.get('/api/admin/users/:id/activity', (req, res) => {
  const adminId = req.headers['x-user-id']
  if (!isAdmin(adminId)) return res.status(403).json({ message: 'Admin only' })
  const id = Number(req.params.id)
  const user = state.users.find((u) => u.id === id)
  if (!user) return res.status(404).json({ message: 'User not found' })
  const logins = (state.loginLog || []).filter((l) => l.userId === id)
  const materials = state.studyMaterials.filter((m) => m.postedByUserId === id)
  const lost = state.lostFound.filter((l) => l.postedByUserId === id)
  const groups = state.studyGroups.filter((g) => g.postedByUserId === id)
  res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt, lastLoginAt: user.lastLoginAt },
    logins,
    materials,
    lostFound: lost,
    studyGroups: groups,
  })
})

app.delete('/api/admin/users/:id', (req, res) => {
  const adminId = req.headers['x-user-id']
  if (!isAdmin(adminId)) return res.status(403).json({ message: 'Admin only' })
  const id = Number(req.params.id)
  if (id === Number(adminId)) return res.status(400).json({ message: 'Cannot delete yourself' })
  const idx = state.users.findIndex((u) => u.id === id)
  if (idx === -1) return res.status(404).json({ message: 'User not found' })
  state.users.splice(idx, 1)
  persist(state)
  res.json({ message: 'User deleted' })
})

// Accommodation (admin can add multiple photos)
app.get('/api/accommodations', (req, res) => {
  res.json(state.accommodations)
})

app.post('/api/accommodations', (req, res) => {
  const payload = req.body || {}
  const photos = Array.isArray(payload.photos) ? payload.photos : (payload.photos ? [].concat(payload.photos) : [])
  const newPlace = {
    id: state.accommodations.length + 1,
    name: payload.name || 'Untitled PG',
    distance: payload.distance || '0 km from campus',
    rent: payload.rent || '₹0 / month',
    occupancy: payload.occupancy || 'N/A',
    facilities: Array.isArray(payload.facilities) ? payload.facilities : [],
    contact: payload.contact || 'Not provided',
    photos: photos.filter(Boolean),
  }
  state.accommodations.push(newPlace)
  persist(state)
  res.status(201).json(newPlace)
})

app.delete('/api/accommodations/:id', (req, res) => {
  const id = Number(req.params.id)
  const index = state.accommodations.findIndex((place) => place.id === id)
  if (index === -1) return res.status(404).json({ message: 'Accommodation not found.' })
  const [removed] = state.accommodations.splice(index, 1)
  persist(state)
  res.json(removed)
})

// Chatbot endpoint – same rule-based logic as front-end, but from backend
function getChatbotReply(messageRaw) {
  const message = (messageRaw || '').toLowerCase()

  if (!message.trim()) {
    return "Please type a question about study materials, accommodation, or how to use Campus Utility."
  }

  if (message.includes('book') || message.includes('material') || message.includes('notes')) {
    return (
      'To find study materials, go to the “Study Materials” section. ' +
      'You can filter by course, semester, and category (books, instruments, calculators). ' +
      'Listings show whether items are for sale or donation, along with condition and contact details.'
    )
  }

  if (message.includes('accommodation') || message.includes('hostel') || message.includes('pg') || message.includes('room')) {
    return (
      'To explore accommodation, open the “Accommodation” page. ' +
      'You will see verified PGs and hostels near campus with rent, facilities, distance, and owner contact information. ' +
      'Use filters (budget, distance, occupancy) to shortlist options.'
    )
  }

  if (message.includes('what is campus utility') || message.includes('about project') || message.includes('about campus')) {
    return (
      'Campus Utility is a React-based student utility platform that promotes resource reuse and student support. ' +
      'It connects seniors and juniors for study material exchange, provides an accommodation assistance module, ' +
      'and integrates an AI chatbot to offer 24/7 guidance on using the platform.'
    )
  }

  if (message.includes('how to use') || message.includes('help')) {
    return (
      'You can navigate using the top menu. "Study Materials" lets you browse or post items. ' +
      '"Accommodation" helps you compare PG/hostel options. The chatbot answers FAQs and guides you step-by-step.'
    )
  }

  if (message.includes('technology') || message.includes('tech stack') || message.includes('built with')) {
    return (
      'Campus Utility is built with React and TypeScript on top of Vite for fast development. ' +
      'Tailwind CSS is used for a modern, responsive UI, and React Router manages client-side navigation between modules. ' +
      'This chatbot is implemented as a rule-based assistant inside the React front-end, with an optional backend endpoint.'
    )
  }

  return (
    "I'm a rule-based backend chatbot endpoint. I can help you with questions about study materials, accommodation, " +
    'or the architecture of this project. Try asking, for example: "How do I find books?" or "Explain the tech stack."'
  )
}

app.post('/api/chat', (req, res) => {
  const { message } = req.body || {}
  const reply = getChatbotReply(message || '')
  res.json({ reply })
})

app.listen(PORT, () => {
  console.log(`Campus Utility backend running on http://localhost:${PORT}`)
})

