'use client'
import { useState, useEffect, useCallback } from 'react'

const PER_PAGE = 10

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
}
function isNew(dateStr) {
  return (new Date() - new Date(dateStr)) < 86400000 * 3
}
function today() {
  return new Date().toISOString().slice(0, 10)
}

export default function Board() {
  const [posts, setPosts] = useState([])
  const [nextId, setNextId] = useState(1)
  const [curPage, setCurPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')

  // 모달 상태
  const [writeOpen, setWriteOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [pwdOpen, setPwdOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [viewPost, setViewPost] = useState(null)
  const [pwdAction, setPwdAction] = useState(null)

  // 폼 상태
  const [wTitle, setWTitle] = useState('')
  const [wAuthor, setWAuthor] = useState('')
  const [wPwd, setWPwd] = useState('')
  const [wContent, setWContent] = useState('')
  const [wFiles, setWFiles] = useState([])
  const [pwdInput, setPwdInput] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2400)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/posts')
      const data = await res.json()
      setPosts(data.posts || [])
      setNextId(data.nextId || 1)
    } catch { showToast('불러오기 실패') }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = () => {
    const q = search.trim().toLowerCase()
    const sorted = [...posts].sort((a, b) => b.id - a.id)
    if (!q) return sorted
    return sorted.filter(p =>
      p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q)
    )
  }

  const list = filtered()
  const total = list.length
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE))
  const page = Math.min(curPage, totalPages)
  const pageItems = list.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  // 글 보기
  const openView = async (id) => {
    try {
      const res = await fetch(`/api/posts/${id}`)
      const updated = await res.json()
      setPosts(prev => prev.map(p => p.id === id ? updated : p))
      setViewPost(updated)
      setViewOpen(true)
    } catch { showToast('불러오기 실패') }
  }

  // 글쓰기 열기
  const openWrite = () => {
    setEditingId(null)
    setWTitle(''); setWAuthor(''); setWPwd(''); setWContent(''); setWFiles([])
    setWriteOpen(true)
  }

  // 수정 폼 열기
  const openEdit = (post) => {
    setEditingId(post.id)
    setWTitle(post.title); setWAuthor(post.author || ''); setWPwd(post.pwd || '')
    setWContent(post.content); setWFiles(post.files || [])
    setViewOpen(false)
    setWriteOpen(true)
  }

  // 수정/삭제 요청 (비번 확인)
  const requestAction = (post, action) => {
    if (!post.pwd) {
      if (action === 'delete') doDelete(post.id, '')
      else openEdit(post)
      return
    }
    setPwdAction({ post, action })
    setPwdInput('')
    setPwdOpen(true)
  }

  const confirmPwd = async () => {
    if (!pwdAction) return
    const { post, action } = pwdAction
    if (post.pwd && pwdInput !== post.pwd) {
      showToast('비밀번호가 일치하지 않습니다.')
      setPwdInput('')
      return
    }
    setPwdOpen(false)
    if (action === 'delete') doDelete(post.id, pwdInput)
    else { openEdit(post) }
    setPwdAction(null)
  }

  const doDelete = async (id, pwd) => {
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pwd })
      })
      if (!res.ok) { const d = await res.json(); showToast(d.error || '삭제 실패'); return }
      setPosts(prev => prev.filter(p => p.id !== id))
      setViewOpen(false)
      showToast('글이 삭제되었습니다.')
    } catch { showToast('삭제 실패') }
  }

  const submitPost = async () => {
    if (!wTitle.trim() || !wContent.trim()) { showToast('제목과 내용을 입력해주세요.'); return }
    try {
      if (editingId !== null) {
        const res = await fetch(`/api/posts/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: wTitle, author: wAuthor, content: wContent, pwd: wPwd, newPwd: wPwd, files: wFiles })
        })
        if (!res.ok) { const d = await res.json(); showToast(d.error || '수정 실패'); return }
        const updated = await res.json()
        setPosts(prev => prev.map(p => p.id === editingId ? updated : p))
        showToast('글이 수정되었습니다.')
      } else {
        const res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: wTitle, author: wAuthor, content: wContent, pwd: wPwd, files: wFiles })
        })
        if (!res.ok) { const d = await res.json(); showToast(d.error || '등록 실패'); return }
        const created = await res.json()
        setPosts(prev => [created, ...prev])
        setNextId(n => n + 1)
        setCurPage(1)
        showToast('글이 등록되었습니다.')
      }
      setWriteOpen(false)
    } catch { showToast('오류가 발생했습니다.') }
  }

  const addFiles = (e) => {
    const names = Array.from(e.target.files).map(f => f.name)
    setWFiles(prev => [...prev, ...names])
    e.target.value = ''
  }

  const s = css

  return (
    <div style={s.board}>
      {/* 헤더 */}
      <div style={s.header}>
        <span style={s.title}><i className="ti ti-clipboard-list" style={{ marginRight: 8, fontSize: 20, verticalAlign: -2 }} />자유 게시판</span>
        <button style={{ ...s.btn, ...s.btnPrimary }} onClick={openWrite}><i className="ti ti-edit" /> 글쓰기</button>
      </div>

      {/* 검색 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input style={s.input} placeholder="제목 또는 내용 검색..." value={search} onChange={e => { setSearch(e.target.value); setCurPage(1) }} />
      </div>

      {/* 테이블 */}
      <table style={s.table}>
        <thead>
          <tr style={{ borderBottom: '1.5px solid #ccc' }}>
            <th style={{ ...s.th, width: 52 }}>번호</th>
            <th style={s.th}>제목</th>
            <th style={{ ...s.th, width: 90 }}>작성자</th>
            <th style={{ ...s.th, width: 100 }}>날짜</th>
            <th style={{ ...s.th, width: 60, textAlign: 'right' }}>조회</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#999', fontSize: 14 }}>불러오는 중...</td></tr>
          ) : pageItems.length === 0 ? (
            <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#999', fontSize: 14 }}>
              <i className="ti ti-inbox" style={{ fontSize: 32, display: 'block', marginBottom: 8 }} />게시글이 없습니다
            </td></tr>
          ) : pageItems.map((p, i) => (
            <tr key={p.id} style={s.tr} onClick={() => openView(p.id)}
              onMouseEnter={e => e.currentTarget.style.background = '#f0f0ee'}
              onMouseLeave={e => e.currentTarget.style.background = ''}>
              <td style={{ ...s.td, color: '#999', fontSize: 13 }}>{total - (page - 1) * PER_PAGE - i}</td>
              <td style={s.td}>
                <span style={{ fontWeight: 500 }}>{p.title}</span>
                {isNew(p.date) && <span style={s.badgeNew}>N</span>}
                {p.files?.length > 0 && <span style={s.badgeFile}><i className="ti ti-paperclip" /> {p.files.length}</span>}
              </td>
              <td style={{ ...s.td, color: '#666', fontSize: 13 }}>{p.author || '익명'}</td>
              <td style={{ ...s.td, color: '#999', fontSize: 13 }}>{p.date}</td>
              <td style={{ ...s.td, color: '#999', fontSize: 13, textAlign: 'right' }}>{p.views}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginTop: 20 }}>
          <button style={s.pgBtn} onClick={() => setCurPage(p => Math.max(1, p - 1))}><i className="ti ti-chevron-left" /></button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const start = Math.max(1, page - 2)
            const p = start + i
            if (p > totalPages) return null
            return <button key={p} style={{ ...s.pgBtn, ...(p === page ? s.pgActive : {}) }} onClick={() => setCurPage(p)}>{p}</button>
          })}
          <button style={s.pgBtn} onClick={() => setCurPage(p => Math.min(totalPages, p + 1))}><i className="ti ti-chevron-right" /></button>
        </div>
      )}

      {/* 글쓰기/수정 모달 */}
      {writeOpen && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setWriteOpen(false)}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>{editingId ? '글 수정' : '새 글 작성'}</span>
              <button style={s.closeBtn} onClick={() => setWriteOpen(false)}><i className="ti ti-x" /></button>
            </div>
            <Field label="제목 *"><input style={s.input} value={wTitle} onChange={e => setWTitle(e.target.value)} placeholder="제목을 입력하세요" /></Field>
            <Field label="작성자"><input style={s.input} value={wAuthor} onChange={e => setWAuthor(e.target.value)} placeholder="익명" /></Field>
            <Field label={<>비밀번호 <span style={{ color: '#aaa', fontWeight: 400, fontSize: 12 }}>(수정·삭제 시 필요)</span></>}>
              <input type="password" style={s.input} value={wPwd} onChange={e => setWPwd(e.target.value)} placeholder="설정하지 않으면 누구나 수정/삭제 가능" />
            </Field>
            <Field label="내용 *">
              <textarea style={{ ...s.input, minHeight: 140, resize: 'vertical', lineHeight: 1.6 }} value={wContent} onChange={e => setWContent(e.target.value)} placeholder="내용을 입력하세요" />
            </Field>
            <Field label="파일 첨부">
              <div style={s.fileZone} onClick={() => document.getElementById('fileInput').click()}>
                <i className="ti ti-upload" style={{ fontSize: 20, display: 'block', marginBottom: 4 }} />
                클릭하여 파일 선택 (여러 파일 가능)
                <input id="fileInput" type="file" multiple style={{ display: 'none' }} onChange={addFiles} />
              </div>
              {wFiles.map((f, i) => (
                <div key={i} style={s.fileItem}>
                  <i className="ti ti-file" />
                  <span style={{ flex: 1 }}>{f}</span>
                  <span style={{ color: '#A32D2D', cursor: 'pointer' }} onClick={() => setWFiles(prev => prev.filter((_, j) => j !== i))}><i className="ti ti-x" /></span>
                </div>
              ))}
            </Field>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
              <button style={s.btn} onClick={() => setWriteOpen(false)}>취소</button>
              <button style={{ ...s.btn, ...s.btnPrimary }} onClick={submitPost}><i className="ti ti-check" /> {editingId ? '수정 완료' : '등록'}</button>
            </div>
          </div>
        </div>
      )}

      {/* 글 보기 모달 */}
      {viewOpen && viewPost && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setViewOpen(false)}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>{viewPost.title}</span>
              <button style={s.closeBtn} onClick={() => setViewOpen(false)}><i className="ti ti-x" /></button>
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 13, color: '#666', marginBottom: 8, flexWrap: 'wrap' }}>
              <span><i className="ti ti-user" style={{ fontSize: 13, verticalAlign: -1, marginRight: 3 }} />{viewPost.author || '익명'}</span>
              <span><i className="ti ti-calendar" style={{ fontSize: 13, verticalAlign: -1, marginRight: 3 }} />{viewPost.date}{viewPost.edited && ` (수정: ${viewPost.edited})`}</span>
              <span><i className="ti ti-eye" style={{ fontSize: 13, verticalAlign: -1, marginRight: 3 }} />조회 {viewPost.views}</span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.8, whiteSpace: 'pre-wrap', padding: '1rem', background: '#f5f5f3', borderRadius: 8, margin: '1rem 0', minHeight: 80 }}>
              {viewPost.content}
            </div>
            {viewPost.files?.length > 0 && (
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#666', marginBottom: 6 }}><i className="ti ti-paperclip" /> 첨부파일</div>
                {viewPost.files.map((f, i) => (
                  <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#185FA5', background: '#E6F1FB', borderRadius: 8, padding: '4px 10px', margin: 2 }}>
                    <i className="ti ti-file" />{f}
                  </span>
                ))}
              </div>
            )}
            <hr style={{ border: 'none', borderTop: '0.5px solid #eee', margin: '1rem 0' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button style={{ ...s.btn, ...s.btnSm }} onClick={() => requestAction(viewPost, 'edit')}><i className="ti ti-edit" /> 수정</button>
              <button style={{ ...s.btn, ...s.btnSm, color: '#A32D2D', borderColor: '#F7C1C1' }} onClick={() => requestAction(viewPost, 'delete')}><i className="ti ti-trash" /> 삭제</button>
              <button style={{ ...s.btn, ...s.btnSm }} onClick={() => setViewOpen(false)}>닫기</button>
            </div>
          </div>
        </div>
      )}

      {/* 비밀번호 확인 모달 */}
      {pwdOpen && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setPwdOpen(false)}>
          <div style={{ ...s.modal, maxWidth: 360 }}>
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>{pwdAction?.action === 'delete' ? '삭제 확인' : '수정 확인'}</span>
              <button style={s.closeBtn} onClick={() => setPwdOpen(false)}><i className="ti ti-x" /></button>
            </div>
            <p style={{ fontSize: 14, color: '#666', marginBottom: 16 }}>
              {pwdAction?.action === 'delete' ? '삭제하려면 비밀번호를 입력하세요.' : '수정하려면 비밀번호를 입력하세요.'}
            </p>
            <input type="password" style={{ ...s.input, marginBottom: 0 }} value={pwdInput}
              onChange={e => setPwdInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && confirmPwd()}
              placeholder="비밀번호 입력" autoFocus />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
              <button style={s.btn} onClick={() => setPwdOpen(false)}>취소</button>
              <button style={{ ...s.btn, ...s.btnPrimary }} onClick={confirmPwd}>확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 토스트 */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1a1a1a', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, zIndex: 999 }}>
          {toast}
        </div>
      )}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 13, color: '#555', marginBottom: 5, fontWeight: 500 }}>{label}</label>
      {children}
    </div>
  )
}

const css = {
  board: { maxWidth: 860, margin: '0 auto', padding: '2rem 1rem' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  title: { fontSize: 20, fontWeight: 500 },
  btn: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '0.5px solid #ccc', background: '#fff', color: '#1a1a1a', fontSize: 13, cursor: 'pointer', fontWeight: 500, fontFamily: 'inherit' },
  btnPrimary: { background: '#1a1a1a', color: '#fff', borderColor: '#1a1a1a' },
  btnSm: { padding: '5px 10px', fontSize: 12 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14, background: '#fff', borderRadius: 12, overflow: 'hidden', border: '0.5px solid #e0e0de' },
  th: { textAlign: 'left', padding: '10px 12px', color: '#666', fontWeight: 500, fontSize: 13 },
  tr: { borderBottom: '0.5px solid #eee', cursor: 'pointer', transition: 'background .1s' },
  td: { padding: '11px 12px', color: '#1a1a1a' },
  badgeNew: { display: 'inline-block', fontSize: 10, fontWeight: 500, color: '#185FA5', background: '#E6F1FB', borderRadius: 4, padding: '1px 5px', marginLeft: 6, verticalAlign: 'middle' },
  badgeFile: { display: 'inline-block', fontSize: 10, color: '#3B6D11', background: '#EAF3DE', borderRadius: 4, padding: '1px 5px', marginLeft: 4, verticalAlign: 'middle' },
  pgBtn: { width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: '0.5px solid #ddd', background: '#fff', color: '#666', fontSize: 13, cursor: 'pointer' },
  pgActive: { background: '#1a1a1a', color: '#fff', borderColor: '#1a1a1a' },
  overlay: { display: 'flex', position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 100, alignItems: 'center', justifyContent: 'center' },
  modal: { background: '#fff', borderRadius: 12, border: '0.5px solid #ddd', padding: '1.5rem', width: 'min(620px, 96vw)', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 17, fontWeight: 500 },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#666', fontSize: 20, lineHeight: 1, padding: 4 },
  input: { width: '100%', borderRadius: 8, border: '0.5px solid #ccc', padding: '8px 10px', fontSize: 14, fontFamily: 'inherit', background: '#fff', color: '#1a1a1a', boxSizing: 'border-box' },
  fileZone: { border: '1.5px dashed #ccc', borderRadius: 8, padding: 16, textAlign: 'center', cursor: 'pointer', fontSize: 13, color: '#666' },
  fileItem: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#666', background: '#f5f5f3', borderRadius: 8, padding: '5px 8px', marginTop: 4 },
}
