'use client'
import * as React from 'react'
const signedIn = () => typeof document !== 'undefined' && document.cookie.includes('rig_user=')
function useSigned(){ const [s,set]=React.useState<boolean|null>(null); React.useEffect(()=>set(signedIn()),[]); return s }
export function ClerkProvider({children}:any){return <>{children}</>}
export function SignedIn({children}:any){return useSigned()===true?<>{children}</>:null}
export function SignedOut({children}:any){return useSigned()===false?<>{children}</>:null}
const Box=({t}:any)=><div data-rig="clerk" style={{border:'1px dashed #888',padding:40,width:400,maxWidth:'90vw',textAlign:'center'}}>{t} (hosted Clerk form, stubbed locally)</div>
export const SignIn=()=> <Box t="Sign in"/>
export const SignUp=()=> <Box t="Sign up"/>
export const useClerk=()=>({user:{id:'u1',imageUrl:'http://localhost:4999/avatar.png',firstName:'Dana',lastName:'Reyes',emailAddresses:[{emailAddress:'dana.reyes@example.com'}]},signOut(){document.cookie='rig_user=; Max-Age=0; path=/'}})
