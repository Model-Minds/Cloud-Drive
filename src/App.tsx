import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './App.css'

type Photo = {
  id: string
  title: string
  description: string
  file_name: string
  file_path: string
  file_type: string
  file_size: number
  created_at: string
  signedUrl?: string
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      void loadPhotos()
    }
  }, [session])

  async function handleAuth(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return

    setLoading(true)
    setMessage('')
    const action =
      authMode === 'login'
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password })
    const { error } = await action

    if (error) setMessage(error.message)
    else if (authMode === 'signup') {
      setMessage('Account created. Check your email if confirmation is enabled.')
    }
    setLoading(false)
  }

  async function loadPhotos() {
    if (!supabase) return
    const client = supabase

    const { data, error } = await client
      .from('photos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage(error.message)
      return
    }

    const withUrls = await Promise.all(
      (data as Photo[]).map(async (photo) => {
        const { data: signed } = await client.storage
          .from('photos')
          .createSignedUrl(photo.file_path, 60 * 60)
        return { ...photo, signedUrl: signed?.signedUrl }
      }),
    )
    setPhotos(withUrls)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setFile(selected)
  }

  async function handleUpload(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !session || !file) return

    if (!file.type.startsWith('image/')) {
      setMessage('Please select an image file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setMessage('Photo must be smaller than 10 MB.')
      return
    }

    setLoading(true)
    setMessage('')
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const filePath = `${session.user.id}/${crypto.randomUUID()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(filePath, file)

    if (uploadError) {
      setMessage(uploadError.message)
      setLoading(false)
      return
    }

    const { error: databaseError } = await supabase.from('photos').insert({
      user_id: session.user.id,
      title: title.trim() || file.name,
      description: description.trim(),
      file_name: file.name,
      file_path: filePath,
      file_type: file.type,
      file_size: file.size,
    })

    if (databaseError) {
      await supabase.storage.from('photos').remove([filePath])
      setMessage(databaseError.message)
    } else {
      setTitle('')
      setDescription('')
      setFile(null)
      setMessage('Photo uploaded.')
      await loadPhotos()
    }
    setLoading(false)
  }

  async function deletePhoto(photo: Photo) {
    if (!supabase) return

    setLoading(true)
    await supabase.storage.from('photos').remove([photo.file_path])
    const { error } = await supabase.from('photos').delete().eq('id', photo.id)
    if (error) setMessage(error.message)
    else {
      setPhotos((current) => current.filter((item) => item.id !== photo.id))
    }
    setLoading(false)
  }

  async function signOut() {
    await supabase?.auth.signOut()
  }

  const filteredPhotos = photos.filter((photo) =>
    `${photo.title} ${photo.description}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  if (!isSupabaseConfigured) {
    return (
      <main className="setup-page">
        <div className="setup-card">
          <span className="brand-mark">C</span>
          <h1>Connect Supabase</h1>
          <p>
            Copy <code>.env.example</code> to <code>.env</code>, then add your
            Supabase project URL and anonymous key.
          </p>
          <ol>
            <li>Create a Supabase project</li>
            <li>Run <code>supabase/setup.sql</code></li>
            <li>Restart the development server</li>
          </ol>
        </div>
      </main>
    )
  }

  return (
    <div className="app-shell">
      {!session ? (
        <main className="auth-page">
          <section className="auth-panel">
            <div className="brand">
              <span className="brand-mark">C</span>
              <span>Cloudrive</span>
            </div>
            <h1>{authMode === 'login' ? 'Welcome back' : 'Create account'}</h1>
            <p className="auth-subtitle">
              {authMode === 'login'
                ? 'Sign in to access your private photo library.'
                : 'Create a secure space for your photos.'}
            </p>
            <form className="auth-form" onSubmit={handleAuth}>
              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="you@example.com"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                />
              </label>
              {message && <p className="status-message">{message}</p>}
              <button className="primary-button" type="submit" disabled={loading}>
                {loading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>
            <button
              className="text-button"
              type="button"
              onClick={() =>
                setAuthMode(authMode === 'login' ? 'signup' : 'login')
              }
            >
              {authMode === 'login'
                ? "Don't have an account? Sign up"
                : 'Already have an account? Sign in'}
            </button>
          </section>
        </main>
      ) : (
        <>
          <aside className="sidebar">
            <div className="brand">
              <span className="brand-mark">C</span>
              <span>Cloudrive</span>
            </div>
            <nav>
              <button className="nav-item active" type="button">
                <span>▦</span> My photos
              </button>
            </nav>
            <button className="sign-out" type="button" onClick={signOut}>
              Sign out
            </button>
          </aside>

          <main className="dashboard">
            <header className="topbar">
              <div>
                <p className="eyebrow">My library</p>
                <h1>Photos</h1>
              </div>
              <input
                className="search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search photos"
              />
            </header>

            <section className="upload-card">
              <form className="upload-form" onSubmit={handleUpload}>
                <label className="file-picker">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                  <span className="upload-icon">↑</span>
                  <strong>{file ? file.name : 'Choose a photo'}</strong>
                  <small>PNG, JPG or WEBP up to 10 MB</small>
                </label>
                <div className="photo-details">
                  <label>
                    Title
                    <input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      placeholder="Summer vacation"
                    />
                  </label>
                  <label>
                    Description
                    <input
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Add a short description"
                    />
                  </label>
                  <button
                    className="primary-button upload-button"
                    type="submit"
                    disabled={!file || loading}
                  >
                    {loading ? 'Uploading...' : 'Upload photo'}
                  </button>
                </div>
              </form>
              {message && <p className="upload-status">{message}</p>}
            </section>

            <section className="gallery-section">
              <div className="gallery-heading">
                <h2>All photos</h2>
                <span>{filteredPhotos.length} items</span>
              </div>
              {filteredPhotos.length === 0 ? (
                <div className="empty-state">
                  <span>▧</span>
                  <h3>{photos.length ? 'No matching photos' : 'No photos yet'}</h3>
                  <p>
                    {photos.length
                      ? 'Try a different search.'
                      : 'Upload your first photo to start your library.'}
                  </p>
                </div>
              ) : (
                <div className="photo-grid">
                  {filteredPhotos.map((photo) => (
                    <article className="photo-card" key={photo.id}>
                      {photo.signedUrl ? (
                        <img src={photo.signedUrl} alt={photo.title} />
                      ) : (
                        <div className="image-error">Preview unavailable</div>
                      )}
                      <div className="photo-card-body">
                        <div>
                          <h3>{photo.title}</h3>
                          {photo.description && <p>{photo.description}</p>}
                          <small>
                            {new Date(photo.created_at).toLocaleDateString()}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => void deletePhoto(photo)}
                          aria-label={`Delete ${photo.title}`}
                          disabled={loading}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </main>
        </>
      )}
    </div>
  )
}

export default App
