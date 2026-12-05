import { Router } from 'express';
import { prisma } from '../../db/client';
import { wrap } from '../../lib/async';

export const boardRouter = Router();

const POSITION_ORDER = ['PRESIDENT', 'SECRETARY', 'TREASURER', 'MEMBER'];

boardRouter.get(
  '/',
  wrap(async (_req, res) => {
    const members = await prisma.boardMember.findMany({ include: { person: true } });
    members.sort((a, b) => POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position));
    res.json(members);
  }),
);
