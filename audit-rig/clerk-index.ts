import { cookies } from 'next/headers'
export * from './clerk-client'
export const auth=()=>({userId:cookies().get('rig_user')?.value ?? null})
