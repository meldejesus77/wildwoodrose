'use client'

import { useEffect } from 'react'

export default function DbPrewarm() {
  useEffect(() => {
    fetch('/api/db-ping').catch(() => {})
  }, [])
  return null
}
