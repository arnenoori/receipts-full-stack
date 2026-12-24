export const authMiddleware=(o:any)=>async(req:any)=>o.afterAuth({userId:req.cookies.get('rig_user')?.value??null},req)
