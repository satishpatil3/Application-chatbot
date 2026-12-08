import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  FileText,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  Upload,
  UserCheck,
  X,
} from 'lucide-react'

import { useAuth } from '../../hooks/useAuth'
import {
  getDocuments,
  processDocument,
  uploadDocument,
} from '../../services/document.service'
import type {
  DocumentStatus,
  KnowledgeDocument,
} from '../../types/document.types'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['.txt', '.md', '.docx']

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getStatusBadgeClass = (status: DocumentStatus): string => {
  switch (status) {
    case 'processed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'failed':
      return 'bg-red-50 text-red-700 border-red-200'
    case 'pending':
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200'
  }
}

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message || fallback
  }
  if (err instanceof Error) {
    return err.message
  }
  return fallback
}

const AdminPage = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [docsError, setDocsError] = useState('')

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  const [processingId, setProcessingId] = useState<string | null>(null)

  const [banner, setBanner] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | DocumentStatus>(
    'all'
  )

  const fetchDocuments = useCallback(async () => {
    try {
      setDocsError('')
      setLoadingDocs(true)
      const data = await getDocuments()
      setDocuments(data.documents || [])
    } catch (err) {
      setDocsError(getErrorMessage(err, 'Failed to load documents.'))
    } finally {
      setLoadingDocs(false)
    }
  }, [])

  useEffect(() => {
    fetchDocuments()
  }, [fetchDocuments])

  const validateAndSelectFile = (file: File | null) => {
    setBanner(null)
    if (!file) {
      setSelectedFile(null)
      return
    }

    const lowerName = file.name.toLowerCase()
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    )

    if (!hasValidExt) {
      setSelectedFile(null)
      setBanner({
        type: 'error',
        text: 'Unsupported file format. Please select a .txt, .md, or .docx file.',
      })
      return
    }

    if (file.size === 0) {
      setSelectedFile(null)
      setBanner({
        type: 'error',
        text: 'The selected file is empty.',
      })
      return
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null)
      setBanner({
        type: 'error',
        text: 'File size cannot exceed 5 MB.',
      })
      return
    }

    setSelectedFile(file)
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    validateAndSelectFile(file)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0] || null
    validateAndSelectFile(file)
  }

  const handleClearFile = () => {
    setSelectedFile(null)
    setUploadProgress(0)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleUpload = async () => {
    if (!selectedFile || uploading) return

    try {
      setBanner(null)
      setUploading(true)
      setUploadProgress(0)

      const res = await uploadDocument(selectedFile, (percent) => {
        setUploadProgress(percent)
      })

      setBanner({
        type: 'success',
        text: `${res.message} ("${res.document.originalName}")`,
      })
      handleClearFile()
      await fetchDocuments()
    } catch (err) {
      setBanner({
        type: 'error',
        text: getErrorMessage(err, 'Unable to upload document.'),
      })
    } finally {
      setUploading(false)
    }
  }

  const handleProcessDocument = async (doc: KnowledgeDocument) => {
    if (processingId) return

    try {
      setBanner(null)
      setProcessingId(doc._id)

      const res = await processDocument(doc._id)

      setBanner({
        type: 'success',
        text: `Processed "${doc.originalName}": ${res.totalChunks} chunks embedded (${res.embeddingDimensions} dimensions).`,
      })
      await fetchDocuments()
    } catch (err) {
      setBanner({
        type: 'error',
        text: getErrorMessage(
          err,
          `Failed to process "${doc.originalName}".`
        ),
      })
    } finally {
      setProcessingId(null)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const stats = useMemo(() => {
    const total = documents.length
    const processed = documents.filter((d) => d.status === 'processed').length
    const pending = documents.filter((d) => d.status === 'pending').length
    return { total, processed, pending }
  }, [documents])

  const filteredDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return documents.filter((doc) => {
      const matchesStatus =
        statusFilter === 'all' || doc.status === statusFilter
      const matchesQuery =
        !query ||
        doc.title.toLowerCase().includes(query) ||
        doc.originalName.toLowerCase().includes(query)
      return matchesStatus && matchesQuery
    })
  }, [documents, searchQuery, statusFilter])

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-900 text-sm font-semibold text-white">
            KA
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight">
              Knowledge AI - Admin
            </h1>
            <p className="text-xs text-gray-500">
              Document &amp; Knowledge Base Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-gray-500">{user?.email}</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Admin Dashboard</h2>
            <p className="mt-1 text-sm text-gray-500">
              Upload, inspect, and process application documentation for the
              chatbot.
            </p>
          </div>

          <button
            onClick={fetchDocuments}
            disabled={loadingDocs}
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loadingDocs ? 'animate-spin' : ''}
            />
            <span>Refresh</span>
          </button>
        </div>

        {banner && (
          <div
            className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              onClick={() => setBanner(null)}
              aria-label="Dismiss message"
              className="rounded p-1 hover:bg-black/5"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">
                Total Documents
              </span>
              <FileText size={20} className="text-gray-400" />
            </div>
            <p className="mt-3 text-3xl font-semibold">{stats.total}</p>
            <p className="mt-1 text-xs text-gray-500">
              TXT, Markdown, and DOCX files
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">
                Processed
              </span>
              <Cpu size={20} className="text-emerald-500" />
            </div>
            <p className="mt-3 text-3xl font-semibold">{stats.processed}</p>
            <p className="mt-1 text-xs text-gray-500">
              {stats.pending} pending embedding
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">
                Signed-in Admin
              </span>
              <UserCheck size={20} className="text-gray-400" />
            </div>
            <p className="mt-3 truncate text-lg font-semibold">
              {user?.name || 'Admin'}
            </p>
            <p className="mt-1 truncate text-xs text-gray-500">
              {user?.email}
            </p>
          </div>
        </div>

        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Upload size={20} className="text-gray-700" />
            <h3 className="text-base font-semibold">Upload Document</h3>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Select or drag &amp; drop a <code>.txt</code>, <code>.md</code>, or{' '}
            <code>.docx</code> file (max 5 MB).
          </p>

          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
              isDragging
                ? 'border-gray-900 bg-gray-100'
                : 'border-gray-300 bg-gray-50/60 hover:border-gray-400 hover:bg-gray-50'
            }`}
          >
            <Upload size={24} className="mb-2 text-gray-500" />
            <p className="text-sm font-medium text-gray-700">
              Click to browse or drag and drop your file here
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Supported formats: .txt, .md, .docx (up to 5 MB)
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {selectedFile && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <FileText size={18} className="shrink-0 text-gray-600" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearFile}
                  disabled={uploading}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-gray-700 disabled:opacity-50"
                >
                  {uploading && (
                    <LoaderCircle size={14} className="animate-spin" />
                  )}
                  <span>
                    {uploading
                      ? `Uploading (${uploadProgress}%)`
                      : 'Upload Document'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {uploading && (
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-gray-900 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold">Uploaded Documents</h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Showing {filteredDocuments.length} of {documents.length}{' '}
                documents
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search documents..."
                  className="rounded-lg border border-gray-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-gray-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | DocumentStatus)
                }
                aria-label="Filter by status"
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="processed">Processed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {loadingDocs ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
              <LoaderCircle size={18} className="animate-spin" />
              <span>Loading documents...</span>
            </div>
          ) : docsError ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {docsError}
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">
              {documents.length === 0
                ? 'No documents uploaded yet. Upload a .txt, .md, or .docx file above.'
                : 'No documents match your current filter.'}
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <th className="py-3 pr-4">Document</th>
                    <th className="px-4 py-3">Format</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Uploaded By</th>
                    <th className="px-4 py-3">Uploaded At</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredDocuments.map((doc) => {
                    const uploaderName =
                      typeof doc.uploadedBy === 'object' && doc.uploadedBy
                        ? doc.uploadedBy.name
                        : 'Admin'
                    const isProcessing = processingId === doc._id

                    return (
                      <tr key={doc._id} className="hover:bg-gray-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-gray-900">
                            {doc.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {doc.originalName}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium uppercase text-gray-700">
                            {doc.fileType}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600">
                          {formatFileSize(doc.fileSize)}
                        </td>
                        <td className="px-4 py-3.5 text-gray-600">
                          {uploaderName}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500">
                          {formatDate(doc.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadgeClass(
                              doc.status
                            )}`}
                          >
                            {doc.status}
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleProcessDocument(doc)}
                            disabled={!!processingId}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <LoaderCircle
                                size={13}
                                className="animate-spin"
                              />
                            ) : (
                              <Cpu size={13} />
                            )}
                            <span>
                              {isProcessing
                                ? 'Processing...'
                                : 'Process Embeddings'}
                            </span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default AdminPage
