import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { loginSchema } from '@fundacion/shared';
import type { Role } from '@fundacion/shared';
import { prisma } from '../../db/client';
import { wrap } from '../../lib/async';
import { notFound, unauthorized } from '../../lib/errors';
import { authenticate, signToken } from '../../middleware/auth';

export const authRouter = Router();

const userArgs = { include: { person: true } } as const;

const publicUser = (u: { id: string; email: string; role: string; person: object }) => ({
  id: u.id,
  email: u.email,
  role: u.role as Role,
  person: u.person,
});

authRouter.post(
  '/login',
  wrap(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email }, ...userArgs });
    // Mismo mensaje para usuario inexistente y clave errónea.
    if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
      throw unauthorized('Correo o contraseña incorrectos');
    }
    const token = signToken({ sub: user.id, role: user.role as Role });
    res.json({ token, user: publicUser(user) });
  }),
);

authRouter.get(
  '/me',
  authenticate,
  wrap(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.sub }, ...userArgs });
    if (!user) throw notFound('Usuario');
    res.json(publicUser(user));
  }),
);
