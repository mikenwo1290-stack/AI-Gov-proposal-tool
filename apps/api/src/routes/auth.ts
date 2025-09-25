import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@gov-proposal-ai/shared';
import { asyncHandler } from '../middleware';

// Generate JWT token for authenticated user
export const generateToken = asyncHandler(async (req: Request, res: Response) => {
  const { email, role } = req.body;

  if (!email || !role) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Email and role are required',
    });
  }

  // Validate role
  const validRoles = ['admin', 'editor', 'viewer'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Invalid role. Must be one of: admin, editor, viewer',
    });
  }

  // Generate JWT token
  const token = jwt.sign(
    { 
      email, 
      role,
      id: email, // Using email as ID for simplicity in dev
    },
    env.JWT_SECRET || 'dev-secret',
    { expiresIn: '24h' }
  );

  res.json({
    success: true,
    token,
    user: {
      email,
      role,
    },
  });
});

// Verify JWT token
export const verifyToken = asyncHandler(async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'No token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET || 'dev-secret') as any;
    res.json({
      success: true,
      user: {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
      },
    });
  } catch (error) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid token',
    });
  }
});
