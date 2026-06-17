import { kv } from '@vercel/kv'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const data = await kv.get('board') || { posts: [], nextId: 1 }
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ posts: [], nextId: 1 })
  }
}

export async function POST(req) {
  const body = await req.json()
  const { title, author, content, pwd, files } = body
  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json({ error: '제목과 내용을 입력하세요.' }, { status: 400 })
  }
  const data = await kv.get('board') || { posts: [], nextId: 1 }
  const today = new Date().toISOString().slice(0, 10)
  const newPost = {
    id: data.nextId,
    title: title.trim(),
    author: author?.trim() || '익명',
    content: content.trim(),
    pwd: pwd || '',
    files: files || [],
    date: today,
    views: 0,
  }
  data.posts.push(newPost)
  data.nextId++
  await kv.set('board', data)
  return NextResponse.json(newPost, { status: 201 })
}
