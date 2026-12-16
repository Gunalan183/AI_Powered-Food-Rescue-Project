import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { body } from 'express-validator'
import { User } from '../models/User.js'
import { NGO } from '../models/NGO.js'
import { Volunteer } from '../models/Volunteer.js'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validate } from '../middleware/validate.js'

const BCRYPT_ROUNDS = 12
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // 1 hour

const signToken = (user) =>
  jwt.sign({ userId: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  })

const publicUser = (user) => {
  const obj = user.toObject ? user.toObject() : user
  delete obj.password
  delete obj.passwordResetToken
  delete obj.passwordResetExpires
  return obj
}

// Sends mail through a configured transport when available; otherwise logs the
// message in development so the flow remains testable without SMTP.
const sendMail = async ({ to, subject, text }) => {
  if (env.nodeEnv === 'production') {
    throw new ApiError(503, 'Email service is not configured')
  }
  console.log(`[mail:dev] To: ${to} | Subject: ${subject}\n${text}`)
}

export const registerValidations = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain a number'),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 20 }),
  body('role').isIn(['donor', 'ngo', 'volunteer']).withMessage('Role must be donor, ngo, or volunteer'),
  body('organizationName').if(body('role').equals('ngo')).trim().notEmpty().withMessage('Organization name is required for NGOs'),
  body('vehicleType').optional().isIn(['bike', 'bicycle', 'car', 'van', 'on-foot']),
]

export const register = [
  ...registerValidations,
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password, phone, role, organizationName, vehicleType, address } = req.body

    const exists = await User.findOne({ email })
    if (exists) throw new ApiError(409, 'An account with this email already exists')

    const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS)
    const user = await User.create({
      name,
      email,
      password: hashed,
      phone,
      role,
      address,
      isVerified: role === 'donor',
    })

    if (role === 'ngo') {
      await NGO.create({ userId: user._id, organizationName })
    } else if (role === 'volunteer') {
      await Volunteer.create({ userId: user._id, vehicleType: vehicleType || 'bike' })
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: { user: publicUser(user), token: signToken(user) },
    })
  }),
]

export const loginValidations = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
]

export const login = [
  ...loginValidations,
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body
    const user = await User.findOne({ email }).select('+password')

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new ApiError(401, 'Invalid email or password')
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Account is deactivated')
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: { user: publicUser(user), token: signToken(user) },
    })
  }),
]

export const logout = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Logged out' })
})

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } })
})

export const updateProfileValidations = [
  body('name').optional().trim().notEmpty().isLength({ max: 120 }),
  body('phone').optional({ nullable: true }).trim().isLength({ max: 20 }),
  body('address').optional({ nullable: true }).trim().isLength({ max: 300 }),
  body('profileImage').optional({ nullable: true }).trim().isLength({ max: 500 }),
]

export const updateProfile = [
  ...updateProfileValidations,
  validate,
  asyncHandler(async (req, res) => {
    const allowed = ['name', 'phone', 'address', 'profileImage']
    const updates = {}
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key]
    }
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true })
    res.json({ success: true, data: { user: publicUser(user) } })
  }),
]

export const forgotPasswordValidations = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
]

export const forgotPassword = [
  ...forgotPasswordValidations,
  validate,
  asyncHandler(async (req, res) => {
    const { email } = req.body
    const user = await User.findOne({ email })

    // Always respond generically to avoid account enumeration.
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex')
      const hashed = crypto.createHash('sha256').update(rawToken).digest('hex')
      user.passwordResetToken = hashed
      user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS)
      await user.save()

      const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`
      await sendMail({
        to: user.email,
        subject: 'Reset your FoodRescue password',
        text: `Reset your password using this link (valid 1 hour):\n${resetUrl}`,
      })
    }

    res.json({ success: true, message: 'If an account exists, a reset link has been sent.' })
  }),
]

export const resetPasswordValidations = [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain a number'),
]

export const resetPassword = [
  ...resetPasswordValidations,
  validate,
  asyncHandler(async (req, res) => {
    const hashed = crypto.createHash('sha256').update(req.body.token).digest('hex')
    const user = await User.findOne({
      passwordResetToken: hashed,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires +password')

    if (!user) throw new ApiError(400, 'Invalid or expired reset token')

    user.password = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS)
    user.passwordResetToken = undefined
    user.passwordResetExpires = undefined
    await user.save()

    res.json({ success: true, message: 'Password updated. You can now log in.' })
  }),
]
