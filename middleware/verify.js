import jwt from 'jsonwebtoken'

export const verify=async(req,res,next)=>{
    const token=req.header('Token')
    if(!token){
        return res.status(200).json({message:'token required',success:false})
    }
    try {
        const decodeUser=await jwt.verify(token,process.env.JWT_SECRET)
        req.user=decodeUser
        next()
    } catch (error) {
        console.log(error)
        return res.status(200).json({message:"Session Timeout",success:false})
    }
}