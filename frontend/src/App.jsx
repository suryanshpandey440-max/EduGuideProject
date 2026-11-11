import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Bookmark, Brain, BriefcaseBusiness, CalendarCheck, Check, ChevronDown, ChevronRight, CircleHelp, Compass, GraduationCap, LayoutDashboard, LogOut, Menu, MessageCircle, Search, Send, Settings, Sparkles, Target, TrendingUp, Users, X } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api from './api'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Career assessment', icon: Brain, path: '/assessment' },
  { label: 'Career explorer', icon: Compass, path: '/careers' },
  { label: 'Course explorer', icon: GraduationCap, path: '/explore' },
  { label: 'College explorer', icon: Users, path: '/colleges' },
  { label: 'My roadmap', icon: TrendingUp, path: '/roadmap' },
  { label: 'Study materials', icon: BookOpen, path: '/materials' },
  { label: 'Bookmarks', icon: Bookmark, path: '/bookmarks' },
  { label: 'To-do planner', icon: CalendarCheck, path: '/planner' },
]
const questions = [
  { group: 'Interests', question: 'Which activity sounds most satisfying?', options: ['Solving a tricky logic problem', 'Helping someone learn or feel better', 'Designing something people can use', 'Organizing a team project'] },
  { group: 'Strengths', question: 'What do people most often rely on you for?', options: ['Making sense of numbers and patterns', 'Listening and explaining clearly', 'Thinking creatively and visually', 'Planning and taking initiative'] },
  { group: 'Learning style', question: 'Which kind of challenge would you choose?', options: ['Build an app that fixes a real problem', 'Explore how the human body works', 'Shape a brand or digital experience', 'Turn a small idea into a business'] },
  { group: 'Work preferences', question: 'Which environment brings out your best?', options: ['A focused lab or engineering team', 'A people-first, collaborative setting', 'A creative studio with room to experiment', 'A fast-moving team with clear goals'] },
]
const careerNames = ['Software developer', 'Healthcare professional', 'Product designer', 'Business analyst']

function App() {
  const [user, setUser] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [tasks, setTasks] = useState([])
  const [bookmarks, setBookmarks] = useState([])
  const [notice, setNotice] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const isLanding = location.pathname === '/'

  useEffect(() => {
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => {})
  }, [])
  useEffect(() => {
    if (!user) return
    api.get('/todos').then(({ data }) => setTasks(data.todos)).catch(() => {})
    api.get('/bookmarks').then(({ data }) => setBookmarks(data.bookmarks || [])).catch(() => {})
  }, [user])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2800)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function logout() {
    try { await api.post('/auth/logout') } catch {}
    setUser(null); navigate('/')
  }
  function toggleBookmark(item) {
    if (!user) { setNotice('Sign in to save items to your account.'); return }
    const exists = bookmarks.some((bookmark) => bookmark.title === item.title)
    const next = exists ? bookmarks.filter((bookmark) => bookmark.title !== item.title) : [...bookmarks, item]
    setBookmarks(next)
    if (user) {
      if (exists) api.delete(`/bookmarks/${encodeURIComponent(item.title)}`).catch(() => setNotice('Could not update your saved items.'))
      else api.post('/bookmarks', { title: item.title, type: item.type, description: item.description }).catch(() => setNotice('Could not save this item.'))
    } else setNotice(exists ? 'Removed from your saved items.' : 'Sign in to sync saved items across devices.')
  }
  const shared = { user, tasks, setTasks, bookmarks, toggleBookmark, setNotice }

  return <>
    {isLanding ? <Landing onStart={() => navigate('/login')} onExplore={() => navigate('/careers')} /> : <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Link className="brand" to="/dashboard"><span className="brand-icon"><Compass size={20} /></span><span>edu<span>guide</span></span></Link>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">{navigation.map(({ label, icon: Icon, path }) => <Link key={path} to={path} onClick={() => setMenuOpen(false)} className={`nav-link ${location.pathname === path ? 'nav-active' : ''}`}><Icon size={18} /><span>{label}</span>{path === '/assessment' && <span className="nav-new">NEW</span>}</Link>)}</nav>
        <div className="sidebar-bottom"><div className="mentor-card"><div className="mentor-glow"><Sparkles size={18} /></div><strong>A little guidance<br />goes a long way.</strong><p>Ask EduGuide AI whenever you need a nudge.</p><button onClick={() => setChatOpen(true)}>Talk to your guide <ArrowRight size={14} /></button></div><button className="nav-link" onClick={() => navigate('/settings')}><Settings size={18} /> Settings</button>{user && <button className="nav-link signout" onClick={logout}><LogOut size={18} /> Sign out</button>}</div>
      </aside>
      {menuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>{navigation.find((item) => item.path === location.pathname)?.label || 'Your guide'}</strong></div><div className="top-actions"><button className="help-link" onClick={() => setChatOpen(true)}><CircleHelp size={16} /> Help</button><span className="top-divider" /><div className="user-menu"><div className="avatar">{user?.name?.[0]?.toUpperCase() || 'S'}</div><div className="user-name">{user?.name?.split(' ')[0] || 'Student'}<small>{user?.educationLevel || 'Class 12 student'}</small></div><ChevronDown size={15} /></div></div></header>
        <div className="page-wrap"><Routes><Route path="/dashboard" element={<Dashboard {...shared} />} /><Route path="/assessment" element={<Assessment {...shared} />} /><Route path="/careers" element={<Explore {...shared} mode="careers" />} /><Route path="/explore" element={<Explore {...shared} mode="courses" />} /><Route path="/colleges" element={<Explore {...shared} mode="colleges" />} /><Route path="/roadmap" element={<Roadmap />} /><Route path="/materials" element={<Materials {...shared} />} /><Route path="/bookmarks" element={<Bookmarks {...shared} />} /><Route path="/planner" element={<Planner {...shared} />} /><Route path="/login" element={<Auth onSuccess={setUser} />} /><Route path="/signup" element={<Auth signup onSuccess={setUser} />} /><Route path="/settings" element={<AuthSettings user={user} />} /><Route path="*" element={<Dashboard {...shared} />} /></Routes></div>
        <footer className="page-footer"><span>Made for your next step.</span><span>© 2026 EduGuide <span className="footer-dot">·</span> Your Future. Your Direction. Your Success.</span></footer>
      </main>
      <Chat open={chatOpen} onClose={() => setChatOpen(false)} />
      {notice && <div className="toast" role="status"><Check size={16} />{notice}</div>}
    </div>}
  </>
}

function Landing({ onStart, onExplore }) {
  return <main className="landing"><header className="landing-nav"><Link className="brand" to="/"><span className="brand-icon"><Compass size={20} /></span><span>edu<span>guide</span></span></Link><nav><a href="#features">How it works</a><a href="#paths">Explore careers</a><a href="#about">Our approach</a></nav><div><button className="text-button" onClick={onStart}>Log in</button><button className="primary-button small-button" onClick={onStart}>Get started <ArrowRight size={15} /></button></div></header><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> A clearer way forward</div><h1>Your future,<br />with <span>direction.</span></h1><p>Big decisions feel lighter when you know where to begin. Find a path that fits you, and take your next step with confidence.</p><div className="hero-actions"><button className="primary-button" onClick={onStart}>Find your direction <ArrowRight size={17} /></button><button className="secondary-button" onClick={onExplore}><span className="play-icon">↗</span> Explore career paths</button></div><div className="hero-proof"><div className="mini-avatars"><Check size={14} /></div><div><strong>Student-first by design</strong><small>Thoughtful guidance, at your pace</small></div></div></div><div className="hero-art"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-glow" /><div className="art-sun"><Sparkles size={22} /></div><div className="path-line"><span className="path-dot dot-a" /><span className="path-dot dot-b" /><span className="path-dot dot-c" /></div><div className="floating-card card-insight"><div className="insight-icon"><Target size={16} /></div><div><small>A path to explore</small><strong>Creative problem solver</strong></div><ArrowUpRight size={16} /></div><div className="floating-card card-progress"><div className="progress-ring"><span>NEW</span></div><div><strong>Your path</strong><small>Starts with your interests</small></div></div><div className="art-caption"><span>01</span><div /><span>START WITH WHAT YOU LOVE</span></div></div><div className="hero-bottom"><span>PERSONALIZED GUIDANCE</span><span>01 — 04</span></div></section><section id="features" className="landing-features"><div><span className="eyebrow">A guide for every decision</span><h2>Less second-guessing.<br /><span>More moving forward.</span></h2></div><div className="feature-grid"><Feature icon={Brain} title="Know yourself" copy="A thoughtful career assessment helps you uncover what energizes you." /><Feature icon={Compass} title="Explore your options" copy="Make sense of careers, courses and next steps without the overwhelm." /><Feature icon={TrendingUp} title="Build momentum" copy="Turn a big ambition into small, manageable milestones." /></div></section><section id="paths" className="landing-cta"><div><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h2>You don&apos;t need it all figured out.<br />Just your next step.</h2></div><button className="primary-button" onClick={onStart}>Let&apos;s find it <ArrowRight size={16} /></button></section><footer id="about" className="landing-footer"><Link className="brand" to="/"><span className="brand-icon"><Compass size={20} /></span><span>edu<span>guide</span></span></Link><span>Your Future. Your Direction. Your Success.</span><span>© EduGuide</span></footer></main>
}
function Feature({ icon: Icon, title, copy }) { return <article className="feature-item"><div className="feature-icon"><Icon size={20} /></div><h3>{title}</h3><p>{copy}</p></article> }

function PageHeading({ kicker, title, subtitle, action }) { return <div className="page-heading"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div> }
function Dashboard({ user, tasks, setTasks, bookmarks }) {
  const [careerItems, setCareerItems] = useState([])
  const [quizRecords, setQuizRecords] = useState([])
  useEffect(() => {
    api.get('/careers').then(({ data }) => setCareerItems(data.careers || [])).catch(() => {})
    if (user) api.get('/quiz/results').then(({ data }) => setQuizRecords(data.results || [])).catch(() => {})
  }, [user])
  const pending = tasks.filter((task) => !task.done).length
  const lastScore = quizRecords[0]?.results?.length ? Math.round(quizRecords[0].results.reduce((total, result) => total + result.match, 0) / quizRecords[0].results.length) : null
  const chartData = [...quizRecords].reverse().slice(-7).map((record, index) => ({ name: `Try ${index + 1}`, value: record.results?.length ? Math.round(record.results.reduce((total, result) => total + result.match, 0) / record.results.length) : 0 }))
  const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()
  return <><PageHeading kicker={today} title={`Good morning${user?.name ? `, ${user.name.split(' ')[0]}` : ''}.`} subtitle="One thoughtful step at a time. Here’s your space to find what’s next." action={<button className="primary-button" onClick={() => window.location.assign('/assessment')}><Sparkles size={16} /> Take your assessment</button>} /><section className="welcome-banner"><div className="banner-copy"><span className="banner-tag"><span /> YOUR JOURNEY, YOUR PACE</span><h2>Every great path starts<br />with a little curiosity.</h2><p>Discover what you&apos;re good at, what you care about, and where the two might take you.</p><Link to="/assessment" className="banner-link">Start with your strengths <ArrowRight size={15} /></Link></div><div className="banner-visual"><div className="banner-circle circle-back" /><div className="banner-circle circle-front"><div className="banner-check"><Check size={24} /></div><div className="circle-label">YOUR NEXT STEP</div></div><div className="banner-star star-one">✳</div><div className="banner-star star-two">✦</div></div></section><section className="stats-grid"><Stat icon={Target} label="Assessment progress" value={lastScore == null ? 'Not started' : `${lastScore}%`} detail={lastScore == null ? 'A reflection is ready when you are' : 'Average answer match in your latest reflection'} color="purple" /><Stat icon={BriefcaseBusiness} label="Career paths listed" value={String(careerItems.length).padStart(2, '0')} detail="From the connected career catalog" color="blue" /><Stat icon={Bookmark} label="Saved for later" value={String(bookmarks.length).padStart(2, '0')} detail="Ideas worth coming back to" color="cyan" /><Stat icon={CalendarCheck} label="Steps to take" value={String(pending).padStart(2, '0')} detail="Small steps add up" color="green" /></section><div className="dashboard-grid"><section className="panel progress-panel"><div className="panel-header"><div><span className="eyebrow">YOUR MOMENTUM</span><h3>Your assessment history</h3></div><span className="select-button">Saved assessments</span></div><div className="chart-summary"><strong>{lastScore == null ? '—' : <>{lastScore}<span>%</span></>}</strong><span className="positive-change">{quizRecords.length ? `${quizRecords.length} saved reflection${quizRecords.length === 1 ? '' : 's'}` : 'No saved reflections yet'}</span></div>{chartData.length > 0 ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}><defs><linearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7768e9" stopOpacity={0.17} /><stop offset="100%" stopColor="#7768e9" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#eef0f6" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#99a0b1', fontSize: 11 }} dy={11} /><YAxis hide domain={[0, 100]} /><Tooltip contentStyle={{ border: '1px solid #ececf3', borderRadius: 10, boxShadow: '0 8px 24px #1c214010' }} /><Area type="monotone" dataKey="value" stroke="#7465dd" strokeWidth={2.5} fill="url(#progressFill)" /></AreaChart></ResponsiveContainer></div> : <div className="chart-wrap empty-state">Your saved assessment history will appear here.</div>}</section><section className="panel tasks-panel"><div className="panel-header"><div><span className="eyebrow">YOUR NEXT STEPS</span><h3>Keep your momentum</h3></div><Link to="/planner" className="icon-link" aria-label="See all tasks"><ArrowUpRight size={17} /></Link></div><div className="task-list">{tasks.slice(0, 4).map((task) => <div className="task-row" key={task._id}><span className={`task-check ${task.done ? 'task-done' : ''}`}>{task.done && <Check size={12} />}</span><div><strong className={task.done ? 'task-strike' : ''}>{task.title}</strong><small>{task.category || 'Personal goal'}</small></div><span className={`priority-dot priority-${(task.priority || 'medium').toLowerCase()}`} /></div>)}</div><Link className="all-tasks" to="/planner">View your planner <ArrowRight size={14} /></Link></section></div><div className="section-title"><div><span className="eyebrow">GOOD PLACES TO BEGIN</span><h2>Ideas for your next step</h2></div><Link to="/careers" className="muted-link">Explore all paths <ArrowRight size={14} /></Link></div><div className="career-grid">{careerItems.slice(0, 3).map((career, index) => <CareerCard key={career._id} icon={String(index + 1).padStart(2, '0')} category={career.category} title={career.title} description={career.description} accent={['lavender', 'mint', 'peach'][index]} />)}{careerItems.length === 0 && <div className="empty-state">Career recommendations appear here when the catalog contains records.</div>}</div></>
}
function Stat({ icon: Icon, label, value, detail, color }) { return <article className="stat-card"><div className={`stat-icon ${color}`}><Icon size={17} /></div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></article> }
function CareerCard({ icon, category, title, description, accent }) { return <Link to="/careers" className={`career-card ${accent}`}><div className="career-card-top"><span>{category}</span><ArrowUpRight size={17} /></div><div className="career-art-number">{icon}</div><div className="career-card-copy"><h3>{title}</h3><p>{description}</p><span>Explore path <ArrowRight size={14} /></span></div></Link> }

function Assessment({ setNotice, user }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(-1)
  const [answers, setAnswers] = useState({})
  const [busy, setBusy] = useState(false)
  const scores = useMemo(() => [0, 0, 0, 0].map((_, category) => Object.values(answers).filter((answer) => answer === category).length), [answers])
  async function submit() {
    setBusy(true)
    try { const { data } = await api.post('/quiz/submit', { answers }); setNotice(data.message || 'Your assessment is saved.') } catch { setNotice('Sign in to securely save your assessment.') }
    setBusy(false); setStep(questions.length)
  }
  if (step === -1) return <><PageHeading kicker="A MOMENT TO REFLECT" title="Let’s find what fits." subtitle="A few quick questions about what you enjoy and how you think. There are no wrong answers." /><section className="assessment-start panel"><div className="assessment-illustration"><div className="assessment-orbit"><div><Brain size={37} /></div><span /><i /></div></div><div className="assessment-intro"><div className="eyebrow">A THOUGHTFUL START</div><h2>There&apos;s no one-size-fits-all future.</h2><p>This short reflection is a starting point, not a label. Your answers help surface career directions you may want to explore.</p><div className="assessment-facts"><span><Activity size={15} /> 4 questions</span><span><span className="fact-divider" /> About 2 minutes</span><span><span className="fact-divider" /> Private to you</span></div><button className="primary-button" onClick={() => user ? setStep(0) : navigate('/login')}>{user ? 'Begin assessment' : 'Sign in to begin'} <ArrowRight size={16} /></button></div></section><p className="disclaimer"><CircleHelp size={15} /> Your results are an educational starting point—not a professional diagnosis or a decision made for you.</p></>
  if (step >= questions.length) return <><PageHeading kicker="YOUR REFLECTION" title="Directions to explore." subtitle="These suggestions reflect your answers, not a fixed outcome. Follow what feels interesting." /><div className="result-list">{[...scores].map((score, index) => ({ score, index })).sort((a, b) => b.score - a.score).map(({ score, index }, rank) => <article className="panel result-card" key={index}><div className="result-rank">0{rank + 1}</div><div className="result-copy"><span className="eyebrow">A DIRECTION TO EXPLORE</span><h3>{careerNames[index]}</h3><p>{['You enjoy patterns and building practical solutions. Try a beginner coding project to see if the process feels rewarding.', 'Your responses point toward curiosity about people and a desire to make a difference in their wellbeing.', 'You seem drawn to creative thinking and shaping clear, human-centered experiences.', 'You may enjoy connecting ideas with action and helping teams move toward a shared goal.'][index]}</p></div><div className="result-score"><strong>{Math.round((score / questions.length) * 100)}%</strong><small>answer match</small></div><Link to="/careers" className="icon-link"><ArrowUpRight size={17} /></Link></article>)}<div className="result-note"><CircleHelp size={16} /><span><strong>How to read this:</strong> scores show how often your answers aligned with a theme in this small reflection. They are not validated aptitude scores or a prediction of success.</span></div><button className="secondary-button" onClick={() => { setAnswers({}); setStep(0) }}>Retake assessment <ArrowDown size={14} /></button></div></>
  const question = questions[step]
  return <><PageHeading kicker={`QUESTION ${String(step + 1).padStart(2, '0')} OF ${String(questions.length).padStart(2, '0')}`} title="Let’s get to know you." subtitle="Go with the answer that feels most like you." /><div className="quiz-panel panel"><div className="quiz-progress"><div style={{ width: `${((step + 1) / questions.length) * 100}%` }} /></div><div className="quiz-meta"><span>{question.group}</span><span>{step + 1} of {questions.length}</span></div><h2>{question.question}</h2><div className="answer-list">{question.options.map((option, index) => <button key={option} className={`answer-option ${answers[step] === index ? 'answer-selected' : ''}`} onClick={() => setAnswers({ ...answers, [step]: index })}><span className="answer-letter">{String.fromCharCode(65 + index)}</span>{option}<span className="radio-dot" /></button>)}</div><div className="quiz-actions"><button className="secondary-button" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>{step < questions.length - 1 ? <button className="primary-button" disabled={answers[step] == null} onClick={() => setStep(step + 1)}>Continue <ArrowRight size={15} /></button> : <button className="primary-button" disabled={answers[step] == null || busy} onClick={submit}>{busy ? 'Saving…' : 'See my directions'} <ArrowRight size={15} /></button>}</div></div></>
}

function Explore({ mode, toggleBookmark, bookmarks }) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All areas')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  useEffect(() => {
    let active = true
    const collection = mode === 'careers' ? 'careers' : mode === 'colleges' ? 'colleges' : 'courses'
    api.get(`/${collection}`).then(({ data }) => { if (active) setItems((data[collection] || []).map((item) => ({ ...item, type: item.category, skills: Array.isArray(item.details?.skills) ? item.details.skills.join(' · ') : 'Explore this direction and verify current requirements.' }))) }).catch(() => { if (active) setLoadError('Listings are unavailable until the API is connected.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [mode])
  const categories = [...new Set(items.map((item) => item.type).filter(Boolean))]
  const filtered = items.filter((item) => `${item.title} ${item.type} ${item.description}`.toLowerCase().includes(search.toLowerCase()) && (categoryFilter === 'All areas' || item.type === categoryFilter))
  const isSaved = (title) => bookmarks.some((bookmark) => bookmark.title === title)
  return <><PageHeading kicker={mode === 'careers' ? 'CAREER PATHS' : mode === 'colleges' ? 'COLLEGE EXPLORER' : 'COURSE EXPLORER'} title={mode === 'careers' ? 'Curiosity is a good compass.' : mode === 'colleges' ? 'Explore places to learn.' : 'Find a course that feels right.'} subtitle={mode === 'careers' ? 'Explore a few directions. There’s no rush to choose just one.' : mode === 'colleges' ? 'Discover institution listings and verify every detail with the official college.' : 'Explore areas of study, then verify eligibility and course details with official institutions.'} /><div className="explore-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={mode === 'careers' ? 'Search career paths' : 'Search courses'} aria-label="Search" /><kbd>⌘ K</kbd></label><select className="filter-button" aria-label="Filter by subject area" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option>All areas</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="explore-grid">{filtered.map((item, index) => <article className="panel explore-card" key={item.title}><div className={`explore-icon explore-${index % 4}`}>{index === 0 ? <BriefcaseBusiness size={20} /> : index === 1 ? <BookOpen size={20} /> : index === 2 ? <Users size={20} /> : <Sparkles size={20} />}</div><button className={`bookmark-button ${isSaved(item.title) ? 'is-bookmarked' : ''}`} aria-label={`${isSaved(item.title) ? 'Remove' : 'Save'} ${item.title}`} onClick={() => toggleBookmark({ title: item.title, type: mode === 'careers' ? 'Career' : mode === 'colleges' ? 'College' : 'Course', description: item.description })}><Bookmark size={17} fill={isSaved(item.title) ? 'currentColor' : 'none'} /></button><span className="eyebrow">{item.type.toUpperCase()}</span><h3>{item.title}</h3><p>{item.description}</p><div className="skill-tags">{item.skills.split(' · ').map((skill) => <span key={skill}>{skill}</span>)}</div><Link to={mode === 'careers' ? '/roadmap' : '/explore'} className="explore-link">{mode === 'careers' ? 'View possible next steps' : 'Explore study direction'} <ArrowRight size={14} /></Link></article>)}</div>{loading && <div className="empty-state">Loading the catalog…</div>}{!loading && loadError && <div className="empty-state" role="status">{loadError}</div>}{!loading && !loadError && !filtered.length && <div className="empty-state">{search ? 'No matches yet. Try another search.' : 'No records in this catalog yet. Ask an administrator to add verified listings.'}</div>}<div className="source-note"><CircleHelp size={15} /> Career and course descriptions are for exploration. Confirm eligibility, admission criteria and dates with official sources.</div></>
}

function Roadmap() {
  const [checked, setChecked] = useState({})
  const steps = ['Notice what you enjoy solving', 'Explore a beginner-friendly course', 'Build a small project or portfolio piece', 'Ask someone in the field about their work', 'Reflect and choose a next learning goal']
  const progress = Math.round(Object.values(checked).filter(Boolean).length / steps.length * 100)
  return <><PageHeading kicker="A PATH, AT YOUR PACE" title="Make room for small wins." subtitle="A flexible starter roadmap. Adjust it to your interests, circumstances and real opportunities." /><section className="roadmap-summary panel"><div><span className="eyebrow">EXPLORATION ROADMAP</span><h2>Your next chapter, in steps.</h2><p>This is a general planning tool—not a guarantee of admission, employment or outcomes.</p></div><div className="roadmap-progress"><strong>{progress}%</strong><span>explored</span><div className="roadmap-progress-bar"><i style={{ width: `${progress}%` }} /></div></div></section><div className="roadmap-list">{steps.map((step, index) => <div className="roadmap-step" key={step}><button aria-label={`${checked[index] ? 'Mark incomplete' : 'Complete'}: ${step}`} className={`roadmap-check ${checked[index] ? 'checked' : ''}`} onClick={() => setChecked({ ...checked, [index]: !checked[index] })}>{checked[index] && <Check size={15} />}</button><div className="roadmap-step-number">STEP 0{index + 1}</div><div className="roadmap-step-copy"><h3>{step}</h3><p>{['Start with a simple reflection on what energizes you and what you want more of.', 'Choose an introduction that fits your time and budget. Check the provider’s details.', 'Practice with something small and share what you learn with a teacher or mentor.', 'A short, respectful conversation can give you a clearer picture of day-to-day work.', 'Update your plan as you discover more—changing direction is part of the process.'][index]}</p></div><span className="step-duration">{index < 2 ? 'START ANYTIME' : 'WHEN YOU’RE READY'}</span></div>)}</div></>
}

function Planner({ tasks, setTasks, user, setNotice }) {
  const [title, setTitle] = useState('')
  const [filter, setFilter] = useState('All')
  const [busy, setBusy] = useState(false)
  const shown = tasks.filter((task) => filter === 'All' || (filter === 'Completed' ? task.done : !task.done))
  async function addTask(event) {
    event.preventDefault()
    if (!title.trim()) return
    if (!user) { setNotice('Sign in to save tasks to your account.'); return }
    setBusy(true)
    try {
      const { data } = await api.post('/todos', { title: title.trim(), priority: 'Medium', category: 'Personal goal' })
      setTasks([data.todo, ...tasks]); setTitle('')
    } catch { setNotice('Could not save this task. Please try again.') }
    setBusy(false)
  }
  async function toggleTask(task) {
    const done = !task.done
    setTasks(tasks.map((item) => item._id === task._id ? { ...item, done } : item))
    if (user && !String(task._id).startsWith('local-')) try { await api.put(`/todos/${task._id}`, { done }) } catch { setNotice('Could not update task. Refresh to sync your planner.') }
  }
  async function removeTask(task) {
    setTasks(tasks.filter((item) => item._id !== task._id))
    if (user && !String(task._id).startsWith('local-')) try { await api.delete(`/todos/${task._id}`) } catch { setNotice('Could not remove this task.') }
  }
  return <><PageHeading kicker="A PLAN THAT BENDS WITH YOU" title="Your next steps." subtitle="A gentle reminder of what matters—one small action at a time." /><div className="planner-layout"><section className="panel planner-panel"><div className="panel-header"><div><span className="eyebrow">YOUR LIST</span><h3>{tasks.filter((task) => !task.done).length} things in progress</h3></div><CalendarCheck size={20} className="planner-header-icon" /></div><form className="add-task-form" onSubmit={addTask}><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Add a small next step…" aria-label="New task" maxLength={120} /><button className="primary-button small-button" disabled={!title.trim() || busy}>{busy ? 'Adding…' : 'Add task'} <ArrowRight size={14} /></button></form><div className="planner-filter">{['All', 'To do', 'Completed'].map((value) => <button key={value} className={filter === value ? 'filter-active' : ''} onClick={() => setFilter(value)}>{value}</button>)}</div><div className="planner-items">{shown.map((task) => <div className="planner-item" key={task._id}><button className={`task-check ${task.done ? 'task-done' : ''}`} aria-label={`${task.done ? 'Mark incomplete' : 'Mark complete'} ${task.title}`} onClick={() => toggleTask(task)}>{task.done && <Check size={12} />}</button><span className={task.done ? 'task-strike' : ''}>{task.title}</span><span className={`task-priority priority-text-${(task.priority || 'medium').toLowerCase()}`}>{task.priority || 'Medium'}</span><button className="remove-task" aria-label={`Delete ${task.title}`} onClick={() => removeTask(task)}><X size={15} /></button></div>)}{shown.length === 0 && <div className="empty-state">Nothing here right now. Add a step when you’re ready.</div>}</div></section><aside className="planner-side"><div className="focus-card"><div className="focus-spark"><Sparkles size={18} /></div><span className="eyebrow">A GENTLE REMINDER</span><h3>Progress isn&apos;t always a straight line.</h3><p>Some days, showing up and getting curious is more than enough.</p></div><div className="focus-count"><strong>{tasks.filter((task) => task.done).length}<span>/{tasks.length}</span></strong><div><b>Steps taken</b><small>Every one counts.</small></div></div></aside></div></>
}

function Materials({ toggleBookmark, bookmarks }) {
  const [resources, setResources] = useState([])
  useEffect(() => { api.get('/materials').then(({ data }) => setResources(data.materials || [])).catch(() => {}) }, [])
  return <><PageHeading kicker="LEARNING, WITHOUT THE NOISE" title="Resources for the road ahead." subtitle="A small collection of prompts and learning guides to help you get started." /><div className="resource-list">{resources.map((resource) => <article className="panel resource-item" key={resource.title}><div className="resource-icon"><BookOpen size={19} /></div><div className="resource-info"><span className="eyebrow">{resource.category.toUpperCase()} · {(resource.details?.type || 'RESOURCE').toUpperCase()}</span><h3>{resource.title}</h3><p>{resource.description}</p></div><button className={`bookmark-button ${bookmarks.some((item) => item.title === resource.title) ? 'is-bookmarked' : ''}`} aria-label={`Save ${resource.title}`} onClick={() => toggleBookmark({ ...resource, type: 'Study material' })}><Bookmark size={17} /></button></article>)}</div><div className="source-note"><CircleHelp size={15} /> These are original starter prompts. We don&apos;t link to third-party downloads or imply formal accreditation.</div></>
}
function Bookmarks({ bookmarks, toggleBookmark }) { return <><PageHeading kicker="YOUR PERSONAL COLLECTION" title="Good ideas, kept close." subtitle="Saved careers, courses and resources to revisit when you’re ready." /><div className="resource-list">{bookmarks.map((item) => <article className="panel resource-item" key={item.title}><div className="resource-icon"><Bookmark size={19} /></div><div className="resource-info"><span className="eyebrow">{item.type || 'SAVED IDEA'}</span><h3>{item.title}</h3><p>{item.description}</p></div><button className="bookmark-button is-bookmarked" aria-label={`Remove ${item.title}`} onClick={() => toggleBookmark(item)}><Bookmark size={17} fill="currentColor" /></button></article>)}{bookmarks.length === 0 && <div className="empty-panel panel"><div className="empty-icon"><Bookmark size={22} /></div><h3>Your collection starts with a spark.</h3><p>Save a career, course or resource that catches your eye, and it’ll be here for you.</p><Link className="primary-button" to="/careers">Explore career paths <ArrowRight size={15} /></Link></div>}</div></> }

function Auth({ signup = false, onSuccess }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', educationLevel: 'Class 12', language: 'English' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try { const { data } = await api.post(`/auth/${signup ? 'register' : 'login'}`, form); onSuccess(data.user); navigate('/dashboard') }
    catch (requestError) { setError(requestError.response?.data?.message || 'We couldn’t reach the account service. Check that the API is running and try again.') }
    setBusy(false)
  }
  return <div className="auth-page"><Link className="brand" to="/"><span className="brand-icon"><Compass size={20} /></span><span>edu<span>guide</span></span></Link><section className="auth-card panel"><div className="auth-icon"><Sparkles size={20} /></div><span className="eyebrow">A MORE PERSONAL WAY FORWARD</span><h1>{signup ? 'Make space for what’s next.' : 'Welcome back.'}</h1><p>{signup ? 'Create an account to keep your plans and discoveries in one place.' : 'Pick up right where your curiosity left off.'}</p><form onSubmit={submit}>{signup && <label>Your name<input autoComplete="name" required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>}<label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>Password<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>{signup && <div className="auth-row"><label>Current level<select value={form.educationLevel} onChange={(event) => setForm({ ...form, educationLevel: event.target.value })}><option>Class 10</option><option>Class 12</option><option>Undergraduate</option></select></label><label>Language<select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}><option>English</option><option>Hindi</option></select></label></div>}{error && <div className="form-error" role="alert">{error}</div>}<button className="primary-button auth-submit" disabled={busy}>{busy ? 'One moment…' : signup ? 'Create my account' : 'Log in'} <ArrowRight size={15} /></button></form><div className="auth-switch">{signup ? 'Already have an account?' : 'New to EduGuide?'} <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link></div><div className="auth-security"><span /> Your password is protected and never shared.</div></section><Link className="auth-back" to="/">← Back to EduGuide</Link></div>
}
function AuthSettings({ user }) { return <><PageHeading kicker="YOUR ACCOUNT" title="Your preferences." subtitle="A good guide should feel like yours." /><div className="panel settings-panel"><div className="settings-row"><div><strong>Signed in as</strong><small>{user?.email || 'Sign in to personalize your settings.'}</small></div>{user && <span className="settings-badge">Student</span>}</div><div className="settings-row"><div><strong>Account security</strong><small>Passwords are hashed by the backend. Sessions use protected cookies.</small></div><span className="settings-badge">Protected</span></div><div className="settings-row"><div><strong>Privacy note</strong><small>Assessment reflections are guidance—not a fixed label or professional evaluation.</small></div></div></div></>}
function Chat({ open, onClose }) {
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Hi there. What’s on your mind? I can help you think through courses, career directions or a study plan.' }])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function send(event) {
    event.preventDefault()
    if (!input.trim() || busy) return
    const text = input.trim(); const next = [...messages, { role: 'user', content: text }]
    setMessages(next); setInput(''); setError(''); setBusy(true)
    try { const { data } = await api.post('/chat', { messages: next.slice(-8).map(({ role, content }) => ({ role, content })) }); setMessages([...next, { role: 'assistant', content: data.reply }]) }
    catch (requestError) { setError(requestError.response?.data?.message || 'The assistant is unavailable right now. Please try again later.'); }
    setBusy(false)
  }
  if (!open) return null
  return <><button className="chat-backdrop" onClick={onClose} aria-label="Close assistant" /><section className="chat-window panel" aria-label="EduGuide Assistant"><header className="chat-header"><div className="chat-avatar"><Sparkles size={17} /></div><div><strong>EduGuide Assistant</strong><small><span /> Here to help you explore</small></div><button className="icon-button" onClick={onClose} aria-label="Close chat"><X size={18} /></button></header><div className="chat-context"><Sparkles size={14} /> A thoughtful place to explore your next step.</div><div className="chat-messages">{messages.map((message, index) => <div key={index} className={`chat-message ${message.role}`}>{message.content}</div>)}{busy && <div className="chat-message assistant typing"><i /><i /><i /></div>}{error && <div className="chat-error" role="alert">{error}</div>}</div><form className="chat-composer" onSubmit={send}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about what’s next…" aria-label="Message EduGuide Assistant" maxLength={2000} onKeyDown={(event) => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault() }} /><button disabled={!input.trim() || busy} aria-label="Send message"><Send size={16} /></button><small>Check official sources for admissions and exam details.</small></form></section></>
}

export default App
