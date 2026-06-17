import { kv } from '@vercel/kv'
import { NextResponse } from 'next/server'

async function getData() {
  return await kv.get('board') || { posts: [], nextId: 1 }
}

// 조회수 증가
export async function GET(req, { params }) {
  const id = parseInt(params.id)
  const data = await getData()
  const post = data.posts.find(p => p.id === id)
  if (!post) return NextResponse.json({ error: '없는 글입니다.' }, { status: 404 })
  post.views++
  await kv.set('board', data)
  return NextResponse.json(post)
}

// 수정
export async function PATCH(req, { params }) {
  const id = parseInt(params.id)
  const body = await req.json()
  const data = await getData()
  const post = data.posts.find(p => p.id === id)
  if (!post) return NextResponse.json({ error: '없는 글입니다.' }, { status: 404 })
  if (post.pwd && post.pwd !== body.pwd) {
    return NextResponse.json({ error: '비밀번호가 틀렸습니다.' }, { status: 403 })
  }
  post.title = body.title?.trim() || post.title
  post.author = body.author?.trim() || '익명'
  post.content = body.content?.trim() || post.content
  post.pwd = body.newPwd ?? post.pwd
  post.files = body.files ?? post.files
  post.edited = new Date().toISOString().slice(0, 10)
  await kv.set('board', data)
  return NextResponse.json(post)
}

// 삭제
export async function DELETE(req, { params }) {
  const id = parseInt(params.id)
  const body = await req.json()
  const data = await getData()
  const post = data.posts.find(p => p.id === id)
  if (!post) return NextResponse.json({ error: '없는 글입니다.' }, { status: 404 })
  if (post.pwd && post.pwd !== body.pwd) {
    return NextResponse.json({ error: '비밀번호가 틀렸습니다.' }, { status: 403 })
  }
  data.posts = data.posts.filter(p => p.id !== id)
  await kv.set('board', data)
  return NextResponse.json({ ok: true })
}
