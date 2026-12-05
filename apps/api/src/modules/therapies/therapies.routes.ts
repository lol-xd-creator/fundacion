import { Router } from 'express';
import { wrap } from '../../lib/async';
import { therapiesWithStats } from './therapies.service';

export const therapiesRouter = Router();

therapiesRouter.get('/', wrap(async (_req, res) => res.json(await therapiesWithStats())));
