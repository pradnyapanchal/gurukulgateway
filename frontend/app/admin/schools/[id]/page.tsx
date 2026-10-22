'use client'
import { useParams } from 'next/navigation'
import SchoolEditor from '@/components/admin/SchoolEditor'
export default function EditSchool() { const { id } = useParams<{ id: string }>(); return <SchoolEditor id={Number(id)} /> }
