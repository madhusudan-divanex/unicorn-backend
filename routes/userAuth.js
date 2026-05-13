import express from 'express'
import { changePasswordController, codeMailController, deleteUserController, forgotPasswordController, loginUserController, passwordMailController, sendPhoneMailController, signUpUserController, verifyCodeController, verifySignUpMailController } from '../controller/user/loginSignUpController.js'
import { verify } from '../middleware/verify.js'

const authUser=express.Router()
authUser.post('/register-user',signUpUserController)
authUser.post('/login-user',loginUserController)
authUser.get('/verify-user-email/:email',verifySignUpMailController)
authUser.get('/password-mail/:email',passwordMailController)
authUser.get('/password-link/:phone',sendPhoneMailController)
authUser.post('/forgot-password',verify,forgotPasswordController)
authUser.post('/verify-code',verifyCodeController)
authUser.get('/send-mail/:id',codeMailController)
authUser.post('/change-password',verify,changePasswordController)
authUser.delete('/delete-user/:id',verify,deleteUserController)

export {authUser}