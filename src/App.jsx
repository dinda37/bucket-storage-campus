import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import './App.css'

const defaultBuckets = [
  { name: 'bucket-akademik', label: 'Data Akademik', icon: '▤' },
  { name: 'bucket-dosen', label: 'Data Dosen', icon: '▣' },
  { name: 'bucket-materi', label: 'Materi Perkuliahan', icon: '▧' },
  { name: 'bucket-administrasi', label: 'Administrasi', icon: '▤' },
  { name: 'bucket-arsip', label: 'Arsip Akademik', icon: '▥' },
]

// Ubah nama bucket (bucket-data-alumni) menjadi label tampilan (Data Alumni).
function labelFromName(name) {
  return name
    .replace(/^bucket-/, '')
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function App() {
  const [bucketList, setBucketList] = useState(defaultBuckets)
  // Pulihkan bucket dan folder terakhir yang dibuka saat halaman dimuat ulang.
  const [activeBucket, setActiveBucket] = useState(
    () => localStorage.getItem('bucketspace-last-bucket') || 'bucket-akademik'
  )
  const [files, setFiles] = useState([])
  const [currentPath, setCurrentPath] = useState(
    () => localStorage.getItem('bucketspace-last-path') || ''
  )
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [message, setMessage] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef(null)
  const [theme, setTheme] = useState(
    () => localStorage.getItem('bucketspace-theme') || 'light'
  )
  const [now, setNow] = useState(new Date())

  // Ambil daftar bucket dari server. Kalau endpoint tidak tersedia
  // (misalnya saat npm run dev), pakai lima bucket bawaan.
  async function loadBuckets() {
    try {
      const response = await fetch('/api/list-buckets')
      if (!response.ok) throw new Error('gagal')
      const result = await response.json()
      const extra = result.buckets
        .filter((name) => !defaultBuckets.some((b) => b.name === name))
        .map((name) => ({ name, label: labelFromName(name), icon: '▤' }))
      setBucketList([...defaultBuckets, ...extra])
    } catch {
      setBucketList(defaultBuckets)
    }
  }

  useEffect(() => {
    loadBuckets()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    localStorage.setItem('bucketspace-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('bucketspace-last-bucket', activeBucket)
    localStorage.setItem('bucketspace-last-path', currentPath)
  }, [activeBucket, currentPath])

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(interval)
  }, [])

  // Ambil ulang isi penyimpanan setiap bucket, folder, atau refresh berubah.
  useEffect(() => {
    let cancelled = false

    async function fetchFiles() {
      setLoading(true)
      setMessage('')

      const { data, error } = await supabase.storage
        .from(activeBucket)
        .list(currentPath, {
          limit: 1000,
          sortBy: { column: 'name', order: 'asc' },
        })

      if (cancelled) return

      if (error) {
        setFiles([])
        setMessage(`Gagal memuat data: ${error.message}`)
      } else {
        setFiles((data || []).filter((item) => item.name !== '.keep'))
      }

      setLoading(false)
    }

    fetchFiles()

    return () => {
      cancelled = true
    }
  }, [activeBucket, currentPath, refreshKey])

  const hour = now.getHours()
  const greeting =
    hour >= 5 && hour < 11
      ? 'Selamat pagi'
      : hour >= 11 && hour < 15
        ? 'Selamat siang'
        : hour >= 15 && hour < 18
          ? 'Selamat sore'
          : 'Selamat malam'

  const activeInfo =
    bucketList.find((item) => item.name === activeBucket) || bucketList[0]

  async function searchAllFiles(keyword) {
    const results = []

    async function scanFolder(path) {
      const { data, error } = await supabase.storage
        .from(activeBucket)
        .list(path, {
          limit: 1000,
          sortBy: { column: 'name', order: 'asc' },
        })

      if (error) throw error

      for (const item of data || []) {
        if (item.name === '.keep') continue

        const fullPath = `${path}${item.name}`

        if (item.id === null) {
          await scanFolder(`${fullPath}/`)
        } else if (item.name.toLowerCase().includes(keyword.toLowerCase())) {
          results.push({
            ...item,
            fullPath,
            folderPath: path,
          })
        }
      }
    }

    await scanFolder('')
    return results
  }

  useEffect(() => {
    let active = true

    async function runSearch() {
      if (!search.trim()) {
        setSearchResults([])
        setSearching(false)
        return
      }

      setSearching(true)

      try {
        const results = await searchAllFiles(search.trim())
        if (active) setSearchResults(results)
      } catch (error) {
        if (active) {
          setSearchResults([])
          setMessage(`Pencarian gagal: ${error.message}`)
        }
      } finally {
        if (active) setSearching(false)
      }
    }

    runSearch()
    return () => {
      active = false
    }
  }, [search, activeBucket, refreshKey])

  function changeBucket(bucketName) {
    setActiveBucket(bucketName)
    setCurrentPath('')
    setSearch('')
    setSearchResults([])
    setMessage('')
  }

  function toggleTheme() {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'))
  }

  // Membuat bucket baru lewat endpoint server (butuh service role key).
  async function createBucket() {
    const input = window.prompt('Masukkan nama bucket baru (contoh: Data Alumni):')
    if (!input || !input.trim()) return

    setLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/create-bucket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: input }),
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(result.error || `Server mengembalikan status ${response.status}`)
      }

      await loadBuckets()
      changeBucket(result.name)
      setMessage(`Bucket "${result.name}" berhasil dibuat.`)
    } catch (error) {
      setMessage(`Gagal membuat bucket: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function createFolder() {
    const folderName = window.prompt('Masukkan nama folder baru:')
    if (!folderName) return

    const cleanName = folderName.trim().replaceAll('/', '-')
    if (!cleanName) return

    const folderPath = `${currentPath}${cleanName}/.keep`
    const { error } = await supabase.storage
      .from(activeBucket)
      .upload(folderPath, new Blob(['']), {
        upsert: true,
        contentType: 'text/plain',
      })

    if (error) {
      setMessage(`Gagal membuat folder: ${error.message}`)
    } else {
      setMessage('Folder berhasil dibuat.')
      setRefreshKey((value) => value + 1)
    }
  }

  async function uploadFiles(selectedFiles) {
    if (!selectedFiles || selectedFiles.length === 0) return

    setLoading(true)
    let uploadError = null

    for (const file of selectedFiles) {
      const filePath = `${currentPath}${file.name}`
      const { error } = await supabase.storage
        .from(activeBucket)
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type || 'application/octet-stream',
        })

      if (error) uploadError = `${file.name}: ${error.message}`
    }

    if (fileInput.current) fileInput.current.value = ''
    setMessage(uploadError ? `Gagal mengunggah ${uploadError}` : 'Proses upload selesai.')
    setRefreshKey((value) => value + 1)
    setLoading(false)
  }

  async function deleteFile(filePath) {
    const confirmed = window.confirm(`Hapus "${filePath}"?`)
    if (!confirmed) return

    const { error } = await supabase.storage
      .from(activeBucket)
      .remove([filePath])

    if (error) {
      setMessage(`Gagal menghapus file: ${error.message}`)
    } else {
      setMessage('File berhasil dihapus.')
      setRefreshKey((value) => value + 1)
    }
  }

  async function deleteFolder(folderName) {
    const folderPath = `${currentPath}${folderName}/`
    const confirmed = window.confirm(
      `Hapus folder "${folderName}" beserta seluruh isi dan subfoldernya?`
    )
    if (!confirmed) return

    setLoading(true)
    setMessage('')

    try {
      const pathsToDelete = []

      async function collectFiles(path) {
        const { data, error } = await supabase.storage
          .from(activeBucket)
          .list(path, {
            limit: 1000,
            sortBy: { column: 'name', order: 'asc' },
          })

        if (error) throw error

        for (const item of data || []) {
          const itemPath = `${path}${item.name}`
          if (item.id === null) {
            await collectFiles(`${itemPath}/`)
          } else {
            pathsToDelete.push(itemPath)
          }
        }
      }

      await collectFiles(folderPath)

      for (let index = 0; index < pathsToDelete.length; index += 100) {
        const { error } = await supabase.storage
          .from(activeBucket)
          .remove(pathsToDelete.slice(index, index + 100))
        if (error) throw error
      }

      setMessage(`Folder "${folderName}" dan seluruh isinya berhasil dihapus.`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setMessage(`Gagal menghapus folder: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function openFile(filePath) {
    const { data, error } = await supabase.storage
      .from(activeBucket)
      .createSignedUrl(filePath, 60)

    if (error) {
      setMessage(`Tidak dapat membuka file: ${error.message}`)
    } else {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    }
  }

  function openFolder(folderName) {
    setCurrentPath(`${currentPath}${folderName}/`)
    setSearch('')
    setSearchResults([])
  }

  const filteredFiles = files.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase())
  )
  const folders = filteredFiles.filter((file) => file.id === null)
  const displayedFiles = search.trim() ? searchResults : filteredFiles
  const totalFiles = files.filter((file) => file.id !== null).length

  function formatSize(bytes) {
    if (!bytes) return '-'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function goBack() {
    const parts = currentPath.split('/').filter(Boolean)
    parts.pop()
    setCurrentPath(parts.length ? `${parts.join('/')}/` : '')
    setSearch('')
  }

  return (
    <div className={`app-shell theme-${theme}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">B</div>
          <div>
            <h2>BucketSpace</h2>
            <span>UNIVERSITAS PAMULANG</span>
          </div>
        </div>

        <div className="sidebar-label">MENU UTAMA</div>
        <button className="nav-item active">
          <span>⌂</span> Dashboard
        </button>

        <div className="sidebar-label bucket-label">STORAGE BUCKET</div>
        <div className="bucket-menu">
          {bucketList.map((bucket) => (
            <button
              key={bucket.name}
              className={`bucket-item ${activeBucket === bucket.name ? 'selected' : ''}`}
              onClick={() => changeBucket(bucket.name)}
            >
              <span className="bucket-icon">{bucket.icon}</span>
              <span>{bucket.label}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="storage-note">
            <div className="storage-note-icon">☁</div>
            <strong>Cloud Storage</strong>
            <p>Kelola dokumen akademik dalam satu tempat.</p>
            <span className="connection"><i /> Supabase terhubung</span>
          </div>
          <div className="sidebar-footer">BucketSpace © 2026</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / Storage</span>
            <h1>Dashboard</h1>
          </div>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
          <div className="profile">
            <div className="profile-avatar">DA</div>
            <div>
              <strong>Administrator</strong>
              <span>Pengelola Storage</span>
            </div>
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <span className="eyebrow">CLOUD STORAGE MANAGEMENT</span>
            <h2>{greeting}, selamat datang di BucketSpace!</h2>
            <p>Kelola file dan dokumen akademik dengan lebih mudah.</p>
          </div>
          <div className="welcome-decoration">☁</div>
        </section>

        <section className="stats-grid">
          <div className="stat-card blue-card">
            <div className="stat-icon">▦</div>
            <span>Total Bucket</span>
            <strong>{String(bucketList.length).padStart(2, '0')}</strong>
            <small>Bucket tersedia</small>
          </div>
          <div className="stat-card pink-card">
            <div className="stat-icon">▤</div>
            <span>File di Folder Ini</span>
            <strong>{totalFiles}</strong>
            <small>File pada lokasi aktif</small>
          </div>
          <div className="stat-card yellow-card">
            <div className="stat-icon">▣</div>
            <span>Folder</span>
            <strong>{folders.length}</strong>
            <small>Folder pada lokasi aktif</small>
          </div>
          <div className="stat-card green-card">
            <div className="stat-icon">✓</div>
            <span>Status Sistem</span>
            <strong className="online-text">Online</strong>
            <small>Terhubung ke Supabase</small>
          </div>
        </section>

        <section className="storage-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">FILE MANAGEMENT</span>
              <h2>File Manager</h2>
              <p>Kelola folder dan dokumen pada penyimpanan cloud.</p>
            </div>
            <div className="action-buttons">
              <button className="secondary-button" onClick={createBucket}>
                + Bucket Baru
              </button>
              <button className="secondary-button" onClick={createFolder}>
                + Folder Baru
              </button>
              <button className="primary-button" onClick={() => fileInput.current?.click()}>
                ↑ Unggah File
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                hidden
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg"
                onChange={(event) => uploadFiles(event.target.files)}
              />
            </div>
          </div>

          <div className="current-bucket">
            <div className="current-bucket-icon">{activeInfo.icon}</div>
            <div>
              <strong>{activeInfo.label}</strong>
              <span>{activeBucket}</span>
            </div>
            <span className="private-tag">PRIVATE STORAGE</span>
          </div>

          <div className="file-toolbar">
            <div className="path-navigation">
              <button onClick={() => { setCurrentPath(''); setSearch('') }}>Semua File</button>
              {currentPath && (
                <>
                  <span>/</span>
                  <span>{currentPath.replaceAll('/', ' / ').replace(/ \/ $/, '')}</span>
                  <button className="back-button" onClick={goBack}>Kembali</button>
                </>
              )}
            </div>
            <div className="search-box">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Cari nama file atau folder..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div
            className={`drop-zone ${dragging ? 'drag-active' : ''}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              uploadFiles(event.dataTransfer.files)
            }}
          >
            <div className="drop-icon">↑</div>
            <div>
              <strong>Letakkan file di sini untuk mengunggah</strong>
              <p>atau klik tombol Unggah File di atas. Format: PDF, DOCX, XLSX, JPG.</p>
            </div>
          </div>

          {message && (
            <div className="message">
              <span>{message}</span>
              <button onClick={() => setMessage('')}>×</button>
            </div>
          )}

          <div className="table-heading">
            <h3>Isi Penyimpanan</h3>
            <span>
              {search.trim() ? `${searchResults.length} hasil pencarian` : `${filteredFiles.length} item`}
            </span>
          </div>

          <div className="file-table">
            <div className="table-header">
              <span>Nama</span>
              <span>Jenis</span>
              <span>Ukuran</span>
              <span>Terakhir diubah</span>
              <span>Aksi</span>
            </div>

            {loading || searching ? (
              <div className="empty-state">Memuat data...</div>
            ) : displayedFiles.length === 0 ? (
              <div className="empty-state">
                {search.trim()
                  ? 'File tidak ditemukan di seluruh folder bucket ini.'
                  : 'Belum ada file atau folder di lokasi ini.'}
              </div>
            ) : (
              displayedFiles.map((file) => {
                const isSearchResult = Boolean(search.trim())
                const isFolder = !isSearchResult && file.id === null
                const filePath = isSearchResult ? file.fullPath : `${currentPath}${file.name}`

                return (
                  <div className="file-row" key={`${activeBucket}-${filePath}`}>
                    <div className="file-name">
                      <span className={isFolder ? 'folder-symbol' : 'file-symbol'}>
                        {isFolder ? '▰' : '▧'}
                      </span>
                      <strong>{file.name}</strong>
                    </div>

                    <span>
                      {isSearchResult
                        ? (file.folderPath || 'Folder utama')
                        : isFolder ? 'Folder' : 'Dokumen'}
                    </span>

                    <span>{isFolder ? '-' : formatSize(file.metadata?.size)}</span>

                    <span>
                      {file.updated_at ? new Date(file.updated_at).toLocaleDateString('id-ID') : '-'}
                    </span>

                    <div className="row-actions">
                      {isFolder ? (
                        <>
                          <button onClick={() => openFolder(file.name)}>Buka</button>
                          <button className="delete-action" onClick={() => deleteFolder(file.name)}>
                            Hapus
                          </button>
                        </>
                      ) : (
                        <>
                          {isSearchResult && (
                            <button onClick={() => {
                              setCurrentPath(file.folderPath)
                              setSearch('')
                            }}>
                              Lokasi
                            </button>
                          )}
                          <button onClick={() => openFile(filePath)}>Lihat</button>
                          <button className="delete-action" onClick={() => deleteFile(filePath)}>
                            Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>

        <footer className="main-footer">
          <span>BucketSpace — Sistem Manajemen Penyimpanan Cloud</span>
          <span>Universitas Pamulang</span>
        </footer>
      </main>
    </div>
  )
}

export default App